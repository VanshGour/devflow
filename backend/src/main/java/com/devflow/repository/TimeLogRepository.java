package com.devflow.repository;

import com.devflow.model.TimeLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface TimeLogRepository extends JpaRepository<TimeLog, Long> {
    List<TimeLog> findByUserIdAndWorkDateBetweenOrderByWorkDateAsc(Long userId, LocalDate start, LocalDate end);
    List<TimeLog> findByWorkDateBetween(LocalDate start, LocalDate end);
    List<TimeLog> findByProjectId(Long projectId);
}
