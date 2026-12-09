package com.devflow.dto;

import com.devflow.model.Project;
import java.util.List;

public record ProjectDto(
    Long id,
    String keyPrefix,
    String name,
    String description,
    String githubRepo,
    UserDto owner,
    List<UserDto> members
) {
    public static ProjectDto from(Project p) {
        return new ProjectDto(
            p.getId(),
            p.getKeyPrefix(),
            p.getName(),
            p.getDescription(),
            p.getGithubRepo(),
            UserDto.from(p.getOwner()),
            p.getMembers().stream().map(UserDto::from).toList()
        );
    }
}
