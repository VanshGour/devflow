package com.devflow.controller;

import com.devflow.dto.GitHubLinkDto;
import com.devflow.dto.TaskDto;
import com.devflow.model.*;
import com.devflow.repository.GitHubLinkRepository;
import com.devflow.repository.TaskRepository;
import com.devflow.service.ActivityService;
import com.devflow.service.CurrentUserService;
import com.devflow.service.RealtimeEventService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/github")
public class GitHubController {
    private static final Pattern ISSUE_KEY_PATTERN = Pattern.compile("\\b([A-Z]{2,10}-\\d+)\\b");

    private final GitHubLinkRepository gitHubLinkRepository;
    private final TaskRepository taskRepository;
    private final CurrentUserService currentUserService;
    private final ActivityService activityService;
    private final RealtimeEventService realtimeEventService;
    private final ObjectMapper objectMapper;
    private final String webhookSecret;

    public GitHubController(
        GitHubLinkRepository gitHubLinkRepository,
        TaskRepository taskRepository,
        CurrentUserService currentUserService,
        ActivityService activityService,
        RealtimeEventService realtimeEventService,
        ObjectMapper objectMapper,
        @Value("${app.github.webhook-secret:}") String webhookSecret
    ) {
        this.gitHubLinkRepository = gitHubLinkRepository;
        this.taskRepository = taskRepository;
        this.currentUserService = currentUserService;
        this.activityService = activityService;
        this.realtimeEventService = realtimeEventService;
        this.objectMapper = objectMapper;
        this.webhookSecret = webhookSecret;
    }

    @GetMapping("/links")
    @Transactional(readOnly = true)
    public List<GitHubLinkDto> listRecent() {
        return gitHubLinkRepository.findTop50ByOrderByCreatedAtDesc()
            .stream().map(GitHubLinkDto::from).toList();
    }

