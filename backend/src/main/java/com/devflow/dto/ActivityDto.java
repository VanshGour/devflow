package com.devflow.dto;

import com.devflow.model.ActivityLog;
import java.time.Instant;

public record ActivityDto(
    Long id,
    Long projectId,
    String actorName,
    String actorColor,
    String action,
    String entityType,
    Long entityId,
    String entityTitle,
    String highlightText,
    String detailText,
    Instant createdAt
) {
    public static ActivityDto from(ActivityLog a) {
        return new ActivityDto(
            a.getId(),
            a.getProject() != null ? a.getProject().getId() : null,
            a.getActorName(),
            a.getActor() != null ? a.getActor().getAvatarColor() : "#3b82f6",
            a.getAction(),
            a.getEntityType(),
            a.getEntityId(),
            a.getEntityTitle(),
            a.getHighlightText(),
            a.getDetailText(),
            a.getCreatedAt()
        );
    }
}
