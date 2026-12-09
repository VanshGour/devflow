package com.devflow;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("local")
class DevFlowApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginAs(String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"devflow123\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return node.get("token").asText();
    }

    @Test
    void rbacEnforcesAdminManagerDeveloperPermissions() throws Exception {
        String devToken = loginAs("anna@devflow.io");
        String managerToken = loginAs("daniel@devflow.io");
        String adminToken = loginAs("alex@devflow.io");

        // Developer cannot create a project or sprint or change roles
        mockMvc.perform(post("/api/projects")
                .header("Authorization", "Bearer " + devToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Forbidden\",\"keyPrefix\":\"FRB\"}"))
            .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/users/3/role")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"role\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());

        // Manager can create a sprint
        mockMvc.perform(post("/api/projects/1/sprints")
                .header("Authorization", "Bearer " + managerToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Sprint 16\",\"goal\":\"Verify RBAC\"}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.name").value("Sprint 16"));

        // Admin can access users and projects
        mockMvc.perform(get("/api/users")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(4))));
    }

    @Test
    void taskLifecycleAndGitHubWebhookAndAnalyticsWork() throws Exception {
        String devToken = loginAs("marcus@devflow.io");

        // Create task
        MvcResult created = mockMvc.perform(post("/api/projects/1/tasks")
                .header("Authorization", "Bearer " + devToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"Verify WebSocket Broker\",\"category\":\"Backend\",\"priority\":\"HIGH\",\"storyPoints\":5}"))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.issueKey").isNotEmpty())
            .andReturn();

        JsonNode taskJson = objectMapper.readTree(created.getResponse().getContentAsString());
        long taskId = taskJson.get("id").asLong();
        String issueKey = taskJson.get("issueKey").asText();

        // Move task to IN_PROGRESS
        mockMvc.perform(patch("/api/tasks/" + taskId + "/move")
                .header("Authorization", "Bearer " + devToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"IN_PROGRESS\",\"position\":0}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        // GitHub pull_request merged webhook auto-links and completes task
        String webhookPayload = """
            {
              "repository": { "full_name": "devflow-org/devflow-core" },
              "pull_request": {
                "number": 299,
                "title": "feat(%s): implement broker tests",
                "state": "closed",
                "merged": true,
                "html_url": "https://github.com/devflow-org/devflow-core/pull/299",
                "head": { "ref": "feat/broker" },
                "user": { "login": "mchen-sys" }
              }
            }
            """.formatted(issueKey);

        mockMvc.perform(post("/api/github/webhook")
                .header("X-GitHub-Event", "pull_request")
                .contentType(MediaType.APPLICATION_JSON)
                .content(webhookPayload))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.linked").value(1));

        // Task should now be COMPLETED and have the PR linked
        mockMvc.perform(get("/api/tasks/" + taskId)
                .header("Authorization", "Bearer " + devToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("COMPLETED"))
            .andExpect(jsonPath("$.githubLinks[0].refId").value("#299"));

        // Analytics & heatmap endpoints
        mockMvc.perform(get("/api/projects/1/analytics")
                .header("Authorization", "Bearer " + devToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalTasks").isNumber())
            .andExpect(jsonPath("$.memberProductivity").isArray());

        mockMvc.perform(get("/api/time-logs/heatmap")
                .header("Authorization", "Bearer " + devToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(35)));
    }
}
