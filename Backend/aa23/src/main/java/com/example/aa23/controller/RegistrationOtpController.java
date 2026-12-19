
package com.example.aa23.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.aa23.dto.RegisterRequest;
import com.example.aa23.dto.SendOtpRequest;
import com.example.aa23.dto.VerifyOtpRequest;
import com.example.aa23.services.RegistrationOtpService;

@RestController
@RequestMapping("/api/registration")
@CrossOrigin(origins = "http://localhost:5173")
public class RegistrationOtpController {

    private final RegistrationOtpService otpService;

    public RegistrationOtpController(
            RegistrationOtpService otpService) {
        this.otpService = otpService;
    }

    // Send registration OTP
    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(
            @RequestBody RegisterRequest request) {

        otpService.sendOtp(request);

        return ResponseEntity.ok(
                Map.of("message", "OTP sent successfully to your email.")
        );
    }

    // Resend OTP
    @PostMapping("/resend-otp")
    public ResponseEntity<?> resendOtp(
            @RequestBody SendOtpRequest request) {

        otpService.resendOtp(request);

        return ResponseEntity.ok(
                Map.of("message", "New OTP sent successfully.")
        );
    }

    // Verify OTP
    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(
            @RequestBody VerifyOtpRequest request) {

        otpService.verifyOtp(request);

        return ResponseEntity.ok(
                Map.of("message", "Email verified and account created successfully.")
        );
    }
}
