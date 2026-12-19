
package com.example.aa23.dto;

import lombok.Data;

@Data
public class VerifyResetOtpRequest {
    private String email;
    private String otp;
}