    @PostMapping("/links")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public GitHubLinkDto linkToTask(@RequestBody Map<String, Object> body) {
        User actor = currentUserService.requireCurrentUser();
        Long taskId = body.get("taskId") instanceof Number n ? n.longValue() : null;
        if (taskId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "taskId is required");
        }
        TaskItem task = taskRepository.findById(taskId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));

        String typeRaw = Objects.toString(body.get("type"), "PULL_REQUEST").toUpperCase();
        GitHubLinkType type = "COMMIT".equals(typeRaw) ? GitHubLinkType.COMMIT : GitHubLinkType.PULL_REQUEST;
        String repo = Objects.toString(body.get("repo"),
            task.getProject().getGithubRepo() != null ? task.getProject().getGithubRepo() : "devflow-org/devflow-core");
        String refId = Objects.toString(body.get("refId"),
            type == GitHubLinkType.PULL_REQUEST ? "#101" : "a1b2c3d");
        String title = Objects.toString(body.get("title"),
            type == GitHubLinkType.PULL_REQUEST ? "feat(" + task.getIssueKey() + "): " + task.getTitle() : "commit for " + task.getIssueKey());
        String branch = Objects.toString(body.get("branch"), "feat/" + task.getIssueKey().toLowerCase());
        String state = Objects.toString(body.get("state"), type == GitHubLinkType.PULL_REQUEST ? "OPEN" : "COMMITTED");
        String url = Objects.toString(body.get("url"),
            "https://github.com/" + repo + (type == GitHubLinkType.PULL_REQUEST
                ? "/pull/" + refId.replace("#", "")
                : "/commit/" + refId));

        GitHubLink link = new GitHubLink();
        link.setTask(task);
        link.setType(type);
        link.setRepo(repo);
        link.setRefId(refId);
        link.setTitle(title);
        link.setAuthor(actor.getGithubUsername() != null ? actor.getGithubUsername() : actor.getName());
        link.setState(state);
        link.setUrl(url);
        link.setBranch(branch);
        link.setAdditions(body.get("additions") instanceof Number a ? a.intValue() : 142);
        link.setDeletions(body.get("deletions") instanceof Number d ? d.intValue() : 28);

        GitHubLink saved = gitHubLinkRepository.save(link);
        task.getGithubLinks().add(saved);

        activityService.record(
            task.getProject(), actor, actor.getName(), "GITHUB_LINKED",
            "TASK", task.getId(), task.getTitle(),
            refId, "linked GitHub " + (type == GitHubLinkType.PULL_REQUEST ? "PR " : "commit ") + refId + " to " + task.getIssueKey()
        );
        realtimeEventService.publishTaskEvent("TASK_UPDATED", task.getProject().getId(), TaskDto.from(task));
        return GitHubLinkDto.from(saved);
    }

    @PostMapping("/links/{id}/merge")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public GitHubLinkDto mergePr(@PathVariable Long id) {
        User actor = currentUserService.requireCurrentUser();
        GitHubLink link = gitHubLinkRepository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "GitHub link not found"));
        link.setState("MERGED");
        GitHubLink saved = gitHubLinkRepository.save(link);
        TaskItem task = saved.getTask();
        if (task.getStatus() == TaskStatus.IN_PROGRESS || task.getStatus() == TaskStatus.TODO) {
            task.setStatus(TaskStatus.REVIEW);
            taskRepository.save(task);
        }
        activityService.record(
            task.getProject(), actor, actor.getName(), "GITHUB_PR_MERGED",
            "TASK", task.getId(), task.getTitle(),
            saved.getRefId(), "merged PR " + saved.getRefId() + " on " + task.getIssueKey()
        );
        realtimeEventService.publishTaskEvent("TASK_UPDATED", task.getProject().getId(), TaskDto.from(task));
        return GitHubLinkDto.from(saved);
    }

    @PostMapping("/webhook")
    @Transactional
    @CacheEvict(value = "analytics", allEntries = true)
    public Map<String, Object> handleWebhook(
        @RequestHeader(value = "X-GitHub-Event", defaultValue = "push") String event,
        @RequestHeader(value = "X-Hub-Signature-256", required = false) String signature,
        @RequestBody String rawPayload
    ) {
        if (webhookSecret != null && !webhookSecret.isBlank()) {
            if (!verifySignature(rawPayload, signature, webhookSecret)) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid GitHub webhook signature");
            }
        }
        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> payload = objectMapper.readValue(rawPayload, Map.class);
            int linkedCount = 0;

            String repoName = extractRepoName(payload);
            if ("pull_request".equalsIgnoreCase(event) && payload.get("pull_request") instanceof Map<?, ?> pr) {
                String title = Objects.toString(pr.get("title"), "");
                String number = "#" + Objects.toString(pr.get("number"), "1");
                String state = Boolean.TRUE.equals(pr.get("merged"))
                    ? "MERGED"
                    : Objects.toString(pr.get("state"), "OPEN").toUpperCase();
                String htmlUrl = Objects.toString(pr.get("html_url"), "https://github.com/" + repoName + "/pull/" + number.replace("#", ""));
                String branch = pr.get("head") instanceof Map<?, ?> head ? Objects.toString(head.get("ref"), "main") : "main";
                String author = pr.get("user") instanceof Map<?, ?> u ? Objects.toString(u.get("login"), "github-bot") : "github-bot";

                Optional<TaskItem> matched = findTaskByText(title + " " + branch);
                if (matched.isPresent()) {
                    TaskItem task = matched.get();
                    GitHubLink link = new GitHubLink();
                    link.setTask(task);
                    link.setType(GitHubLinkType.PULL_REQUEST);
                    link.setRepo(repoName);
                    link.setRefId(number);
                    link.setTitle(title);
                    link.setAuthor(author);
                    link.setState(state);
                    link.setUrl(htmlUrl);
                    link.setBranch(branch);
                    gitHubLinkRepository.save(link);
                    if ("MERGED".equals(state)) {
                        task.setStatus(TaskStatus.COMPLETED);
                        taskRepository.save(task);
                    }
                    activityService.record(
                        task.getProject(), null, "GitHub", "GITHUB_WEBHOOK",
                        "TASK", task.getId(), task.getTitle(),
                        number, "PR " + number + " (" + state + ") linked to " + task.getIssueKey()
                    );
                    realtimeEventService.publishTaskEvent("TASK_UPDATED", task.getProject().getId(), TaskDto.from(task));
                    linkedCount++;
                }
            } else if (payload.get("commits") instanceof List<?> commits) {
                for (Object item : commits) {
                    if (item instanceof Map<?, ?> c) {
                        String msg = Objects.toString(c.get("message"), "");
                        String sha = Objects.toString(c.get("id"), "0000000");
                        if (sha.length() > 7) sha = sha.substring(0, 7);
                        String url = Objects.toString(c.get("url"), "https://github.com/" + repoName + "/commit/" + sha);
                        String author = c.get("author") instanceof Map<?, ?> a ? Objects.toString(a.get("username"), "dev") : "dev";
                        Optional<TaskItem> matched = findTaskByText(msg);
                        if (matched.isPresent()) {
                            TaskItem task = matched.get();
                            GitHubLink link = new GitHubLink();
                            link.setTask(task);
                            link.setType(GitHubLinkType.COMMIT);
                            link.setRepo(repoName);
                            link.setRefId(sha);
                            link.setTitle(msg.split("\n")[0]);
                            link.setAuthor(author);
                            link.setState("COMMITTED");
                            link.setUrl(url);
                            link.setBranch(Objects.toString(payload.get("ref"), "main").replace("refs/heads/", ""));
                            gitHubLinkRepository.save(link);
                            activityService.record(
                                task.getProject(), null, "GitHub", "GITHUB_COMMIT",
                                "TASK", task.getId(), task.getTitle(),
                                sha, "pushed commit " + sha + " referencing " + task.getIssueKey()
                            );
                            realtimeEventService.publishTaskEvent("TASK_UPDATED", task.getProject().getId(), TaskDto.from(task));
                            linkedCount++;
                        }
                    }
                }
            }
            return Map.of("status", "processed", "event", event, "linked", linkedCount);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Malformed GitHub payload: " + e.getMessage());
        }
    }

    private Optional<TaskItem> findTaskByText(String text) {
        if (text == null) return Optional.empty();
        Matcher m = ISSUE_KEY_PATTERN.matcher(text.toUpperCase());
        if (m.find()) {
            return taskRepository.findByIssueKeyIgnoreCase(m.group(1));
        }
        return Optional.empty();
    }

    private String extractRepoName(Map<String, Object> payload) {
        if (payload.get("repository") instanceof Map<?, ?> repo) {
            return Objects.toString(repo.get("full_name"), "devflow-org/devflow-core");
        }
        return "devflow-org/devflow-core";
    }

    private boolean verifySignature(String payload, String signatureHeader, String secret) {
        if (signatureHeader == null || !signatureHeader.startsWith("sha256=")) return false;
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] digest = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String expected = "sha256=" + HexFormat.of().formatHex(digest);
            return MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), signatureHeader.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            return false;
        }
    }
}
