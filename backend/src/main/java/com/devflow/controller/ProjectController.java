package com.devflow.controller;

import com.devflow.dto.ProjectDto;
import com.devflow.model.Project;
import com.devflow.model.User;
import com.devflow.repository.ProjectRepository;
import com.devflow.repository.UserRepository;
import com.devflow.service.ActivityService;
import com.devflow.service.CurrentUserService;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final ActivityService activityService;

    public ProjectController(
        ProjectRepository projectRepository,
        UserRepository userRepository,
        CurrentUserService currentUserService,
        ActivityService activityService
    ) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
    }

    @GetMapping
    @Cacheable("projects")
    public List<ProjectDto> list() {
        return projectRepository.findAll().stream().map(ProjectDto::from).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @CacheEvict(value = "projects", allEntries = true)
    public ProjectDto create(@RequestBody Map<String, String> body) {
        User actor = currentUserService.requireCurrentUser();
        String name = body.getOrDefault("name", "").trim();
        String keyPrefix = body.getOrDefault("keyPrefix", "").trim().toUpperCase();
        if (name.isEmpty() || keyPrefix.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project name and keyPrefix are required");
        }
        if (projectRepository.findByKeyPrefix(keyPrefix).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Project key already exists");
        }
        Project project = new Project(
            keyPrefix,
            name,
            body.getOrDefault("description", ""),
            body.getOrDefault("githubRepo", ""),
            actor
        );
        project.setMembers(new HashSet<>(userRepository.findAll()));
        Project saved = projectRepository.save(project);
        activityService.record(
            saved, actor, actor.getName(), "PROJECT_CREATED",
            "PROJECT", saved.getId(), saved.getName(),
            saved.getName(), "created project " + saved.getName() + " (" + saved.getKeyPrefix() + ")"
        );
        return ProjectDto.from(saved);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    @CacheEvict(value = "projects", allEntries = true)
    public void delete(@PathVariable Long id) {
        Project project = projectRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        projectRepository.delete(project);
    }
}
