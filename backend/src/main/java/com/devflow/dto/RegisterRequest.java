package com.devflow.dto;

import com.devflow.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record RegisterRequest(
    @NotBlank String name,
    @NotBlank @Email String email,
    @NotBlank String password,
    Role role,
    String title,
    String githubUsername
) {}
