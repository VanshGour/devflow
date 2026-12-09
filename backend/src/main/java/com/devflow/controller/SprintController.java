package com.devflow.controller;

import com.devflow.dto.SprintDto;
import com.devflow.model.*;
import com.devflow.repository.ProjectRepository;
import com.devflow.repository.SprintRepository;
import com.devflow.repository.TaskRepository;
import com.devflow.service.ActivityService;
import com.devflow.service.CurrentUserService;
import com.devflow.service.RealtimeEventService;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
public class SprintController {
    private final SprintRepository sprintRepository;
    private final ProjectRepository projectRepository;
    private final TaskRepository taskRepository;
    private final CurrentUserService currentUserService;
    private final ActivityService activityService;
    private final RealtimeEventService realtimeEventService;

    public SprintController(
        SprintRepository sprintRepository,
        ProjectRepository projectRepository,
        TaskRepository taskRepository,
        CurrentUserService currentUserService,
        ActivityService activityService,
        RealtimeEventService realtimeEventService
    ) {
        this.sprintRepository = sprintRepository;
        this.projectRepository = projectRepository;
        this.taskRepository = taskRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
        this.realtimeEventService = realtimeEventService;
    }

    @GetMapping("/projects/{projectId}/sprints")
    @Transactional(readOnly = true)
    public List<SprintDto> listByProject(@PathVariable Long projectId) {
        List<TaskItem> projectTasks = taskRepository.findByProjectIdOrderByPositionAscCreatedAtDesc(projectId);
        return sprintRepository.findByProjectIdOrderByCreatedAtDesc(projectId).stream()
            .map(s -> toDto(s, projectTasks))
            .toList();
    }

    @PostMapping("/projects/{projectId}/sprints")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public SprintDto create(@PathVariable Long projectId, @RequestBody Map<String, String> body) {
        User actor = currentUserService.requireCurrentUser();
        Project project = projectRepository.findById(projectId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        String name = body.getOrDefault("name", "").trim();
        if (name.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sprint name is required");
        }
        LocalDate start = body.containsKey("startDate") && !body.get("startDate").isBlank()
            ? LocalDate.parse(body.get("startDate")) : LocalDate.now();
        LocalDate end = body.containsKey("endDate") && !body.get("endDate").isBlank()
            ? LocalDate.parse(body.get("endDate")) : start.plusDays(14);

        Sprint sprint = new Sprint(
            name,
            body.getOrDefault("goal", ""),
            SprintStatus.PLANNED,
            start,
            end,
            project
        );
        Sprint saved = sprintRepository.save(sprint);
        SprintDto dto = toDto(saved, List.of());
        activityService.record(
            project, actor, actor.getName(), "SPRINT_CREATED",
            "SPRINT", saved.getId(), saved.getName(),
            saved.getName(), "created sprint " + saved.getName()
        );
        realtimeEventService.publishSprintEvent(project.getId(), dto);
        return dto;
    }

    @PostMapping("/sprints/{id}/start")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public SprintDto startSprint(@PathVariable Long id) {
        User actor = currentUserService.requireCurrentUser();
        Sprint sprint = sprintRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sprint not found"));
        sprintRepository.findByProjectIdAndStatus(sprint.getProject().getId(), SprintStatus.ACTIVE)
            .ifPresent(existing -> {
                if (!existing.getId().equals(id)) {
                    existing.setStatus(SprintStatus.COMPLETED);
                    sprintRepository.save(existing);
                }
            });
        sprint.setStatus(SprintStatus.ACTIVE);
        Sprint saved = sprintRepository.save(sprint);
        List<TaskItem> tasks = taskRepository.findByProjectIdOrderByPositionAscCreatedAtDesc(saved.getProject().getId());
        SprintDto dto = toDto(saved, tasks);
        activityService.record(
            saved.getProject(), actor, actor.getName(), "SPRINT_STARTED",
            "SPRINT", saved.getId(), saved.getName(),
            saved.getName(), "started sprint " + saved.getName()
        );
        realtimeEventService.publishSprintEvent(saved.getProject().getId(), dto);
        return dto;
    }

    @PostMapping("/sprints/{id}/complete")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public SprintDto completeSprint(@PathVariable Long id) {
        User actor = currentUserService.requireCurrentUser();
        Sprint sprint = sprintRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sprint not found"));
        sprint.setStatus(SprintStatus.COMPLETED);
        Sprint saved = sprintRepository.save(sprint);
        List<TaskItem> tasks = taskRepository.findByProjectIdOrderByPositionAscCreatedAtDesc(saved.getProject().getId());
        SprintDto dto = toDto(saved, tasks);
        activityService.record(
            saved.getProject(), actor, actor.getName(), "SPRINT_COMPLETED",
            "SPRINT", saved.getId(), saved.getName(),
            saved.getName(), "completed sprint " + saved.getName()
        );
        realtimeEventService.publishSprintEvent(saved.getProject().getId(), dto);
        return dto;
    }

    private SprintDto toDto(Sprint sprint, List<TaskItem> allTasks) {
        List<TaskItem> spTasks = allTasks.stream()
            .filter(t -> t.getSprint() != null && t.getSprint().getId().equals(sprint.getId()))
            .toList();
        long completed = spTasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        int totalPts = spTasks.stream().mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0)).sum();
        int donePts = spTasks.stream()
            .filter(t -> t.getStatus() == TaskStatus.COMPLETED)
            .mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0))
            .sum();
        return SprintDto.from(sprint, spTasks.size(), completed, totalPts, donePts);
    }
}
