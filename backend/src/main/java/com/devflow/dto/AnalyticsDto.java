package com.devflow.dto;

import java.util.List;
import java.util.Map;

public record AnalyticsDto(
    long totalTasks,
    long completedTasks,
    int totalStoryPoints,
    int completedStoryPoints,
    int totalHoursLogged,
    long linkedPullRequests,
    long mergedPullRequests,
    Map<String, Long> statusBreakdown,
    Map<String, Long> priorityBreakdown,
    List<MemberProductivity> memberProductivity,
    List<SprintVelocityPoint> sprintVelocity,
    List<BurndownPoint> burndown
) {
    public record MemberProductivity(
        Long userId,
        String name,
        String role,
        String avatarColor,
        long tasksAssigned,
        long tasksCompleted,
        int storyPointsCompleted,
        double hoursLogged
    ) {}

    public record SprintVelocityPoint(
        String sprintName,
        int committedPoints,
        int completedPoints
    ) {}

    public record BurndownPoint(
        String day,
        int idealRemaining,
        int actualRemaining
    ) {}
}
