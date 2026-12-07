package com.tvu.research;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.DataInitializer;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.UserEntity;
import com.tvu.research.entity.enums.Qd402Stage;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SecurityAuditRegressionTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ResearchProjectRepository projectRepository;

    @Autowired
    private JournalManuscriptRepository manuscriptRepository;

    private String loginAs(String username, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    @Test
    @DisplayName("Should block horizontal IDOR via public registration with short substring name, victim fullName, or victim lecturerCode")
    void testPublicRegistrationIdorBlocked() throws Exception {
        // 1. Substring attack: fullName="an" previously matched Vietnamese names in JournalServiceImpl
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "evil_sub",
                                  "password": "StrongPassword!2026",
                                  "fullName": "an",
                                  "unit": "Khoa X"
                                }
                                """))
                .andExpect(status().isCreated());

        String evilSubToken = loginAs("evil_sub", "StrongPassword!2026");

        MvcResult msList = mockMvc.perform(get("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + evilSubToken))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals(0, objectMapper.readTree(msList.getResponse().getContentAsString()).path("data").size());

        Long existingMsId = manuscriptRepository.findAllByDeletedFalseOrderByIdDesc().get(0).getId();
        mockMvc.perform(put("/api/v1/manuscripts/" + existingMsId)
                        .header("Authorization", "Bearer " + evilSubToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titleVi\":\"Hijacked\"}"))
                .andExpect(status().isForbidden());

        // 2. Victim fullName clone attack
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "evil_clone",
                                  "password": "StrongPassword!2026",
                                  "fullName": "ThS. Nguyễn Thanh Nghị",
                                  "unit": "Khoa Luật"
                                }
                                """))
                .andExpect(status().isCreated());

        String evilCloneToken = loginAs("evil_clone", "StrongPassword!2026");
        MvcResult prjList = mockMvc.perform(get("/api/v1/research-projects")
                        .header("Authorization", "Bearer " + evilCloneToken))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals(0, objectMapper.readTree(prjList.getResponse().getContentAsString()).path("data").size());

        // 3. Duplicate lecturerCode must be rejected
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "evil_code",
                                  "password": "StrongPassword!2026",
                                  "fullName": "Attacker",
                                  "unit": "Khoa X",
                                  "lecturerCode": "GV-LUAT-005"
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Should redact assignedReviewers for PI and non-journal roles (double-blind privacy) while showing them to Journal staff")
    void testDoubleBlindReviewerPrivacyForPi() throws Exception {
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jmToken = loginAs("mai.dtt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);

        MvcResult created = mockMvc.perform(post("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titleVi": "Bản thảo kiểm tra ẩn danh phản biện kín",
                                  "authors": "ThS. Nguyễn Thanh Nghị",
                                  "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
                                  "field": "Luật"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long msId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/manuscripts/" + msId + "/assign-reviewer")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewerId\":1,\"acknowledgeCoiWarning\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.assignedReviewers.length()").value(1));

        MvcResult piView = mockMvc.perform(get("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode data = objectMapper.readTree(piView.getResponse().getContentAsString()).path("data");
        boolean found = false;
        for (JsonNode item : data) {
            if (item.path("id").asLong() == msId) {
                found = true;
                assertEquals(0, item.path("assignedReviewers").size(), "PI must not see blind reviewer identities");
            }
        }
        assertTrue(found);

        MvcResult execView = mockMvc.perform(get("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        for (JsonNode item : objectMapper.readTree(execView.getResponse().getContentAsString()).path("data")) {
            if (item.path("id").asLong() == msId) {
                assertEquals(0, item.path("assignedReviewers").size(), "Executive Board must not see blind reviewer identities");
            }
        }

        MvcResult jmView = mockMvc.perform(get("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + jmToken))
                .andExpect(status().isOk())
                .andReturn();
        boolean jmSaw = false;
        for (JsonNode item : objectMapper.readTree(jmView.getResponse().getContentAsString()).path("data")) {
            if (item.path("id").asLong() == msId) {
                jmSaw = item.path("assignedReviewers").size() == 1;
            }
        }
        assertTrue(jmSaw, "Journal Manager should view assignedReviewers");
    }

    @Test
    @DisplayName("Should restrict MCP journal.check_coi to Journal Specialist and Journal Manager")
    void testMcpCheckCoiRbac() throws Exception {
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jmToken = loginAs("mai.dtt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        String rpc = """
                {
                  "jsonrpc": "2.0",
                  "id": "coi-1",
                  "method": "tools/call",
                  "params": {
                    "name": "journal.check_coi",
                    "arguments": { "manuscriptId": 1, "reviewerId": 1 }
                  }
                }
                """;

        mockMvc.perform(post("/api/v1/mcp")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rpc))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/mcp")
                        .header("Authorization", "Bearer " + execToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rpc))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/mcp")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rpc))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.severity").isNotEmpty());

        mockMvc.perform(post("/api/v1/mcp")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rpc))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.severity").isNotEmpty());
    }

    @Test
    @DisplayName("Should forbid Step-12 rollback, reviewer assignment at Step 10+, and PI edits on archived projects")
    void testWorkflowImmutabilityGuards() throws Exception {
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        Long publishedMsId = manuscriptRepository.findByCodeIgnoreCaseAndDeletedFalse("MS-2026-009")
                .orElseThrow().getId();

        // Step 12 -> 11 rollback must fail
        mockMvc.perform(patch("/api/v1/manuscripts/" + publishedMsId + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":11}"))
                .andExpect(status().isBadRequest());

        // Assigning reviewer to Step 12 published manuscript must fail
        mockMvc.perform(post("/api/v1/manuscripts/" + publishedMsId + "/assign-reviewer")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewerId\":1,\"acknowledgeCoiWarning\":false}"))
                .andExpect(status().isBadRequest());

        // PI cannot alter archived project or budget past TIEP_NHAN
        ResearchProjectEntity piProject = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-01")
                .orElseThrow();
        piProject.setStage(Qd402Stage.XET_DUYET);
        projectRepository.save(piProject);

        mockMvc.perform(put("/api/v1/research-projects/" + piProject.getId())
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"budgetMillions\":1500}"))
                .andExpect(status().isBadRequest());

        piProject.setStage(Qd402Stage.LUU_TRU);
        projectRepository.save(piProject);

        mockMvc.perform(put("/api/v1/research-projects/" + piProject.getId())
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Tampered Archived Title\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Should revoke existing JWT immediately after password change and return 403 for disabled users")
    void testJwtRevocationAndDisabledLogin() throws Exception {
        String oldToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + oldToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"" + DataInitializer.DEFAULT_DEMO_PASSWORD + "\",\"newPassword\":\"RotatedPass!2026\"}"))
                .andExpect(status().isOk());

        // Old JWT must now be rejected with 401
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + oldToken))
                .andExpect(status().isUnauthorized());

        // Disabled user login must return 403, not 500
        UserEntity user = userRepository.findByUsernameIgnoreCaseAndDeletedFalse("nghi.nt").orElseThrow();
        user.setActive(false);
        userRepository.save(user);

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"nghi.nt\",\"password\":\"RotatedPass!2026\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    @DisplayName("Should exclude unapproved CHO_THAM_DINH outputs from Executive Dashboard totalConvertedHours")
    void testDashboardCountsOnlyApprovedHours() throws Exception {
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        MvcResult before = mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        BigDecimal hoursBefore = new BigDecimal(
                objectMapper.readTree(before.getResponse().getContentAsString())
                        .path("data").path("totalConvertedHours").asText()
        );

        mockMvc.perform(post("/api/v1/research-outputs")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "lecturerName": "ThS. Nguyễn Thanh Nghị",
                                  "lecturerCode": "GV-LUAT-005",
                                  "unit": "Khoa Luật",
                                  "title": "Unapproved WoS claim",
                                  "category": "WOS_SCOPUS",
                                  "totalAuthors": 1,
                                  "role": "LEAD",
                                  "year": 2026,
                                  "evidenceCode": "PENDING"
                                }
                                """))
                .andExpect(status().isCreated());

        MvcResult after = mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        BigDecimal hoursAfter = new BigDecimal(
                objectMapper.readTree(after.getResponse().getContentAsString())
                        .path("data").path("totalConvertedHours").asText()
        );

        assertEquals(0, hoursBefore.compareTo(hoursAfter), "Unapproved outputs must not inflate Executive totalConvertedHours");
    }

    @Test
    @DisplayName("Should verify DB in /api/v1/health, hide AI model from anonymous callers, and sanitize X-Request-Id")
    void testHealthPrivacyAndRequestIdSanitization() throws Exception {
        MvcResult anonHealth = mockMvc.perform(get("/api/v1/health")
                        .header("X-Request-Id", "bad\r\ninjected"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.database").value("UP"))
                .andExpect(jsonPath("$.data.aiModel").doesNotExist())
                .andReturn();
        String echoedReqId = anonHealth.getResponse().getHeader("X-Request-Id");
        assertNotNull(echoedReqId);
        assertTrue(echoedReqId.matches("^[A-Za-z0-9._-]{1,64}$"));

        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);
        mockMvc.perform(get("/api/v1/health")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.aiModel").isNotEmpty());
    }

    @Test
    @DisplayName("Should return clean 404 Not Found instead of 500 for unknown API routes")
    void testUnknownApiRouteReturns404InsteadOf500() throws Exception {
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        mockMvc.perform(get("/api/v1/ai/proposals")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @DisplayName("Should enforce Journal Step 10/11/12 role-split: block /step->12 bypass, block Specialist 10->9 revert, block Manager 10->11")
    void testJournalStepRoleSplitAndStep12Guard() throws Exception {
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jmToken = loginAs("mai.dtt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        var ms = manuscriptRepository.findByCodeIgnoreCaseAndDeletedFalse("MS-2026-014").orElseThrow();
        ms.setStep(10);
        manuscriptRepository.saveAndFlush(ms);

        // Specialist cannot revert Manager's Step 10 approval back to Step 9
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":9}"))
                .andExpect(status().isForbidden());

        // Manager cannot perform daily layout step 10 -> 11
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":11}"))
                .andExpect(status().isForbidden());

        // Manager CAN revert own Step 10 -> 9, and re-approve 9 -> 10
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":9}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(9));
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":10}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(10));

        // Specialist moves 10 -> 11 (layout), then MUST be blocked from jumping 11 -> 12 via /step
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":11}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(11));

        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":12}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":12}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Should hide reviewer identities in Executive Dashboard stalledManuscripts and block cross-unit AI/MCP probes")
    void testExecutiveDoubleBlindDashboardAndAiMcpGuards() throws Exception {
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String rsToken = loginAs("chuyenvien.khcn", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        // Executive Dashboard must never expose assignedReviewers on stalled manuscripts
        MvcResult dashRes = mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode stalled = objectMapper.readTree(dashRes.getResponse().getContentAsString())
                .path("data").path("stalledManuscripts");
        assertTrue(stalled.isArray() && !stalled.isEmpty(), "Seed should include at least one stalled manuscript");
        for (JsonNode m : stalled) {
            assertTrue(m.path("assignedReviewers").isEmpty(), "Executive dashboard must mask reviewer identities");
        }

        // Cross-unit GET /api/v1/ai/runs/latest must return 403 immediately (no ID existence oracle)
        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "journal_triage")
                        .param("targetId", "999999")
                        .header("Authorization", "Bearer " + rsToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "qd402_review")
                        .param("targetId", "999999")
                        .header("Authorization", "Bearer " + jsToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "qd287_hemis")
                        .header("Authorization", "Bearer " + jsToken))
                .andExpect(status().isForbidden());

        // MCP qd402.precheck_dry_run must block PI and EXECUTIVE_BOARD
        ResearchProjectEntity ownProject = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(p -> "nghi.nt".equalsIgnoreCase(p.getOwnerUsername()))
                .findFirst().orElseThrow();
        String mcpBody = "{\"jsonrpc\":\"2.0\",\"id\":9,\"method\":\"tools/call\",\"params\":{\"name\":\"qd402.precheck_dry_run\",\"arguments\":{\"projectId\":"
                + ownProject.getId() + "}}}";
        mockMvc.perform(post("/api/v1/mcp")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mcpBody))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/mcp")
                        .header("Authorization", "Bearer " + execToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mcpBody))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Single Active Session: second login on same account immediately revokes first device JWT and SSE while other users stay active")
    void testSingleActiveSessionKicksPreviousDevice() throws Exception {
        String device1Token = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String otherUserToken = loginAs("son.nq", DataInitializer.DEFAULT_DEMO_PASSWORD);

        // Both concurrent users work simultaneously
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + device1Token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + otherUserToken))
                .andExpect(status().isOk());

        // Second device logs in with the SAME account
        String device2Token = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        // Device 2 works; Device 1 is immediately rejected with 401; other user unaffected
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + device2Token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + device1Token))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("thiết bị khác")));
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + otherUserToken))
                .andExpect(status().isOk());
    }
}
