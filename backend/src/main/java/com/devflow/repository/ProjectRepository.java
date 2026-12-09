package com.devflow.repository;

import com.devflow.model.Project;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ProjectRepository extends JpaRepository<Project, Long> {
    Optional<Project> findByKeyPrefix(String keyPrefix);
    Optional<Project> findByGithubRepo(String githubRepo);
}
