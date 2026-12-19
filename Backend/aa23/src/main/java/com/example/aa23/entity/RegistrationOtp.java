
package com.example.aa23.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "registration_otp")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegistrationOtp {

    @Id
    private String email;

    @Column(nullable = false)
    private String otpHash;

    @Column(nullable = false)
    private LocalDateTime expiryTime;

    @Column(nullable = false)
    private LocalDateTime resendAllowedAt;

    @Column(nullable = false)
    private int attempts;

    private String firstName;

    private String lastName;

    @Column(nullable = false)
    private String passwordHash;

    private String mobile;
}
