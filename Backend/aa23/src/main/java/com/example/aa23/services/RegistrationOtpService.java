package com.example.aa23.services;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Hashtable;
import java.util.Locale;
import java.util.regex.Pattern;

import javax.naming.NameNotFoundException;
import javax.naming.NamingException;
import javax.naming.directory.Attribute;
import javax.naming.directory.Attributes;
import javax.naming.directory.DirContext;
import javax.naming.directory.InitialDirContext;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailParseException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.example.aa23.dto.RegisterRequest;
import com.example.aa23.dto.SendOtpRequest;
import com.example.aa23.dto.VerifyOtpRequest;
import com.example.aa23.entity.Customer;
import com.example.aa23.entity.RegistrationOtp;
import com.example.aa23.repository.CustomerRepository;
import com.example.aa23.repository.RegistrationOtpRepository;

@Service
public class RegistrationOtpService {

    private static final Logger log =
            LoggerFactory.getLogger(RegistrationOtpService.class);

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");

    private static final Pattern MOBILE_PATTERN =
            Pattern.compile("^[6-9]\\d{9}$");

    private final RegistrationOtpRepository otpRepository;
    private final CustomerRepository customerRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    private final SecureRandom random = new SecureRandom();

    // Constructor injection (fields par @Autowired ki zarurat nahi)
    public RegistrationOtpService(
            RegistrationOtpRepository otpRepository,
            CustomerRepository customerRepository,
            BCryptPasswordEncoder passwordEncoder,
            JavaMailSender mailSender) {

        this.otpRepository = otpRepository;
        this.customerRepository = customerRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
    }

    // STEP 1: Send registration OTP
    @Transactional
    public void sendOtp(RegisterRequest request) {

        String email = normalizeEmail(request.getEmail());

        // 1. Required fields
        if (request.getFirstName() == null ||
            request.getFirstName().isBlank() ||
            request.getLastName() == null ||
            request.getLastName().isBlank() ||
            request.getPassword() == null ||
            request.getPassword().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please provide all required registration details."
            );
        }

