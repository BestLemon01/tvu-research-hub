package com.tvu.research;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.DataInitializer;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.UserEntity;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AdminReviewerAttachmentAndLifecycleTest {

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
    @DisplayName("Admin Console: only SYSTEM_ADMIN can manage users (EXECUTIVE_BOARD/PI get 403); role change/lock/reset revokes old JWT; self-lock blocked")
    void adminUserLifecycleAndTokenRevocation() throws Exception {
        String adminToken = loginAs("admin.tvu", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        // Non-admin (PI and EXECUTIVE_BOARD) forbidden
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isForbidden());

        // System Admin lists users
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").isNotEmpty());

        // System Admin creates new RESEARCH_SPECIALIST
        MvcResult createdRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "staff.new01",
                                  "password": "InitPass@2026!",
                                  "fullName": "ThS. Phạm Văn Mới",
                                  "unit": "Phòng KH,CN&ĐMST",
                                  "role": "RESEARCH_SPECIALIST"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.role").value("RESEARCH_SPECIALIST"))
                .andReturn();
        long newUserId = objectMapper.readTree(createdRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        String newUserOldToken = loginAs("staff.new01", "InitPass@2026!");

        // Admin resets password -> old token must fail with 401
        mockMvc.perform(post("/api/v1/admin/users/" + newUserId + "/reset-password")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"ResetPass@2026!\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + newUserOldToken))
                .andExpect(status().isUnauthorized());

        String newUserFreshToken = loginAs("staff.new01", "ResetPass@2026!");

        // Admin disables user -> fresh token invalidated & login returns 403
        mockMvc.perform(patch("/api/v1/admin/users/" + newUserId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));

        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer " + newUserFreshToken))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"staff.new01\",\"password\":\"ResetPass@2026!\"}"))
                .andExpect(status().isForbidden());

        // Self-lock & self-demote blocked
        UserEntity adminUser = userRepository.findByUsernameIgnoreCaseAndDeletedFalse("admin.tvu").orElseThrow();
        mockMvc.perform(patch("/api/v1/admin/users/" + adminUser.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/v1/admin/users/" + adminUser.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"role\":\"PI\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Reviewer Catalog CRUD: only JOURNAL_SPECIALIST can create/update/delete unused reviewer; PI/JM/EXEC get 403")
    void reviewerCrudAndPermissions() throws Exception {
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jmToken = loginAs("mai.dtt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        String body = """
                {
                  "name": "PGS.TS. Đặng Minh Tuấn",
                  "academicTitle": "Phó Giáo sư · Tiến sĩ",
                  "affiliation": "Đại học Quốc gia Hà Nội",
                  "internalTvu": false,
                  "unit": "Khoa Công nghệ Thông tin",
                  "narrowSpecialties": ["Trí tuệ nhân tạo", "An toàn thông tin"],
                  "keywords": ["AI", "Security"]
                }
                """;

        mockMvc.perform(post("/api/v1/reviewers")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/reviewers")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/reviewers")
                        .header("Authorization", "Bearer " + execToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isForbidden());

        MvcResult created = mockMvc.perform(post("/api/v1/reviewers")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("PGS.TS. Đặng Minh Tuấn"))
                .andReturn();
        long rvId = objectMapper.readTree(created.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(put("/api/v1/reviewers/" + rvId)
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("PGS.TS. Đặng Minh Tuấn", "GS.TS. Đặng Minh Tuấn")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("GS.TS. Đặng Minh Tuấn"));

        mockMvc.perform(delete("/api/v1/reviewers/" + rvId)
                        .header("Authorization", "Bearer " + jsToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Attachments: upload/list/download/delete PDF works; disallowed extension blocked; PI IDOR blocked")
    void attachmentStorageAndIdorProtection() throws Exception {
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String rmToken = loginAs("son.nq", DataInitializer.DEFAULT_DEMO_PASSWORD);

        ResearchProjectEntity ownProject = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(p -> "nghi.nt".equalsIgnoreCase(p.getOwnerUsername()))
                .findFirst().orElseThrow();
        ResearchProjectEntity otherProject = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(p -> !"nghi.nt".equalsIgnoreCase(p.getOwnerUsername()))
                .findFirst().orElseThrow();

        byte[] pdfBytes = "%PDF-1.4\n% TVU proof sample\n%%EOF\n".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile validPdf = new MockMultipartFile("file", "minh-chung-ky-dau.pdf", "application/pdf", pdfBytes);

        // PI uploads to own project -> 201
        MvcResult upRes = mockMvc.perform(multipart("/api/v1/attachments")
                        .file(validPdf)
                        .param("entityType", "PROJECT")
                        .param("entityId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.storageProvider").value("LOCAL"))
                .andExpect(jsonPath("$.data.originalFilename").value("minh-chung-ky-dau.pdf"))
                .andReturn();
        long attId = objectMapper.readTree(upRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // PI lists & downloads own attachment
        mockMvc.perform(get("/api/v1/attachments")
                        .param("entityType", "PROJECT")
                        .param("entityId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1));

        MvcResult dlRes = mockMvc.perform(get("/api/v1/attachments/" + attId + "/download")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();
        assertArrayEquals(pdfBytes, dlRes.getResponse().getContentAsByteArray());

        // PI IDOR blocked on another project's attachments
        mockMvc.perform(get("/api/v1/attachments")
                        .param("entityType", "PROJECT")
                        .param("entityId", String.valueOf(otherProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());

        // Disallowed extension (.html) rejected
        MockMultipartFile badHtml = new MockMultipartFile("file", "xss.html", "text/html",
                "<script>alert(1)</script>".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/v1/attachments")
                        .file(badHtml)
                        .param("entityType", "PROJECT")
                        .param("entityId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isBadRequest());

        // Fake PDF magic bytes rejected
        MockMultipartFile fakePdf = new MockMultipartFile("file", "fake.pdf", "application/pdf",
                "NOT_A_REAL_PDF".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/v1/attachments")
                        .file(fakePdf)
                        .param("entityType", "PROJECT")
                        .param("entityId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isBadRequest());

        // Delete attachment
        mockMvc.perform(delete("/api/v1/attachments/" + attId)
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Lifecycle Reject/Withdraw: locks project & manuscript mutations and excludes from Dashboard alerts")
    void projectAndManuscriptRejectWithdrawGuards() throws Exception {
        String rmToken = loginAs("son.nq", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jsToken = loginAs("chuyenvien.tapchi", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jmToken = loginAs("mai.dtt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String execToken = loginAs("oanh.nh", DataInitializer.DEFAULT_DEMO_PASSWORD);

        // Pick an overdue/soon active project and reject it
        ResearchProjectEntity prj = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(p -> "TVU-2026-03".equals(p.getCode()))
                .findFirst().orElseThrow();
        String prjStageLabel = prj.getStage().getLabel();

        // Executive Board is supervisory only -> 403 on reject
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/reject")
                        .header("Authorization", "Bearer " + execToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"BGH không có quyền từ chối trực tiếp.\"}"))
                .andExpect(status().isForbidden());

        MvcResult dashBeforeRes = mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        long stageCountBefore = objectMapper.readTree(dashBeforeRes.getResponse().getContentAsString())
                .path("data").path("projectsByStage").path(prjStageLabel).asLong();

        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/reject")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Hồ sơ quá hạn nghiêm trọng, Hội đồng quyết định dừng thực hiện.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lifecycleStatus").value("REJECTED"))
                .andExpect(jsonPath("$.data.eligibleForJournalSync").value(false));

        // Post-rejection advance stage MUST fail with 400
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isBadRequest());

        // Pick the stalled manuscript MS-2026-016 and withdraw it
        JournalManuscriptEntity ms = manuscriptRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(m -> "MS-2026-016".equals(m.getCode()))
                .findFirst().orElseThrow();

        // Executive Board forbidden from rejecting manuscript
        mockMvc.perform(post("/api/v1/manuscripts/" + ms.getId() + "/reject")
                        .header("Authorization", "Bearer " + execToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"BGH không có quyền từ chối bài báo.\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/manuscripts/" + ms.getId() + "/withdraw")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Tác giả gửi công văn xin rút bản thảo để bổ sung dữ liệu thực nghiệm.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.lifecycleStatus").value("WITHDRAWN"));

        // Post-withdrawal step change MUST fail with 400
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms.getId() + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":7}"))
                .andExpect(status().isBadRequest());

        // Dashboard excludes both closed records from risk alerts
        MvcResult dashRes = mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode dashData = objectMapper.readTree(dashRes.getResponse().getContentAsString()).path("data");
        for (JsonNode p : dashData.path("overdueOrSoonProjects")) {
            assertNotEquals("TVU-2026-03", p.path("code").asText());
        }
        for (JsonNode m : dashData.path("stalledManuscripts")) {
            assertNotEquals("MS-2026-016", m.path("code").asText());
        }
        assertEquals(stageCountBefore - 1, dashData.path("projectsByStage").path(prjStageLabel).asLong());
    }

    @Test
    @DisplayName("AI Persistence: latest AI report persists across sessions/roles with PI IDOR and Journal double-blind guards")
    void latestAiRunPersistsAcrossRolesWithIdorAndDoubleBlindGuards() throws Exception {
        String piToken = loginAs("nghi.nt", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String rmToken = loginAs("son.nq", DataInitializer.DEFAULT_DEMO_PASSWORD);
        String jmToken = loginAs("mai.dtt", DataInitializer.DEFAULT_DEMO_PASSWORD);

        ResearchProjectEntity ownProject = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(p -> "nghi.nt".equalsIgnoreCase(p.getOwnerUsername()))
                .findFirst().orElseThrow();
        ResearchProjectEntity otherProject = projectRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .filter(p -> !"nghi.nt".equalsIgnoreCase(p.getOwnerUsername()))
                .findFirst().orElseThrow();

        // Initially no persisted run -> data is null
        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "qd402_review")
                        .param("targetId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").doesNotExist());

        // PI runs QD402 AI review — even if createProposal=true is sent, PI must NOT stage staff approval proposals
        MvcResult runRes = mockMvc.perform(post("/api/v1/ai/analyze")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"taskType\":\"qd402_review\",\"targetId\":" + ownProject.getId() + ",\"createProposal\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.markdown").isNotEmpty())
                .andExpect(jsonPath("$.data.proposalId").doesNotExist())
                .andReturn();
        long aiRunId = objectMapper.readTree(runRes.getResponse().getContentAsString())
                .path("data").path("aiRunId").asLong();

        // Both PI and Research Manager retrieve the exact persisted report
        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "qd402_review")
                        .param("targetId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.aiRunId").value(aiRunId))
                .andExpect(jsonPath("$.data.markdown").isNotEmpty())
                .andExpect(jsonPath("$.data.proposalId").doesNotExist());

        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "qd402_review")
                        .param("targetId", String.valueOf(ownProject.getId()))
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.aiRunId").value(aiRunId))
                .andExpect(jsonPath("$.data.markdown").isNotEmpty());

        // Research Manager running with createProposal=true DOES stage a PENDING proposal
        mockMvc.perform(post("/api/v1/ai/analyze")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"taskType\":\"qd402_review\",\"targetId\":" + ownProject.getId() + ",\"createProposal\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.proposalId").isNumber())
                .andExpect(jsonPath("$.data.proposalStatus").value("PENDING"));

        // PI IDOR blocked on another PI's project
        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "qd402_review")
                        .param("targetId", String.valueOf(otherProject.getId()))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());

        // Double-blind Journal Triage guard: editorial triage must not leak to PI
        MvcResult createMsRes = mockMvc.perform(post("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titleVi": "Ứng dụng AI trong quản trị rủi ro tín dụng nông thôn",
                                  "titleEn": "AI Applications in Rural Credit Risk Management",
                                  "authors": "TS. Nguyễn Thanh Nghị",
                                  "affiliation": "Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương",
                                  "field": "Kinh tế học",
                                  "rawManuscriptText": "Tóm tắt: Nghiên cứu đề xuất mô hình học máy đánh giá rủi ro tín dụng vi mô."
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long ownMsId = objectMapper.readTree(createMsRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/ai/analyze")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"taskType\":\"journal_triage\",\"targetId\":" + ownMsId + ",\"createProposal\":false}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "journal_triage")
                        .param("targetId", String.valueOf(ownMsId))
                        .header("Authorization", "Bearer " + jmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.markdown").isNotEmpty());

        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "journal_triage")
                        .param("targetId", String.valueOf(ownMsId))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").doesNotExist());

        // Once PI runs their own triage, PI sees their own persisted report
        mockMvc.perform(post("/api/v1/ai/analyze")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"taskType\":\"journal_triage\",\"targetId\":" + ownMsId + ",\"createProposal\":false}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/ai/runs/latest")
                        .param("taskType", "journal_triage")
                        .param("targetId", String.valueOf(ownMsId))
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.markdown").isNotEmpty());
    }
}
