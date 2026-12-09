package com.devflow.repository;

import com.devflow.model.TaskItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TaskRepository extends JpaRepository<TaskItem, Long> {
    List<TaskItem> findByProjectIdOrderByPositionAscCreatedAtDesc(Long projectId);
    List<TaskItem> findBySprintIdOrderByPositionAscCreatedAtDesc(Long sprintId);
    Optional<TaskItem> findByIssueKeyIgnoreCase(String issueKey);
    long countByProjectId(Long projectId);
}
