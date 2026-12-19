
package com.example.aa23.controller;

import com.example.aa23.dto.RegisterRequest;
import com.example.aa23.dto.LoginRequest;
import com.example.aa23.dto.AuthResponse;
import com.example.aa23.entity.Customer;
import com.example.aa23.repository.CustomerRepository;
import com.example.aa23.services.CustomerService;
import com.example.aa23.jwt.JwtService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "http://localhost:5173")
public class AuthController {

    private final CustomerService customerService;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final CustomerRepository customerRepository;

    @Autowired
    public AuthController(
            CustomerService customerService,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            CustomerRepository customerRepository) {

        this.customerService = customerService;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.customerRepository = customerRepository;
    }

    // REGISTER
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {

        try {
            customerService.register(request);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", "Registration successful!"));

        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", ex.getMessage()));
        }
    }

    // LOGIN
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {

        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.getEmail(),
                                request.getPassword()
                        )
                );

        String email = authentication.getName();
        String token = jwtService.generateToken(email);

        AuthResponse response = new AuthResponse(
                "Login successful!",
                token,
                email
        );

        return ResponseEntity.ok(response);
    }

    // PROFILE - JWT Protected API
    @GetMapping("/profile")
    public ResponseEntity<?> profile(Authentication authentication) {

        if (authentication == null ||
                !authentication.isAuthenticated()) {

            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "User not authenticated"));
        }

        String email = authentication.getName();

        Customer customer = customerRepository.findByEmail(email)
                .orElse(null);

        if (customer == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Customer not found"));
        }

        return ResponseEntity.ok(
                Map.of(
                        "message", "Profile accessed successfully!",
                        "id", customer.getId(),
                        "firstName", customer.getFirstName(),
                        "lastName", customer.getLastName(),
                        "email", customer.getEmail(),
                        "mobile", customer.getMobile() == null ? "" : customer.getMobile(),
                        "role", customer.getRole()
                )
        );
    }
    

@PutMapping("/update-profile")
public ResponseEntity<?> updateProfile(
        @RequestBody Map<String, String> request,
        Authentication authentication) {

    if (authentication == null ||
            !authentication.isAuthenticated()) {

        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("message", "User not authenticated"));
    }

    String email = authentication.getName();

    Customer customer = customerRepository.findByEmail(email)
            .orElse(null);

    if (customer == null) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("message", "Customer not found"));
    }

    String firstName = request.get("firstName");
    String lastName = request.get("lastName");
    String mobile = request.get("mobile");

    if (firstName == null || firstName.isBlank() ||
            lastName == null || lastName.isBlank()) {

        return ResponseEntity.badRequest()
                .body(Map.of("message", "First name and last name are required"));
    }

    customer.setFirstName(firstName.trim());
    customer.setLastName(lastName.trim());
    customer.setMobile(mobile == null ? null : mobile.trim());

    customerRepository.save(customer);

    return ResponseEntity.ok(
            Map.of(
                    "message", "Profile updated successfully!",
                    "id", customer.getId(),
                    "firstName", customer.getFirstName(),
                    "lastName", customer.getLastName(),
                    "email", customer.getEmail(),
                    "mobile", customer.getMobile() == null ? "" : customer.getMobile(),
                    "role", customer.getRole()
            )
    );
}

}
