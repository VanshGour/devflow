package com.devflow.dto;

import com.devflow.model.Role;
import com.devflow.model.User;

public record UserDto(
    Long id,
    String name,
    String email,
    Role role,
    String title,
    String avatarColor,
    String avatarUrl,
    String githubUsername
) {
    public static UserDto from(User u) {
        if (u == null) return null;
        return new UserDto(
            u.getId(),
            u.getName(),
            u.getEmail(),
            u.getRole(),
            u.getTitle(),
            u.getAvatarColor(),
            u.getAvatarUrl(),
            u.getGithubUsername()
        );
    }
}
