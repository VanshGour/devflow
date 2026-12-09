package com.devflow.repository;

import com.devflow.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByGithubUsername(String githubUsername);
    boolean existsByEmail(String email);
}
