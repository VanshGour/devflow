package com.devflow.controller;

import com.devflow.dto.UserDto;
import com.devflow.model.Role;
import com.devflow.model.User;
import com.devflow.repository.UserRepository;
import com.devflow.service.ActivityService;
import com.devflow.service.CurrentUserService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final ActivityService activityService;

    public UserController(
        UserRepository userRepository,
        CurrentUserService currentUserService,
        ActivityService activityService
    ) {
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
    }

    @GetMapping
    public List<UserDto> listUsers() {
        return userRepository.findAll().stream().map(UserDto::from).toList();
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public UserDto updateRole(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User actor = currentUserService.requireCurrentUser();
        User target = userRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Role newRole;
        try {
            newRole = Role.valueOf(body.getOrDefault("role", "").toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid role");
        }
        target.setRole(newRole);
        User saved = userRepository.save(target);
        activityService.record(
            null, actor, actor.getName(), "ROLE_CHANGED",
            "USER", saved.getId(), saved.getName(),
            saved.getName(), "changed role of " + saved.getName() + " to " + newRole.name()
        );
        return UserDto.from(saved);
    }
}
