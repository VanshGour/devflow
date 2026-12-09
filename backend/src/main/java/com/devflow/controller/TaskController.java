package com.devflow.controller;

import com.devflow.dto.TaskCommentDto;
import com.devflow.dto.TaskDto;
import com.devflow.model.*;
import com.devflow.repository.*;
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
import java.util.*;

@RestController
@RequestMapping("/api")
public class TaskController {
    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final SprintRepository sprintRepository;
    private final UserRepository userRepository;
    private final TaskCommentRepository commentRepository;
    private final CurrentUserService currentUserService;
    private final ActivityService activityService;
    private final RealtimeEventService realtimeEventService;

    public TaskController(
        TaskRepository taskRepository,
        ProjectRepository projectRepository,
        SprintRepository sprintRepository,
        UserRepository userRepository,
        TaskCommentRepository commentRepository,
        CurrentUserService currentUserService,
        ActivityService activityService,
        RealtimeEventService realtimeEventService
    ) {
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.sprintRepository = sprintRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
        this.realtimeEventService = realtimeEventService;
    }

    @GetMapping("/projects/{projectId}/tasks")
    @Transactional(readOnly = true)
    public List<TaskDto> listByProject(@PathVariable Long projectId) {
        return taskRepository.findByProjectIdOrderByPositionAscCreatedAtDesc(projectId)
            .stream().map(TaskDto::from).toList();
    }

    @GetMapping("/tasks/{id}")
    @Transactional(readOnly = true)
    public TaskDto getOne(@PathVariable Long id) {
        TaskItem task = taskRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        return TaskDto.from(task);
    }

    @PostMapping("/projects/{projectId}/tasks")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public TaskDto create(@PathVariable Long projectId, @RequestBody Map<String, Object> body) {
        User actor = currentUserService.requireCurrentUser();
        Project project = projectRepository.findById(projectId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));

        String title = String.valueOf(body.getOrDefault("title", "")).trim();
        if (title.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Task title is required");
        }

        TaskItem task = new TaskItem();
        long nextNum = taskRepository.countByProjectId(projectId) + 101;
        String candidateKey = project.getKeyPrefix() + "-" + nextNum;
        while (taskRepository.findByIssueKeyIgnoreCase(candidateKey).isPresent()) {
            nextNum++;
            candidateKey = project.getKeyPrefix() + "-" + nextNum;
        }
        task.setIssueKey(candidateKey);
        task.setTitle(title);
        task.setDescription(Objects.toString(body.get("description"), ""));
        task.setStatus(parseEnum(TaskStatus.class, body.get("status"), TaskStatus.TODO));
        task.setPriority(parseEnum(TaskPriority.class, body.get("priority"), TaskPriority.MEDIUM));
        task.setCategory(Objects.toString(body.get("category"), "Development"));
        task.setStoryPoints(body.get("storyPoints") instanceof Number n ? n.intValue() : 3);
        task.setSubtasksTotal(body.get("subtasksTotal") instanceof Number n ? n.intValue() : 0);
        task.setSubtasksCompleted(body.get("subtasksCompleted") instanceof Number n ? n.intValue() : 0);
        task.setAttachmentsCount(body.get("attachmentsCount") instanceof Number n ? n.intValue() : 0);
        if (body.get("dueDate") != null && !body.get("dueDate").toString().isBlank()) {
            task.setDueDate(LocalDate.parse(body.get("dueDate").toString()));
        }
        task.setProject(project);
        task.setReporter(actor);

        if (body.get("sprintId") instanceof Number sprintIdNum) {
            sprintRepository.findById(sprintIdNum.longValue()).ifPresent(task::setSprint);
        } else {
            sprintRepository.findByProjectIdAndStatus(projectId, SprintStatus.ACTIVE)
                .ifPresent(task::setSprint);
        }

        applyAssignees(task, body.get("assigneeIds"));

        TaskItem saved = taskRepository.save(task);
        TaskDto dto = TaskDto.from(saved);

