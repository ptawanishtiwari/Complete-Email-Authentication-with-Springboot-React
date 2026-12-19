package com.example.aa23.services;

import com.example.aa23.dto.RegisterRequest;
import com.example.aa23.entity.Customer;
import com.example.aa23.repository.CustomerRepository;

import org.springframework.stereotype.Service;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

@Service
public class CustomerService implements UserDetailsService {

    private final CustomerRepository customerRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public CustomerService(
            CustomerRepository customerRepository,
            BCryptPasswordEncoder passwordEncoder) {

        this.customerRepository = customerRepository;
        this.passwordEncoder = passwordEncoder;
    }

    // Registration
    public Customer register(RegisterRequest request) {

        if (customerRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException(
                "Email already registered!"
            );
        }

        Customer customer = new Customer();

        customer.setFirstName(request.getFirstName());
        customer.setLastName(request.getLastName());
        customer.setEmail(request.getEmail());

        // Encrypt password
        customer.setPassword(
            passwordEncoder.encode(request.getPassword())
        );

        customer.setMobile(request.getMobile());

        // role is already USER by default in Customer.java

        return customerRepository.save(customer);
    }

    // Load user details for Spring Security
    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        Customer customer = customerRepository.findByEmail(email)
            .orElseThrow(() ->
                new UsernameNotFoundException(
                    "Customer not found: " + email
                )
            );

        return User.builder()
            .username(customer.getEmail())
            .password(customer.getPassword())
            .authorities("ROLE_" + customer.getRole())
            .disabled(!customer.isEnabled())
            .build();
    }
}

