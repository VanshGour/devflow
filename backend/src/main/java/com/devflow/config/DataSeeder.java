package com.devflow.config;

import com.devflow.model.*;
import com.devflow.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final SprintRepository sprintRepository;
    private final TaskRepository taskRepository;
    private final TaskCommentRepository commentRepository;
    private final GitHubLinkRepository gitHubLinkRepository;
    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;
    private final TimeLogRepository timeLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
        UserRepository userRepository,
        ProjectRepository projectRepository,
        SprintRepository sprintRepository,
        TaskRepository taskRepository,
        TaskCommentRepository commentRepository,
        GitHubLinkRepository gitHubLinkRepository,
        ActivityLogRepository activityLogRepository,
        NotificationRepository notificationRepository,
        TimeLogRepository timeLogRepository,
        PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.sprintRepository = sprintRepository;
        this.taskRepository = taskRepository;
        this.commentRepository = commentRepository;
        this.gitHubLinkRepository = gitHubLinkRepository;
        this.activityLogRepository = activityLogRepository;
        this.notificationRepository = notificationRepository;
        this.timeLogRepository = timeLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        String hash = passwordEncoder.encode("devflow123");
        User alex = userRepository.save(new User("Alex Johnson", "alex@devflow.io", hash, Role.ADMIN, "VP of Engineering", "#3b82f6", "alexjohnson-dev"));
        User daniel = userRepository.save(new User("Daniel Kim", "daniel@devflow.io", hash, Role.MANAGER, "Engineering Manager", "#8b5cf6", "dkim-eng"));
        User anna = userRepository.save(new User("Anna Volkova", "anna@devflow.io", hash, Role.DEVELOPER, "Staff Frontend Engineer", "#ec4899", "annavolkova"));
        User marcus = userRepository.save(new User("Marcus Chen", "marcus@devflow.io", hash, Role.DEVELOPER, "Senior Backend Engineer", "#10b981", "mchen-sys"));

        Project core = new Project("DEV", "DevFlow Core", "Real-time engineering project management platform and sprint telemetry engine", "devflow-org/devflow-core", alex);
        core.setMembers(new HashSet<>(Set.of(alex, daniel, anna, marcus)));
        core = projectRepository.save(core);

        Project cloud = new Project("CLD", "Cloud Infrastructure", "PostgreSQL HA cluster, Redis Pub/Sub mesh, and Kubernetes CI/CD pipelines", "devflow-org/cloud-infra", daniel);
        cloud.setMembers(new HashSet<>(Set.of(alex, daniel, marcus)));
        cloud = projectRepository.save(cloud);

        LocalDate today = LocalDate.now();
        Sprint sp13 = sprintRepository.save(new Sprint("Sprint 13 · Foundation", "JWT auth, RBAC middleware, and schema migrations", SprintStatus.COMPLETED, today.minusDays(21), today.minusDays(7), core));
        Sprint sp14 = sprintRepository.save(new Sprint("Sprint 14 · Realtime Sync", "WebSocket board updates, GitHub PR automation, and analytics", SprintStatus.ACTIVE, today.minusDays(6), today.plusDays(8), core));
        Sprint sp15 = sprintRepository.save(new Sprint("Sprint 15 · AI Triage", "Automated sprint capacity planning and release notes", SprintStatus.PLANNED, today.plusDays(9), today.plusDays(23), core));

        Sprint cldSp1 = sprintRepository.save(new Sprint("Infra Sprint 8", "Zero-downtime PostgreSQL 16 upgrade & Redis failover", SprintStatus.ACTIVE, today.minusDays(4), today.plusDays(10), cloud));

        // Tasks for DevFlow Core
        TaskItem t1 = createTask("DEV-101", "Mobile App Dashboard Redesign",
            "Redesign the dashboard UI for the mobile app to improve usability, visual clarity, and sprint velocity glanceability.",
            TaskStatus.TODO, TaskPriority.HIGH, "Design", 5, today.plusDays(4), 1, 4, 1, 2, core, sp14, alex, Set.of());

        TaskItem t2 = createTask("DEV-102", "Implement Dark Mode Feature",
            "Develop a high-contrast obsidian theme token system across both web and mobile views of the product.",
            TaskStatus.TODO, TaskPriority.MEDIUM, "Development", 3, today.plusDays(6), 2, 3, 2, 1, core, sp14, daniel, Set.of(anna));

        TaskItem t3 = createTask("DEV-103", "API Rate Limiting & Redis Bucket",
            "Audit public webhook endpoints, identify throughput spikes, and implement sliding-window Redis rate limiting.",
            TaskStatus.TODO, TaskPriority.MEDIUM, "Security", 5, today.plusDays(8), 3, 5, 0, 2, core, sp15, marcus, Set.of(marcus));

        TaskItem t4 = createTask("DEV-104", "WebSocket Presence & Cursor Sync",
            "Broadcast live Kanban column moves and task lock indicators across connected team sessions via STOMP + Redis Pub/Sub.",
            TaskStatus.IN_PROGRESS, TaskPriority.URGENT, "Backend", 8, today, 1, 6, 4, 3, core, sp14, alex, Set.of(marcus, alex));

        TaskItem t5 = createTask("DEV-105", "Sprint Burndown Telemetry Widget",
            "Build real-time SVG burndown and velocity chart components backed by cached Spring Boot analytics endpoints.",
            TaskStatus.IN_PROGRESS, TaskPriority.HIGH, "Development", 5, today.plusDays(1), 2, 4, 2, 1, core, sp14, daniel, Set.of(anna));

        TaskItem t6 = createTask("DEV-106", "Database Migration To Cloud",
            "Plan and execute migration of current PostgreSQL cluster to multi-AZ cloud infrastructure with minimal downtime.",
            TaskStatus.IN_PROGRESS, TaskPriority.URGENT, "DevOps", 8, today.plusDays(2), 3, 5, 3, 4, core, sp14, alex, Set.of(alex, daniel, marcus, anna));

        TaskItem t7 = createTask("DEV-107", "Project Healthcare App Portal",
            "Design an engineering portal module to help teams track service SLOs, release gates, and incident timelines efficiently.",
            TaskStatus.REVIEW, TaskPriority.HIGH, "Design", 5, today.plusDays(3), 1, 4, 3, 5, core, sp14, anna, Set.of(anna));
        t7.setPreviewImages("screen-1,screen-2,screen-3");
        taskRepository.save(t7);

        TaskItem t8 = createTask("DEV-108", "Set Up Automated Testing Suite",
            "Implement automated unit and integration tests for RBAC controllers, JWT filters, and GitHub webhook handlers (>80% coverage).",
            TaskStatus.REVIEW, TaskPriority.HIGH, "Development", 5, today.plusDays(2), 2, 5, 4, 2, core, sp14, marcus, Set.of(marcus));

        TaskItem t9 = createTask("DEV-109", "GitHub Webhook Signature Verifier",
            "Validate X-Hub-Signature-256 HMAC digests on incoming push and pull_request events and auto-link issue keys.",
            TaskStatus.REVIEW, TaskPriority.MEDIUM, "Backend", 3, today.plusDays(5), 3, 3, 3, 1, core, sp14, alex, Set.of(alex, marcus));

        TaskItem t10 = createTask("DEV-110", "Optimize Bundle & Lazy Routes",
            "Audit frontend chunk sizes, implement route-level code splitting, and reduce initial dashboard TTI below 900ms.",
            TaskStatus.COMPLETED, TaskPriority.MEDIUM, "Improvement", 3, today.minusDays(2), 1, 3, 3, 2, core, sp13, anna, Set.of(anna));

        TaskItem t11 = createTask("DEV-111", "Role-Based Access Control Matrix",
            "Enforce Admin, Manager, and Developer method security across project deletion, sprint lifecycle, and role management.",
            TaskStatus.COMPLETED, TaskPriority.URGENT, "Security", 8, today.minusDays(4), 2, 4, 4, 3, core, sp13, alex, Set.of(alex, daniel));

        TaskItem t12 = createTask("DEV-112", "Internal Docs & Architecture Diagram",
            "Review and update developer onboarding docs with step-by-step Docker Compose setup and WebSocket flow diagrams.",
            TaskStatus.COMPLETED, TaskPriority.LOW, "Improvement", 2, today.minusDays(1), 3, 2, 2, 1, core, sp14, daniel, Set.of(daniel));

        // Tasks for Cloud Infrastructure
        createTask("CLD-101", "Configure Redis Sentinel Failover",
            "Set up 3-node Redis Sentinel topology for zero-drop Pub/Sub event routing across backend replicas.",
            TaskStatus.IN_PROGRESS, TaskPriority.URGENT, "DevOps", 8, today.plusDays(2), 1, 4, 2, 1, cloud, cldSp1, marcus, Set.of(marcus));
        createTask("CLD-102", "Terraform VPC & Private Subnets",
            "Provision isolated database subnets and mTLS ingress rules for production PostgreSQL 16.",
            TaskStatus.TODO, TaskPriority.HIGH, "Security", 5, today.plusDays(5), 2, 3, 0, 1, cloud, cldSp1, alex, Set.of(alex, daniel));

        // Comments
        commentRepository.save(new TaskComment(t4, marcus, "STOMP broker and Redis Pub/Sub bridge are wired up; verifying reconnect backoff on client."));
        commentRepository.save(new TaskComment(t4, alex, "Great work — let's make sure moved cards broadcast their new position index too."));
        commentRepository.save(new TaskComment(t8, daniel, "Integration suite looks solid. Check the Developer 403 RBAC test case before merging."));

        // GitHub Links
        GitHubLink pr1 = new GitHubLink();
        pr1.setTask(t4);
        pr1.setType(GitHubLinkType.PULL_REQUEST);
        pr1.setRepo("devflow-org/devflow-core");
        pr1.setRefId("#142");
        pr1.setTitle("feat(DEV-104): Redis Pub/Sub WebSocket broadcast bridge");
        pr1.setAuthor("mchen-sys");
        pr1.setState("OPEN");
        pr1.setUrl("https://github.com/devflow-org/devflow-core/pull/142");
        pr1.setBranch("feat/dev-104-ws-sync");
        pr1.setAdditions(318);
        pr1.setDeletions(42);
        gitHubLinkRepository.save(pr1);

        GitHubLink c1 = new GitHubLink();
        c1.setTask(t4);
        c1.setType(GitHubLinkType.COMMIT);
        c1.setRepo("devflow-org/devflow-core");
        c1.setRefId("9c4e21a");
        c1.setTitle("fix(DEV-104): handle STOMP session disconnect cleanly");
        c1.setAuthor("mchen-sys");
        c1.setState("COMMITTED");
        c1.setUrl("https://github.com/devflow-org/devflow-core/commit/9c4e21a");
        c1.setBranch("feat/dev-104-ws-sync");
        c1.setAdditions(64);
        c1.setDeletions(19);
        gitHubLinkRepository.save(c1);

        GitHubLink pr2 = new GitHubLink();
        pr2.setTask(t11);
        pr2.setType(GitHubLinkType.PULL_REQUEST);
        pr2.setRepo("devflow-org/devflow-core");
        pr2.setRefId("#136");
        pr2.setTitle("feat(DEV-111): JWT RBAC guards for Admin/Manager/Developer");
        pr2.setAuthor("alexjohnson-dev");
        pr2.setState("MERGED");
        pr2.setUrl("https://github.com/devflow-org/devflow-core/pull/136");
        pr2.setBranch("feat/dev-111-rbac");
        pr2.setAdditions(490);
        pr2.setDeletions(85);
        gitHubLinkRepository.save(pr2);

        GitHubLink pr3 = new GitHubLink();
        pr3.setTask(t8);
        pr3.setType(GitHubLinkType.PULL_REQUEST);
        pr3.setRepo("devflow-org/devflow-core");
        pr3.setRefId("#145");
        pr3.setTitle("test(DEV-108): MockMvc RBAC & webhook signature tests");
        pr3.setAuthor("mchen-sys");
        pr3.setState("OPEN");
        pr3.setUrl("https://github.com/devflow-org/devflow-core/pull/145");
        pr3.setBranch("test/dev-108-suite");
        pr3.setAdditions(275);
        pr3.setDeletions(12);
        gitHubLinkRepository.save(pr3);

        // Activity Logs matching the Inbox aesthetic
        saveActivity(core, alex, "Alex Johnson", "TASK_MOVED", t4.getId(), "Mobile app UI", "Mobile app UI", "changed status of Mobile app UI to In Progress");
        saveActivity(core, daniel, "Daniel Kim", "TASK_UPDATED", t5.getId(), "User onboarding flow", "User onboarding flow", "updated description of User onboarding flow");
        saveActivity(core, null, "System", "DEADLINE_SOON", t6.getId(), "Backend migration", "Backend migration", "deadline for Backend migration is tomorrow");
        saveActivity(core, anna, "Anna Volkova", "COMMENT_ADDED", t7.getId(), "Marketing strategy", "Marketing strategy", "mentioned you in a comment on Release readiness");
        saveActivity(core, marcus, "Marcus Chen", "GITHUB_LINKED", t4.getId(), "PR #142", "#142", "linked PR #142 to DEV-104 WebSocket Presence");

        // Notifications
        Notification n1 = new Notification();
        n1.setRecipient(alex);
        n1.setActorName("Marcus Chen");
        n1.setActorColor("#10b981");
        n1.setTitle("PR #145 ready for review");
        n1.setMessage("Marcus Chen requested review on DEV-108 Set Up Automated Testing Suite");
        n1.setTargetType("TASK");
        n1.setTargetId(t8.getId());
        notificationRepository.save(n1);

        Notification n2 = new Notification();
        n2.setRecipient(alex);
        n2.setActorName("Daniel Kim");
        n2.setActorColor("#8b5cf6");
        n2.setTitle("Sprint 14 velocity update");
        n2.setMessage("Sprint 14 reached 62% completion with 8 days remaining");
        n2.setTargetType("SPRINT");
        n2.setTargetId(sp14.getId());
        notificationRepository.save(n2);

        // Working Time Heatmap (35 days for all users so heatmap looks rich)
        int[] pattern = {
            0, 260, 515, 290, 520, 490, 0,
            135, 310, 505, 515, 280, 140, 0,
            0, 495, 515, 515, 300, 150, 0,
            145, 510, 515, 290, 515, 160, 0,
            0, 280, 515, 315, 520, 495, 218
        };
        List<User> allUsers = List.of(alex, daniel, anna, marcus);
        for (User u : allUsers) {
            for (int i = 0; i < 35; i++) {
                int mins = pattern[i];
                if (mins > 0) {
                    TimeLog tl = new TimeLog();
                    tl.setUser(u);
                    tl.setProject(core);
                    tl.setTask(i % 2 == 0 ? t4 : t5);
                    tl.setWorkDate(today.minusDays(34 - i));
                    tl.setMinutesLogged(mins);
                    tl.setNote("Engineering sprint focus");
                    timeLogRepository.save(tl);
                }
            }
        }
    }

    private TaskItem createTask(
        String key, String title, String desc, TaskStatus status, TaskPriority priority,
        String category, int points, LocalDate due, int pos, int subTotal, int subDone, int attach,
        Project project, Sprint sprint, User reporter, Set<User> assignees
    ) {
        TaskItem t = new TaskItem();
        t.setIssueKey(key);
        t.setTitle(title);
        t.setDescription(desc);
        t.setStatus(status);
        t.setPriority(priority);
        t.setCategory(category);
        t.setStoryPoints(points);
        t.setDueDate(due);
        t.setPosition(pos);
        t.setSubtasksTotal(subTotal);
        t.setSubtasksCompleted(subDone);
        t.setAttachmentsCount(attach);
        t.setProject(project);
        t.setSprint(sprint);
        t.setReporter(reporter);
        t.setAssignees(new HashSet<>(assignees));
        return taskRepository.save(t);
    }

    private void saveActivity(Project project, User actor, String actorName, String action, Long entityId, String title, String highlight, String detail) {
        ActivityLog log = new ActivityLog();
        log.setProject(project);
        log.setActor(actor);
        log.setActorName(actorName);
        log.setAction(action);
        log.setEntityType("TASK");
        log.setEntityId(entityId);
        log.setEntityTitle(title);
        log.setHighlightText(highlight);
        log.setDetailText(detail);
        activityLogRepository.save(log);
    }
}
