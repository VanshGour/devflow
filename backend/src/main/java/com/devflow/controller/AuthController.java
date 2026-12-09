package com.devflow.controller;

import com.devflow.dto.*;
import com.devflow.model.Role;
import com.devflow.model.User;
import com.devflow.repository.UserRepository;
import com.devflow.security.JwtService;
import com.devflow.service.CurrentUserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;

    private static final String[] AVATAR_COLORS = {"#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"};

    public AuthController(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        CurrentUserService currentUserService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody AuthRequest req) {
        User user = userRepository.findByEmail(req.email().trim().toLowerCase())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        String token = jwtService.generateToken(user.getEmail(), user.getId(), user.getRole());
        return new AuthResponse(token, UserDto.from(user));
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        // Self-registration always starts as DEVELOPER unless explicitly upgraded by Admin
        user.setRole(Role.DEVELOPER);
        user.setTitle(req.title() != null && !req.title().isBlank() ? req.title() : "Software Engineer");
        user.setGithubUsername(req.githubUsername());
        user.setAvatarColor(AVATAR_COLORS[(int) (userRepository.count() % AVATAR_COLORS.length)]);
        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved.getEmail(), saved.getId(), saved.getRole());
        return new AuthResponse(token, UserDto.from(saved));
    }

    @GetMapping("/me")
    public UserDto me() {
        return UserDto.from(currentUserService.requireCurrentUser());
    }

    @GetMapping("/demo-users")
    public List<UserDto> demoUsers() {
        return userRepository.findAll().stream().map(UserDto::from).toList();
    }
}
