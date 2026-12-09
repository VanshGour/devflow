package com.devflow.dto;

import com.devflow.model.GitHubLink;
import com.devflow.model.GitHubLinkType;
import java.time.Instant;

public record GitHubLinkDto(
    Long id,
    Long taskId,
    String taskIssueKey,
    GitHubLinkType type,
    String repo,
    String refId,
    String title,
    String author,
    String state,
    String url,
    String branch,
    Integer additions,
    Integer deletions,
    Instant createdAt
) {
    public static GitHubLinkDto from(GitHubLink g) {
        return new GitHubLinkDto(
            g.getId(),
            g.getTask().getId(),
            g.getTask().getIssueKey(),
            g.getType(),
            g.getRepo(),
            g.getRefId(),
            g.getTitle(),
            g.getAuthor(),
            g.getState(),
            g.getUrl(),
            g.getBranch(),
            g.getAdditions(),
            g.getDeletions(),
            g.getCreatedAt()
        );
    }
}
