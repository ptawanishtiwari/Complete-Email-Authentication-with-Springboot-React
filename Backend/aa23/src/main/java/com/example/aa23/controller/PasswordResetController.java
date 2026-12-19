
package com.example.aa23.controller;

import com.example.aa23.dto.ForgotPasswordRequest;
import com.example.aa23.dto.VerifyResetOtpRequest;
import com.example.aa23.dto.ResetPasswordRequest;
import com.example.aa23.services.PasswordResetService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/password/forgot")
@RequiredArgsConstructor
@CrossOrigin(origins = "http://localhost:5173")
public class PasswordResetController {

    private final PasswordResetService passwordResetService;

    // Send OTP
    @PostMapping("/send-otp")
    public ResponseEntity<Map<String, String>> sendOtp(
            @RequestBody ForgotPasswordRequest request) {

        return ResponseEntity.ok(
                passwordResetService.sendOtp(request));
    }

    // Resend OTP
    @PostMapping("/resend-otp")
    public ResponseEntity<Map<String, String>> resendOtp(
            @RequestBody ForgotPasswordRequest request) {

        return ResponseEntity.ok(
                passwordResetService.resendOtp(request));
    }

    // Verify OTP
    @PostMapping("/verify-otp")
    public ResponseEntity<Map<String, String>> verifyOtp(
            @RequestBody VerifyResetOtpRequest request) {

        return ResponseEntity.ok(
                passwordResetService.verifyOtp(request));
    }

    // Reset Password
    @PostMapping("/reset")
    public ResponseEntity<Map<String, String>> resetPassword(
            @RequestBody ResetPasswordRequest request) {

        return ResponseEntity.ok(
                passwordResetService.resetPassword(request));
    }
}
