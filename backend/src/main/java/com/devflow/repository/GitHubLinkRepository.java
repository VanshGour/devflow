package com.devflow.repository;

import com.devflow.model.GitHubLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface GitHubLinkRepository extends JpaRepository<GitHubLink, Long> {
    List<GitHubLink> findByTaskIdOrderByCreatedAtDesc(Long taskId);
    List<GitHubLink> findTop50ByOrderByCreatedAtDesc();
}
