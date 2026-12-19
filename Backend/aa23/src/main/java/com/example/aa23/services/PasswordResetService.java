
package com.example.aa23.services;

import com.example.aa23.dto.ForgotPasswordRequest;
import com.example.aa23.dto.VerifyResetOtpRequest;
import com.example.aa23.dto.ResetPasswordRequest;

import com.example.aa23.entity.Customer;
import com.example.aa23.entity.PasswordResetOtp;

import com.example.aa23.repository.CustomerRepository;
import com.example.aa23.repository.PasswordResetOtpRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private final PasswordResetOtpRepository otpRepository;
    private final CustomerRepository customerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    private final SecureRandom random = new SecureRandom();

    // STEP 1: SEND OTP

    public Map<String, String> sendOtp(ForgotPasswordRequest request) {

        String email = normalizeEmail(
                request != null ? request.getEmail() : null
        );

        validateEmail(email);

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No account found with this email"
                ));

        if (!customer.isEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is disabled"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        PasswordResetOtp record = otpRepository.findById(email)
                .orElse(null);

        if (record != null &&
                record.getResendAllowedAt().isAfter(now)) {

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before requesting another OTP"
            );
        }

        String otp = generateOtp();

        if (record == null) {
            record = new PasswordResetOtp();
            record.setEmail(email);
        }

        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiryTime(now.plusMinutes(5));
        record.setResendAllowedAt(now.plusSeconds(30));
        record.setAttempts(0);
        record.setVerified(false);

        // Send email before saving the new OTP record.
        sendEmail(email, otp);

        otpRepository.save(record);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Password reset OTP sent successfully");

        return response;
    }


    // STEP 2: RESEND OTP

    public Map<String, String> resendOtp(ForgotPasswordRequest request) {

        String email = normalizeEmail(
                request != null ? request.getEmail() : null
        );

        validateEmail(email);

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found"
                ));

        if (!customer.isEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Your account is disabled"
            );
        }

        PasswordResetOtp record = otpRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please request OTP first"
                ));

        LocalDateTime now = LocalDateTime.now();

        if (record.isVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP already verified. Please reset your password"
            );
        }

        if (record.getResendAllowedAt().isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before resending OTP"
            );
        }

        String otp = generateOtp();

        // Send the new OTP first.
        sendEmail(email, otp);

        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiryTime(now.plusMinutes(5));
        record.setResendAllowedAt(now.plusSeconds(30));
        record.setAttempts(0);
        record.setVerified(false);

        otpRepository.save(record);

        Map<String, String> response = new HashMap<>();
        response.put("message", "New OTP sent successfully");

        return response;
    }


    // STEP 3: VERIFY OTP

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Map<String, String> verifyOtp(VerifyResetOtpRequest request) {

        String email = normalizeEmail(
                request != null ? request.getEmail() : null
        );

        validateEmail(email);

        if (request.getOtp() == null ||
                request.getOtp().trim().isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP is required"
            );
        }

        PasswordResetOtp record = otpRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Please request OTP first"
                ));

        LocalDateTime now = LocalDateTime.now();

        if (record.isVerified()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP already verified"
            );
        }

        // Check OTP expiry.

        if (!record.getExpiryTime().isAfter(now)) {

            otpRepository.delete(record);

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "OTP expired. Please request a new OTP"
            );
        }

        // Maximum 5 attempts.

        if (record.getAttempts() >= 5) {

            otpRepository.delete(record);

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Too many incorrect attempts. Request a new OTP"
            );
        }

        // Verify OTP.

        boolean validOtp = passwordEncoder.matches(
                request.getOtp().trim(),
                record.getOtpHash()
        );

        if (!validOtp) {

            record.setAttempts(record.getAttempts() + 1);

            if (record.getAttempts() >= 5) {

                otpRepository.delete(record);

                throw new ResponseStatusException(
                        HttpStatus.TOO_MANY_REQUESTS,
                        "Maximum OTP attempts reached. Request a new OTP"
                );
            }

            otpRepository.save(record);

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid OTP. Please try again"
            );
        }

        // Generate secure reset token.

        String resetToken = UUID.randomUUID().toString();

        record.setOtpHash(passwordEncoder.encode(resetToken));
        record.setVerified(true);
        record.setExpiryTime(now.plusMinutes(5));

        otpRepository.save(record);

        Map<String, String> response = new HashMap<>();

        response.put("message", "OTP verified successfully");
        response.put("resetToken", resetToken);

        return response;
    }


    // STEP 4: RESET PASSWORD

    @Transactional
    public Map<String, String> resetPassword(ResetPasswordRequest request) {

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Request body is required"
            );
        }

        String email = normalizeEmail(request.getEmail());

        validateEmail(email);

        String resetToken = request.getResetToken();
        String password = request.getNewPassword();

        if (resetToken == null || resetToken.trim().isEmpty() ||
                password == null || password.isEmpty()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Required fields are missing"
            );
        }

        // Password validation.

        if (!password.matches(
                "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).{8,}$"
        )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain uppercase, lowercase, number, special character and at least 8 characters"
            );
        }

        // Find OTP record.

        PasswordResetOtp record = otpRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid reset request"
                ));

        // Validate reset token.

        if (!record.isVerified() ||
                !record.getExpiryTime().isAfter(LocalDateTime.now()) ||
                !passwordEncoder.matches(
                        resetToken,
                        record.getOtpHash()
                )) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid or expired reset token"
            );
        }

        // Find customer.

        Customer customer = customerRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Account not found"
                ));

        // Update password using BCrypt.

        customer.setPassword(passwordEncoder.encode(password));

        customerRepository.save(customer);

        // Delete OTP record after successful reset.

        otpRepository.delete(record);

        Map<String, String> response = new HashMap<>();

        response.put("message", "Password reset successfully");

        return response;
    }


    // HELPER METHODS

    private String generateOtp() {

        return String.format(
                "%06d",
                random.nextInt(1000000)
        );
    }


    private String normalizeEmail(String email) {

        return email == null
                ? ""
                : email.trim().toLowerCase();
    }


    private void validateEmail(String email) {

        if (email == null ||
                !email.matches("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid email address"
            );
        }
    }


    // SEND EMAIL

    private void sendEmail(String email, String otp) {

        try {

            SimpleMailMessage message = new SimpleMailMessage();

            message.setTo(email);

            message.setSubject("Password Reset OTP");

            message.setText(
                    "Hello,\n\n" +

                    "Your password reset OTP is: " + otp +

                    "\n\nThis OTP is valid for 5 minutes." +

                    "\nYou can request another OTP after 30 seconds." +

                    "\nMaximum 5 incorrect attempts are allowed." +

                    "\n\nDo not share this OTP with anyone." +

                    "\n\nRegards,\nYour Application"
            );

            mailSender.send(message);

        } catch (Exception e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to send email. Please try again later"
            );
        }
    }

}
