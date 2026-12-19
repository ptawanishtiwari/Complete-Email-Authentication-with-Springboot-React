package com.example.aa23.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.aa23.entity.RegistrationOtp;

@Repository
public interface RegistrationOtpRepository extends JpaRepository<RegistrationOtp, String> {

}
