package com.devflow.dto;

import com.devflow.model.TaskComment;
import java.time.Instant;

public record TaskCommentDto(
    Long id,
    Long taskId,
    UserDto author,
    String content,
    Instant createdAt
) {
    public static TaskCommentDto from(TaskComment c) {
        return new TaskCommentDto(
            c.getId(),
            c.getTask().getId(),
            UserDto.from(c.getAuthor()),
            c.getContent(),
            c.getCreatedAt()
        );
    }
}
