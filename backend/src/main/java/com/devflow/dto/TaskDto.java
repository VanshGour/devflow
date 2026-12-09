package com.devflow.dto;

import com.devflow.model.TaskItem;
import com.devflow.model.TaskPriority;
import com.devflow.model.TaskStatus;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public record TaskDto(
    Long id,
    String issueKey,
    String title,
    String description,
    TaskStatus status,
    TaskPriority priority,
    String category,
    Integer storyPoints,
    LocalDate dueDate,
    Integer position,
    Integer subtasksTotal,
    Integer subtasksCompleted,
    Integer attachmentsCount,
    List<String> previewImages,
    Long projectId,
    Long sprintId,
    String sprintName,
    UserDto reporter,
    List<UserDto> assignees,
    int commentsCount,
    List<GitHubLinkDto> githubLinks,
    Instant createdAt,
    Instant updatedAt
) {
    public static TaskDto from(TaskItem t) {
        List<String> images = (t.getPreviewImages() == null || t.getPreviewImages().isBlank())
            ? Collections.emptyList()
            : Arrays.stream(t.getPreviewImages().split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        return new TaskDto(
            t.getId(),
            t.getIssueKey(),
            t.getTitle(),
            t.getDescription(),
            t.getStatus(),
            t.getPriority(),
            t.getCategory(),
            t.getStoryPoints(),
            t.getDueDate(),
            t.getPosition(),
            t.getSubtasksTotal(),
            t.getSubtasksCompleted(),
            t.getAttachmentsCount(),
            images,
            t.getProject().getId(),
            t.getSprint() != null ? t.getSprint().getId() : null,
            t.getSprint() != null ? t.getSprint().getName() : null,
            UserDto.from(t.getReporter()),
            t.getAssignees().stream().map(UserDto::from).toList(),
            t.getComments() != null ? t.getComments().size() : 0,
            t.getGithubLinks() != null ? t.getGithubLinks().stream().map(GitHubLinkDto::from).toList() : Collections.emptyList(),
            t.getCreatedAt(),
            t.getUpdatedAt()
        );
    }
}
