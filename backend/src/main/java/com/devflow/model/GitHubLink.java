package com.devflow.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "github_links")
public class GitHubLink {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id", nullable = false)
    private TaskItem task;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private GitHubLinkType type;

    @Column(nullable = false)
    private String repo;

    @Column(nullable = false)
    private String refId;

    @Column(nullable = false)
    private String title;

    private String author;
    private String state;
    private String url;
    private String branch;
    private Integer additions = 0;
    private Integer deletions = 0;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public GitHubLink() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public TaskItem getTask() { return task; }
    public void setTask(TaskItem task) { this.task = task; }
    public GitHubLinkType getType() { return type; }
    public void setType(GitHubLinkType type) { this.type = type; }
    public String getRepo() { return repo; }
    public void setRepo(String repo) { this.repo = repo; }
    public String getRefId() { return refId; }
    public void setRefId(String refId) { this.refId = refId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getUrl() { return url; }
    public void setUrl(String url) { this.url = url; }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public Integer getAdditions() { return additions; }
    public void setAdditions(Integer additions) { this.additions = additions; }
    public Integer getDeletions() { return deletions; }
    public void setDeletions(Integer deletions) { this.deletions = deletions; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
