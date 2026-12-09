package com.devflow.controller;

import com.devflow.dto.ActivityDto;
import com.devflow.dto.AnalyticsDto;
import com.devflow.dto.NotificationDto;
import com.devflow.model.*;
import com.devflow.repository.*;
import com.devflow.service.AnalyticsService;
import com.devflow.service.CurrentUserService;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api")
public class ActivityAndTimeController {
    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;
    private final TimeLogRepository timeLogRepository;
    private final TaskRepository taskRepository;
    private final ProjectRepository projectRepository;
    private final CurrentUserService currentUserService;
    private final AnalyticsService analyticsService;

    public ActivityAndTimeController(
        ActivityLogRepository activityLogRepository,
        NotificationRepository notificationRepository,
        TimeLogRepository timeLogRepository,
        TaskRepository taskRepository,
        ProjectRepository projectRepository,
        CurrentUserService currentUserService,
        AnalyticsService analyticsService
    ) {
        this.activityLogRepository = activityLogRepository;
        this.notificationRepository = notificationRepository;
        this.timeLogRepository = timeLogRepository;
        this.taskRepository = taskRepository;
        this.projectRepository = projectRepository;
        this.currentUserService = currentUserService;
        this.analyticsService = analyticsService;
    }

    @GetMapping("/activity")
    @Transactional(readOnly = true)
    public List<ActivityDto> listActivity(@RequestParam(required = false) Long projectId) {
        List<ActivityLog> logs = projectId != null
            ? activityLogRepository.findTop50ByProjectIdOrderByCreatedAtDesc(projectId)
            : activityLogRepository.findTop50ByOrderByCreatedAtDesc();
        return logs.stream().map(ActivityDto::from).toList();
    }

    @GetMapping("/notifications")
    @Transactional(readOnly = true)
    public Map<String, Object> listNotifications() {
        User current = currentUserService.requireCurrentUser();
        List<NotificationDto> items = notificationRepository
            .findTop30ByRecipientIdOrderByCreatedAtDesc(current.getId())
            .stream().map(NotificationDto::from).toList();
        long unreadCount = notificationRepository.countByRecipientIdAndReadFalse(current.getId());
        return Map.of("items", items, "unreadCount", unreadCount);
    }

    @PostMapping("/notifications/{id}/read")
    @Transactional
    public NotificationDto markRead(@PathVariable Long id) {
        User current = currentUserService.requireCurrentUser();
        Notification n = notificationRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!n.getRecipient().getId().equals(current.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your notification");
        }
        n.setRead(true);
        return NotificationDto.from(notificationRepository.save(n));
    }

    @PostMapping("/notifications/read-all")
    @Transactional
    public Map<String, Object> markAllRead() {
        User current = currentUserService.requireCurrentUser();
        List<Notification> list = notificationRepository.findTop30ByRecipientIdOrderByCreatedAtDesc(current.getId());
        for (Notification n : list) {
            n.setRead(true);
        }
        notificationRepository.saveAll(list);
        return Map.of("unreadCount", 0);
    }

    @GetMapping("/time-logs/heatmap")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> getWorkingTimeHeatmap() {
        User current = currentUserService.requireCurrentUser();
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(34);
        List<TimeLog> logs = timeLogRepository.findByUserIdAndWorkDateBetweenOrderByWorkDateAsc(current.getId(), start, end);

        Map<LocalDate, Integer> byDate = new HashMap<>();
        for (TimeLog tl : logs) {
            byDate.merge(tl.getWorkDate(), tl.getMinutesLogged(), Integer::sum);
        }

        List<Map<String, Object>> cells = new ArrayList<>();
        for (int i = 0; i < 35; i++) {
            LocalDate date = start.plusDays(i);
            int mins = byDate.getOrDefault(date, 0);
            cells.add(Map.of(
                "date", date.toString(),
                "dayOfWeek", date.getDayOfWeek().getValue() % 7,
                "minutes", mins
            ));
        }
        return cells;
    }

    @PostMapping("/time-logs")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public Map<String, Object> logTime(@RequestBody Map<String, Object> body) {
        User current = currentUserService.requireCurrentUser();
        int minutes = body.get("minutes") instanceof Number n ? Math.max(1, n.intValue()) : 15;
        TimeLog log = new TimeLog();
        log.setUser(current);
        log.setWorkDate(LocalDate.now());
        log.setMinutesLogged(minutes);
        log.setNote(Objects.toString(body.get("note"), "Tracked focus session"));

        if (body.get("taskId") instanceof Number taskId) {
            taskRepository.findById(taskId.longValue()).ifPresent(t -> {
                log.setTask(t);
                log.setProject(t.getProject());
            });
        } else if (body.get("projectId") instanceof Number projId) {
            projectRepository.findById(projId.longValue()).ifPresent(log::setProject);
        }
        TimeLog saved = timeLogRepository.save(log);
        return Map.of(
            "id", saved.getId(),
            "minutesLogged", saved.getMinutesLogged(),
            "workDate", saved.getWorkDate().toString()
        );
    }

    @GetMapping("/projects/{projectId}/analytics")
    @Transactional(readOnly = true)
    public AnalyticsDto getAnalytics(@PathVariable Long projectId) {
        return analyticsService.getProjectAnalytics(projectId);
    }
}
