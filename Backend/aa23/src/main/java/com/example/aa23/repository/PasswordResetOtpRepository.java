
package com.example.aa23.repository;

import com.example.aa23.entity.PasswordResetOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PasswordResetOtpRepository
        extends JpaRepository<PasswordResetOtp, String> {
}
