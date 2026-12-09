package com.devflow.service;

import com.devflow.dto.ActivityDto;
import com.devflow.dto.NotificationDto;
import com.devflow.model.*;
import com.devflow.repository.ActivityLogRepository;
import com.devflow.repository.NotificationRepository;
import org.springframework.stereotype.Service;

import java.util.Collection;

@Service
public class ActivityService {
    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;
    private final RealtimeEventService realtimeEventService;

    public ActivityService(
        ActivityLogRepository activityLogRepository,
        NotificationRepository notificationRepository,
        RealtimeEventService realtimeEventService
    ) {
        this.activityLogRepository = activityLogRepository;
        this.notificationRepository = notificationRepository;
        this.realtimeEventService = realtimeEventService;
    }

    public ActivityDto record(
        Project project,
        User actor,
        String actorName,
        String action,
        String entityType,
        Long entityId,
        String entityTitle,
        String highlightText,
        String detailText
    ) {
        ActivityLog log = new ActivityLog();
        log.setProject(project);
        log.setActor(actor);
        log.setActorName(actor != null ? actor.getName() : actorName);
        log.setAction(action);
        log.setEntityType(entityType);
        log.setEntityId(entityId);
        log.setEntityTitle(entityTitle);
        log.setHighlightText(highlightText);
        log.setDetailText(detailText);

        ActivityLog saved = activityLogRepository.save(log);
        ActivityDto dto = ActivityDto.from(saved);
        realtimeEventService.publishActivity(dto);
        return dto;
    }

    public void notifyUsers(
        Collection<User> recipients,
        User actor,
        String title,
        String message,
        String targetType,
        Long targetId
    ) {
        for (User recipient : recipients) {
            if (actor != null && recipient.getId().equals(actor.getId())) {
                continue;
            }
            Notification n = new Notification();
            n.setRecipient(recipient);
            n.setActorName(actor != null ? actor.getName() : "System");
            n.setActorColor(actor != null ? actor.getAvatarColor() : "#3b82f6");
            n.setTitle(title);
            n.setMessage(message);
            n.setTargetType(targetType);
            n.setTargetId(targetId);
            Notification saved = notificationRepository.save(n);
            realtimeEventService.publishNotification(recipient.getId(), NotificationDto.from(saved));
        }
    }
}
