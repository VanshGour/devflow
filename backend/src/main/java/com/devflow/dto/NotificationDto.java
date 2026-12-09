package com.devflow.dto;

import com.devflow.model.Notification;
import java.time.Instant;

public record NotificationDto(
    Long id,
    String actorName,
    String actorColor,
    String title,
    String message,
    String targetType,
    Long targetId,
    boolean read,
    Instant createdAt
) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(
            n.getId(),
            n.getActorName(),
            n.getActorColor(),
            n.getTitle(),
            n.getMessage(),
            n.getTargetType(),
            n.getTargetId(),
            n.isRead(),
            n.getCreatedAt()
        );
    }
}