        if (request.getPassword().length() < 8) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password must contain at least 8 characters."
            );
        }

        if (request.getMobile() == null ||
            !MOBILE_PATTERN.matcher(request.getMobile()).matches()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please enter a valid 10-digit mobile number."
            );
        }

        // 2. Email format
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email does not exist. Please enter a correct email."
            );
        }

        // 3. Already registered
        if (customerRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered!"
            );
        }

        // 4. Resend cooldown
        RegistrationOtp existing =
                otpRepository.findById(email).orElse(null);

        LocalDateTime now = LocalDateTime.now();

        if (existing != null &&
            existing.getResendAllowedAt().isAfter(now)) {

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait before requesting another OTP."
            );
        }

        // 5. Email domain actually exists? (fake domain pakda jayega)
        if (!hasValidMailServer(email)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email does not exist. Please enter a correct email."
            );
        }

        String otp = generateOtp();

        RegistrationOtp record = new RegistrationOtp();

        record.setEmail(email);
        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiryTime(now.plusMinutes(5));
        record.setResendAllowedAt(now.plusSeconds(30));
        record.setAttempts(0);

        record.setFirstName(request.getFirstName().trim());
        record.setLastName(request.getLastName().trim());
        record.setPasswordHash(
                passwordEncoder.encode(request.getPassword())
        );
        record.setMobile(request.getMobile());

        otpRepository.save(record);

        // Mail fail hui to exception se transaction rollback hoga,
        // yani OTP record bhi save nahi hoga
        sendEmail(email, otp);
    }

    // STEP 2: Resend OTP
    @Transactional
    public void resendOtp(SendOtpRequest request) {

        String email = normalizeEmail(request.getEmail());

        RegistrationOtp record = otpRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Registration request not found. Register again."
                ));

        LocalDateTime now = LocalDateTime.now();

        if (record.getResendAllowedAt().isAfter(now)) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Please wait 30 seconds before resending OTP."
            );
        }

        String otp = generateOtp();

        record.setOtpHash(passwordEncoder.encode(otp));
        record.setExpiryTime(now.plusMinutes(5));
        record.setResendAllowedAt(now.plusSeconds(30));
        record.setAttempts(0);

        otpRepository.save(record);

        sendEmail(email, otp);
    }

    // STEP 3: Verify OTP and create Customer
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public void verifyOtp(VerifyOtpRequest request) {

        String email = normalizeEmail(request.getEmail());

        RegistrationOtp record = otpRepository.findById(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "OTP not found. Please register again."
                ));

        if (record.getExpiryTime().isBefore(LocalDateTime.now())) {
            otpRepository.delete(record);

            throw new ResponseStatusException(
                    HttpStatus.GONE,
                    "OTP expired. Please register again."
            );
        }

        if (record.getAttempts() >= 5) {
            otpRepository.delete(record);

            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS,
                    "Maximum OTP attempts exceeded."
            );
        }

        if (request.getOtp() == null ||
            !passwordEncoder.matches(
                    request.getOtp(),
                    record.getOtpHash())) {

            record.setAttempts(record.getAttempts() + 1);
            otpRepository.save(record);

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid OTP."
            );
        }

        if (customerRepository.existsByEmail(email)) {
            otpRepository.delete(record);

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered."
            );
        }

        Customer customer = new Customer();

        customer.setFirstName(record.getFirstName());
        customer.setLastName(record.getLastName());
        customer.setEmail(email);
        customer.setPassword(record.getPasswordHash());
        customer.setMobile(record.getMobile());

        customer.setEmailVerified(true);
        customer.setEnabled(true);
        customer.setRole("USER");

        customerRepository.save(customer);

        otpRepository.delete(record);
    }

    // Generate 6-digit OTP
    private String generateOtp() {
        return String.format(
                "%06d",
                random.nextInt(1000000)
        );
    }

    // Send OTP through email
    private void sendEmail(String email, String otp) {

        SimpleMailMessage message = new SimpleMailMessage();

        message.setTo(email);
        message.setSubject("Email Verification OTP");

        message.setText(
                "Hello,\n\n" +
                "Your registration OTP is: " + otp + "\n\n" +
                "This OTP is valid for 5 minutes.\n" +
                "Do not share this OTP with anyone.\n\n" +
                "Thank you!"
        );

        try {
            mailSender.send(message);

        } catch (MailParseException e) {
            // Address hi invalid hai
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email does not exist. Please enter a correct email."
            );

        } catch (Exception e) {
            log.error("Failed to send OTP email to {}", email, e);

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to send OTP email. Please try again."
            );
        }
    }

    // Domain ka mail server (MX record) hai ya nahi
    private boolean hasValidMailServer(String email) {

        String domain = email.substring(email.indexOf('@') + 1);

        Hashtable<String, String> env = new Hashtable<>();
        env.put("java.naming.factory.initial",
                "com.sun.jndi.dns.DnsContextFactory");
        env.put("com.sun.jndi.dns.timeout.initial", "3000");
        env.put("com.sun.jndi.dns.timeout.retries", "1");

        DirContext ctx = null;

        try {
            ctx = new InitialDirContext(env);

            Attributes attrs =
                    ctx.getAttributes(domain, new String[] { "MX", "A" });

            Attribute mx = attrs.get("MX");
            Attribute a = attrs.get("A");

            return (mx != null && mx.size() > 0) ||
                   (a != null && a.size() > 0);

        } catch (NameNotFoundException e) {
            // Domain exist hi nahi karta
            return false;

        } catch (NamingException e) {
            // DNS timeout / network issue: real users ko block mat karo
            log.warn("DNS check failed for {}: {}", domain, e.getMessage());
            return true;

        } finally {
            if (ctx != null) {
                try { ctx.close(); } catch (NamingException ignored) { }
            }
        }
    }

    private String normalizeEmail(String email) {

        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Email is required."
            );
        }

        return email.trim().toLowerCase(Locale.ROOT);
    }
}