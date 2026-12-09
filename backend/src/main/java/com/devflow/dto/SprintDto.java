package com.devflow.dto;

import com.devflow.model.Sprint;
import com.devflow.model.SprintStatus;
import java.time.LocalDate;

public record SprintDto(
    Long id,
    String name,
    String goal,
    SprintStatus status,
    LocalDate startDate,
    LocalDate endDate,
    Long projectId,
    long totalTasks,
    long completedTasks,
    int totalPoints,
    int completedPoints
) {
    public static SprintDto from(Sprint s, long totalTasks, long completedTasks, int totalPoints, int completedPoints) {
        return new SprintDto(
            s.getId(),
            s.getName(),
            s.getGoal(),
            s.getStatus(),
            s.getStartDate(),
            s.getEndDate(),
            s.getProject().getId(),
            totalTasks,
            completedTasks,
            totalPoints,
            completedPoints
        );
    }
}
