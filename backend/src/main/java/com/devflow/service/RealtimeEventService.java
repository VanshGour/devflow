package com.devflow.service;

import com.devflow.config.RedisConfig;
import com.devflow.dto.ActivityDto;
import com.devflow.dto.NotificationDto;
import com.devflow.dto.TaskDto;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class RealtimeEventService {
    private static final Logger log = LoggerFactory.getLogger(RealtimeEventService.class);

    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;
    private final boolean redisEnabled;
    private final StringRedisTemplate redisTemplate;

    public RealtimeEventService(
        SimpMessagingTemplate messagingTemplate,
        ObjectMapper objectMapper,
        @Value("${app.redis.enabled:false}") boolean redisEnabled,
        @Autowired(required = false) StringRedisTemplate redisTemplate
    ) {
        this.messagingTemplate = messagingTemplate;
        this.objectMapper = objectMapper;
        this.redisEnabled = redisEnabled;
        this.redisTemplate = redisTemplate;
    }

    public void publishTaskEvent(String eventType, Long projectId, TaskDto task) {
        broadcast("/topic/projects/" + projectId, Map.of(
            "type", eventType,
            "projectId", projectId,
            "task", task
        ));
    }

    public void publishTaskDeleted(Long projectId, Long taskId) {
        broadcast("/topic/projects/" + projectId, Map.of(
            "type", "TASK_DELETED",
            "projectId", projectId,
            "taskId", taskId
        ));
    }

    public void publishSprintEvent(Long projectId, Object sprint) {
        broadcast("/topic/projects/" + projectId, Map.of(
            "type", "SPRINT_UPDATED",
            "projectId", projectId,
            "sprint", sprint
        ));
    }

    public void publishActivity(ActivityDto activity) {
        broadcast("/topic/activity", activity);
    }

    public void publishNotification(Long userId, NotificationDto notification) {
        broadcast("/topic/notifications/" + userId, notification);
    }

    private void broadcast(String destination, Object payload) {
        if (redisEnabled && redisTemplate != null) {
            try {
                String json = objectMapper.writeValueAsString(new RedisEnvelope(destination, payload));
                redisTemplate.convertAndSend(RedisConfig.EVENTS_TOPIC, json);
                return;
            } catch (Exception e) {
                log.warn("Redis publish failed, falling back to direct STOMP dispatch: {}", e.getMessage());
            }
        }
        messagingTemplate.convertAndSend(destination, payload);
    }

    public void onRedisMessage(String rawMessage) {
        try {
            RedisEnvelope envelope = objectMapper.readValue(rawMessage, RedisEnvelope.class);
            messagingTemplate.convertAndSend(envelope.destination(), envelope.payload());
        } catch (Exception e) {
            log.warn("Failed to process Redis pub/sub message: {}", e.getMessage());
        }
    }

    public record RedisEnvelope(String destination, Object payload) {}
}
