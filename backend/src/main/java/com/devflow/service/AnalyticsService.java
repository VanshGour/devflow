package com.devflow.service;

import com.devflow.dto.AnalyticsDto;
import com.devflow.model.*;
import com.devflow.repository.*;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class AnalyticsService {
    private final TaskRepository taskRepository;
    private final SprintRepository sprintRepository;
    private final UserRepository userRepository;
    private final TimeLogRepository timeLogRepository;

    public AnalyticsService(
        TaskRepository taskRepository,
        SprintRepository sprintRepository,
        UserRepository userRepository,
        TimeLogRepository timeLogRepository
    ) {
        this.taskRepository = taskRepository;
        this.sprintRepository = sprintRepository;
        this.userRepository = userRepository;
        this.timeLogRepository = timeLogRepository;
    }

    @Cacheable(value = "analytics", key = "#projectId")
    public AnalyticsDto getProjectAnalytics(Long projectId) {
        List<TaskItem> tasks = taskRepository.findByProjectIdOrderByPositionAscCreatedAtDesc(projectId);
        List<Sprint> sprints = sprintRepository.findByProjectIdOrderByCreatedAtDesc(projectId);
        List<User> users = userRepository.findAll();
        List<TimeLog> timeLogs = timeLogRepository.findByProjectId(projectId);

        long totalTasks = tasks.size();
        long completedTasks = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        int totalPoints = tasks.stream().mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0)).sum();
        int completedPoints = tasks.stream()
            .filter(t -> t.getStatus() == TaskStatus.COMPLETED)
            .mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0))
            .sum();

        int totalHours = (int) Math.round(timeLogs.stream().mapToInt(TimeLog::getMinutesLogged).sum() / 60.0);

        List<GitHubLink> allLinks = tasks.stream()
            .flatMap(t -> t.getGithubLinks().stream())
            .toList();
        long linkedPrs = allLinks.stream().filter(l -> l.getType() == GitHubLinkType.PULL_REQUEST).count();
        long mergedPrs = allLinks.stream()
            .filter(l -> l.getType() == GitHubLinkType.PULL_REQUEST && "MERGED".equalsIgnoreCase(l.getState()))
            .count();

        Map<String, Long> statusBreakdown = new LinkedHashMap<>();
        for (TaskStatus s : TaskStatus.values()) {
            statusBreakdown.put(s.name(), tasks.stream().filter(t -> t.getStatus() == s).count());
        }

        Map<String, Long> priorityBreakdown = new LinkedHashMap<>();
        for (TaskPriority p : TaskPriority.values()) {
            priorityBreakdown.put(p.name(), tasks.stream().filter(t -> t.getPriority() == p).count());
        }

        Map<Long, Integer> minutesByUser = timeLogs.stream()
            .collect(Collectors.groupingBy(tl -> tl.getUser().getId(), Collectors.summingInt(TimeLog::getMinutesLogged)));

        List<AnalyticsDto.MemberProductivity> memberStats = users.stream().map(u -> {
            List<TaskItem> assigned = tasks.stream()
                .filter(t -> t.getAssignees().stream().anyMatch(a -> a.getId().equals(u.getId())))
                .toList();
            long done = assigned.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
            int ptsDone = assigned.stream()
                .filter(t -> t.getStatus() == TaskStatus.COMPLETED)
                .mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0))
                .sum();
            double hrs = Math.round((minutesByUser.getOrDefault(u.getId(), 0) / 60.0) * 10.0) / 10.0;
            return new AnalyticsDto.MemberProductivity(
                u.getId(), u.getName(), u.getRole().name(), u.getAvatarColor(),
                assigned.size(), done, ptsDone, hrs
            );
        }).toList();

        List<Sprint> orderedSprints = new ArrayList<>(sprints);
        Collections.reverse(orderedSprints);
        List<AnalyticsDto.SprintVelocityPoint> velocity = orderedSprints.stream().map(sp -> {
            List<TaskItem> spTasks = tasks.stream()
                .filter(t -> t.getSprint() != null && t.getSprint().getId().equals(sp.getId()))
                .toList();
            int committed = spTasks.stream().mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0)).sum();
            int donePts = spTasks.stream()
                .filter(t -> t.getStatus() == TaskStatus.COMPLETED)
                .mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0))
                .sum();
            return new AnalyticsDto.SprintVelocityPoint(sp.getName(), committed, donePts);
        }).toList();

        Sprint activeSprint = sprints.stream()
            .filter(s -> s.getStatus() == SprintStatus.ACTIVE)
            .findFirst()
            .orElse(sprints.isEmpty() ? null : sprints.get(0));

        int sprintPoints = activeSprint == null ? totalPoints : tasks.stream()
            .filter(t -> t.getSprint() != null && t.getSprint().getId().equals(activeSprint.getId()))
            .mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0))
            .sum();
        int sprintRemaining = activeSprint == null ? (totalPoints - completedPoints) : tasks.stream()
            .filter(t -> t.getSprint() != null && t.getSprint().getId().equals(activeSprint.getId()))
            .filter(t -> t.getStatus() != TaskStatus.COMPLETED)
            .mapToInt(t -> Optional.ofNullable(t.getStoryPoints()).orElse(0))
            .sum();

        List<AnalyticsDto.BurndownPoint> burndown = new ArrayList<>();
        int days = 10;
        int base = Math.max(sprintPoints, 20);
        for (int i = 0; i <= days; i++) {
            int ideal = (int) Math.round(base * (1.0 - (double) i / days));
            int actual;
            if (i <= 7) {
                double progress = (double) i / 7.0;
                actual = (int) Math.round(base - (base - sprintRemaining) * progress);
            } else {
                actual = sprintRemaining;
            }
            burndown.add(new AnalyticsDto.BurndownPoint("D" + (i + 1), ideal, Math.max(actual, 0)));
        }

        return new AnalyticsDto(
            totalTasks, completedTasks, totalPoints, completedPoints,
            totalHours, linkedPrs, mergedPrs,
            statusBreakdown, priorityBreakdown, memberStats, velocity, burndown
        );
    }
}