        activityService.record(
            project, actor, actor.getName(), "TASK_CREATED",
            "TASK", saved.getId(), saved.getTitle(),
            saved.getTitle(), "created task " + saved.getIssueKey() + " (" + saved.getTitle() + ")"
        );
        activityService.notifyUsers(
            saved.getAssignees(), actor,
            "Assigned to " + saved.getIssueKey(),
            actor.getName() + " assigned you to " + saved.getTitle(),
            "TASK", saved.getId()
        );
        realtimeEventService.publishTaskEvent("TASK_CREATED", project.getId(), dto);
        return dto;
    }

    @PutMapping("/tasks/{id}")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public TaskDto update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        User actor = currentUserService.requireCurrentUser();
        TaskItem task = taskRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));

        TaskStatus prevStatus = task.getStatus();

        if (body.containsKey("title") && body.get("title") != null) {
            task.setTitle(body.get("title").toString().trim());
        }
        if (body.containsKey("description")) {
            task.setDescription(Objects.toString(body.get("description"), ""));
        }
        if (body.containsKey("status")) {
            task.setStatus(parseEnum(TaskStatus.class, body.get("status"), task.getStatus()));
        }
        if (body.containsKey("priority")) {
            task.setPriority(parseEnum(TaskPriority.class, body.get("priority"), task.getPriority()));
        }
        if (body.containsKey("category") && body.get("category") != null) {
            task.setCategory(body.get("category").toString());
        }
        if (body.get("storyPoints") instanceof Number n) {
            task.setStoryPoints(n.intValue());
        }
        if (body.get("subtasksTotal") instanceof Number n) {
            task.setSubtasksTotal(n.intValue());
        }
        if (body.get("subtasksCompleted") instanceof Number n) {
            task.setSubtasksCompleted(n.intValue());
        }
        if (body.containsKey("dueDate")) {
            Object dd = body.get("dueDate");
            task.setDueDate(dd != null && !dd.toString().isBlank() ? LocalDate.parse(dd.toString()) : null);
        }
        if (body.containsKey("sprintId")) {
            Object sp = body.get("sprintId");
            if (sp instanceof Number spNum) {
                sprintRepository.findById(spNum.longValue()).ifPresent(task::setSprint);
            } else {
                task.setSprint(null);
            }
        }
        if (body.containsKey("assigneeIds")) {
            applyAssignees(task, body.get("assigneeIds"));
        }

        TaskItem saved = taskRepository.save(task);
        TaskDto dto = TaskDto.from(saved);

        String actionDesc = prevStatus != saved.getStatus()
            ? "changed status of " + saved.getTitle() + " to " + formatStatus(saved.getStatus())
            : "updated details of " + saved.getTitle();

        activityService.record(
            saved.getProject(), actor, actor.getName(), "TASK_UPDATED",
            "TASK", saved.getId(), saved.getTitle(),
            saved.getTitle(), actionDesc
        );
        realtimeEventService.publishTaskEvent("TASK_UPDATED", saved.getProject().getId(), dto);
        return dto;
    }

    @PatchMapping("/tasks/{id}/move")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public TaskDto move(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        User actor = currentUserService.requireCurrentUser();
        TaskItem task = taskRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));

        TaskStatus nextStatus = parseEnum(TaskStatus.class, body.get("status"), task.getStatus());
        Integer nextPos = body.get("position") instanceof Number n ? n.intValue() : task.getPosition();

        TaskStatus prevStatus = task.getStatus();
        task.setStatus(nextStatus);
        task.setPosition(nextPos);

        TaskItem saved = taskRepository.save(task);
        TaskDto dto = TaskDto.from(saved);

        if (prevStatus != nextStatus) {
            activityService.record(
                saved.getProject(), actor, actor.getName(), "TASK_MOVED",
                "TASK", saved.getId(), saved.getTitle(),
                saved.getTitle(), "changed status of " + saved.getTitle() + " to " + formatStatus(nextStatus)
            );
            activityService.notifyUsers(
                saved.getAssignees(), actor,
                saved.getIssueKey() + " moved to " + formatStatus(nextStatus),
                actor.getName() + " moved " + saved.getTitle() + " to " + formatStatus(nextStatus),
                "TASK", saved.getId()
            );
        }
        realtimeEventService.publishTaskEvent("TASK_MOVED", saved.getProject().getId(), dto);
        return dto;
    }

    @DeleteMapping("/tasks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public void delete(@PathVariable Long id) {
        User actor = currentUserService.requireCurrentUser();
        TaskItem task = taskRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        Long projectId = task.getProject().getId();
        String title = task.getTitle();
        Project project = task.getProject();
        taskRepository.delete(task);
        activityService.record(
            project, actor, actor.getName(), "TASK_DELETED",
            "TASK", id, title, title, "deleted task " + title
        );
        realtimeEventService.publishTaskDeleted(projectId, id);
    }

    @GetMapping("/tasks/{id}/comments")
    @Transactional(readOnly = true)
    public List<TaskCommentDto> listComments(@PathVariable Long id) {
        return commentRepository.findByTaskIdOrderByCreatedAtAsc(id)
            .stream().map(TaskCommentDto::from).toList();
    }

    @PostMapping("/tasks/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public TaskCommentDto addComment(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User actor = currentUserService.requireCurrentUser();
        TaskItem task = taskRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));
        String content = body.getOrDefault("content", "").trim();
        if (content.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Comment cannot be empty");
        }
        TaskComment saved = commentRepository.save(new TaskComment(task, actor, content));
        TaskDto taskDto = TaskDto.from(task);
        activityService.record(
            task.getProject(), actor, actor.getName(), "COMMENT_ADDED",
            "TASK", task.getId(), task.getTitle(),
            task.getTitle(), "commented on " + task.getTitle()
        );
        activityService.notifyUsers(
            task.getAssignees(), actor,
            "New comment on " + task.getIssueKey(),
            actor.getName() + ": " + (content.length() > 70 ? content.substring(0, 70) + "..." : content),
            "TASK", task.getId()
        );
        realtimeEventService.publishTaskEvent("TASK_UPDATED", task.getProject().getId(), taskDto);
        return TaskCommentDto.from(saved);
    }

    private void applyAssignees(TaskItem task, Object rawIds) {
        if (rawIds instanceof Collection<?> col) {
            Set<User> assignees = new HashSet<>();
            for (Object item : col) {
                if (item instanceof Number num) {
                    userRepository.findById(num.longValue()).ifPresent(assignees::add);
                }
            }
            task.setAssignees(assignees);
        }
    }

    private <E extends Enum<E>> E parseEnum(Class<E> type, Object value, E fallback) {
        if (value == null) return fallback;
        try {
            return Enum.valueOf(type, value.toString().trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return fallback;
        }
    }

    private String formatStatus(TaskStatus status) {
        return switch (status) {
            case TODO -> "To Do";
            case IN_PROGRESS -> "In Progress";
            case REVIEW -> "Review";
            case COMPLETED -> "Completed";
        };
    }
}
