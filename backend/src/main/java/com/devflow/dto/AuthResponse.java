package com.devflow.dto;

public record AuthResponse(
    String token,
    UserDto user
) {}
