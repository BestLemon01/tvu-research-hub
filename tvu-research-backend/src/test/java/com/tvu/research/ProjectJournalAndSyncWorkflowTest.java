package com.tvu.research;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.DataInitializer;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.ReviewerEntity;
import com.tvu.research.entity.enums.OutputStatus;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchOutputRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.repository.ReviewerRepository;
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

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class ProjectJournalAndSyncWorkflowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ResearchProjectRepository projectRepository;

    @Autowired
    private JournalManuscriptRepository manuscriptRepository;

    @Autowired
    private ReviewerRepository reviewerRepository;

    @Autowired
    private ResearchOutputRepository outputRepository;

    private String loginAs(String username) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"" + username + "\",\"password\":\"" + DataInitializer.DEFAULT_DEMO_PASSWORD + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("token").asText();
    }

    @Test
    @DisplayName("RBAC matrix: PI cannot approve stages, view dashboard/audit, or export HEMIS CSV")
    void testPiRbacRestrictions() throws Exception {
        String piToken = loginAs("nghi.nt");
        ResearchProjectEntity prj1 = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-01").orElseThrow();

        mockMvc.perform(post("/api/v1/research-projects/" + prj1.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Tự duyệt\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));

        mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/audit-logs")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/research-outputs/export-csv?sheet=BBKH")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Chiều 1 must reject TIEP_NHAN project and succeed once on NGHIEM_THU project")
    void testChieu1GuardAndSuccess() throws Exception {
        String rmToken = loginAs("son.nq");
        ResearchProjectEntity prj1 = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-01").orElseThrow();
        ResearchProjectEntity prj4 = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-04").orElseThrow();

        mockMvc.perform(post("/api/v1/research-projects/" + prj1.getId() + "/sync-to-journal")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Nghiệm thu")));

        mockMvc.perform(post("/api/v1/research-projects/" + prj4.getId() + "/sync-to-journal")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.linkedProjectCode").value("TVU-2026-04"))
                .andExpect(jsonPath("$.data.step").value(1));

        // Duplicate sync must be rejected
        mockMvc.perform(post("/api/v1/research-projects/" + prj4.getId() + "/sync-to-journal")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Journal 12-step guard blocks skipping 1->12, blocks self-COI, and Chiều 2 creates CHO_THAM_DINH output without duplicates")
    void testJournalStateMachineCoiAndChieu2() throws Exception {
        String jsToken = loginAs("chuyenvien.tapchi");
        String jmToken = loginAs("mai.dtt");
        String rmToken = loginAs("son.nq");

        JournalManuscriptEntity ms1 = manuscriptRepository.findByCodeIgnoreCaseAndDeletedFalse("MS-2026-018").orElseThrow();

        // Block jumping from step 2 -> step 12
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms1.getId() + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":12}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("nhảy cóc")));

        // Valid step 2 -> 3 by Journal Specialist
        mockMvc.perform(patch("/api/v1/manuscripts/" + ms1.getId() + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":3}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(3));

        // Block same-unit COI without acknowledge flag
        ReviewerEntity tvuReviewer = reviewerRepository.findAllByDeletedFalseOrderByIdAsc().stream()
                .filter(ReviewerEntity::isInternalTvu)
                .findFirst().orElseThrow();
        mockMvc.perform(post("/api/v1/manuscripts/" + ms1.getId() + "/assign-reviewer")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewerId\":" + tvuReviewer.getId() + ",\"acknowledgeCoiWarning\":false}"))
                .andExpect(status().isBadRequest());

        // Chiều 2 on MS-2026-014 (step 10, linked to TVU-2026-05)
        JournalManuscriptEntity ms3 = manuscriptRepository.findByCodeIgnoreCaseAndDeletedFalse("MS-2026-014").orElseThrow();
        String doiPayload = """
                {"doi":"10.64223/tvu-j.2026.04.014","volumeIssue":"Tập 12, Số 04","publicationYear":2026}
                """;
        mockMvc.perform(post("/api/v1/manuscripts/" + ms3.getId() + "/publish-doi")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(doiPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(12))
                .andExpect(jsonPath("$.data.syncedToProject").value(true));

        // Re-running Chiều 2 must NOT create duplicate ResearchOutput rows
        mockMvc.perform(post("/api/v1/manuscripts/" + ms3.getId() + "/publish-doi")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(doiPayload))
                .andExpect(status().isOk());

        ResearchOutputEntity synced = outputRepository.findBySourceManuscriptIdAndDeletedFalse(ms3.getId()).orElseThrow();
        assertEquals(OutputStatus.CHO_THAM_DINH, synced.getStatus(), "Chiều 2 must never auto-approve QĐ 287 hours");
        assertEquals(2, synced.getTotalAuthors());

        // Research Manager approves it -> DA_THAM_DINH
        mockMvc.perform(post("/api/v1/research-outputs/" + synced.getId() + "/approve")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.statusCode").value("DA_THAM_DINH"));

        // CSV export succeeds for Research Manager with UTF-8 BOM
        MvcResult csvRes = mockMvc.perform(get("/api/v1/research-outputs/export-csv?sheet=BBKH")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andReturn();
        String csv = csvRes.getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertTrue(csv.startsWith("\uFEFF"));
        assertTrue(csv.contains("10.64223/tvu-j.2026.04.014"));

        // Audit logs recorded (Ban Giám hiệu sees the whole trail)
        String execToken = loginAs("oanh.nh");
        MvcResult auditRes = mockMvc.perform(get("/api/v1/audit-logs")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode logs = objectMapper.readTree(auditRes.getResponse().getContentAsString()).path("data");
        assertTrue(logs.size() >= 4);

        // Trưởng phòng KH,CN&ĐMST never receives the Tạp chí audit trail
        MvcResult rmAuditRes = mockMvc.perform(get("/api/v1/audit-logs")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andReturn();
        for (JsonNode log : objectMapper.readTree(rmAuditRes.getResponse().getContentAsString()).path("data")) {
            assertFalse(log.path("module").asText().contains("Tạp chí"), "RM must not see journal audit logs");
        }
    }

    @Test
    @DisplayName("Phòng KH,CN&ĐMST and Tạp chí Khoa học staff cannot read each other's records; only Ban Giám hiệu reads both")
    void testCrossUnitIsolation() throws Exception {
        String rsToken = loginAs("chuyenvien.khcn");
        String rmToken = loginAs("son.nq");
        String jsToken = loginAs("chuyenvien.tapchi");
        String jmToken = loginAs("mai.dtt");
        String execToken = loginAs("oanh.nh");
        String adminToken = loginAs("admin.tvu");

        for (String token : new String[]{jsToken, jmToken, adminToken}) {
            mockMvc.perform(get("/api/v1/research-projects").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/research-outputs").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
        }
        for (String token : new String[]{rsToken, rmToken, adminToken}) {
            mockMvc.perform(get("/api/v1/manuscripts").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/reviewers").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
        }
        for (String token : new String[]{rsToken, rmToken, jsToken, jmToken, adminToken}) {
            mockMvc.perform(get("/api/v1/dashboard/summary").header("Authorization", "Bearer " + token))
                    .andExpect(status().isForbidden());
        }
        mockMvc.perform(get("/api/v1/research-projects").header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/manuscripts").header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/research-outputs").header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk());

        MvcResult jmProposals = mockMvc.perform(get("/api/v1/ai-proposals").header("Authorization", "Bearer " + jmToken))
                .andExpect(status().isOk())
                .andReturn();
        for (JsonNode p : objectMapper.readTree(jmProposals.getResponse().getContentAsString()).path("data")) {
            assertEquals("JOURNAL", p.path("targetModule").asText());
        }
        MvcResult adminProposals = mockMvc.perform(get("/api/v1/ai-proposals").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertEquals(0, objectMapper.readTree(adminProposals.getResponse().getContentAsString()).path("data").size());
    }

    @Test
    @DisplayName("PI data isolation (anti-IDOR), PI self-edit revision loop, manager checklist update, and dashboard telemetry")
    void testPiIsolationRevisionChecklistAndDashboard() throws Exception {
        String piToken = loginAs("nghi.nt");
        String rsToken = loginAs("chuyenvien.khcn");
        String rmToken = loginAs("son.nq");
        String execToken = loginAs("oanh.nh");

        ResearchProjectEntity ownPrj = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-01").orElseThrow();
        ResearchProjectEntity otherPrj = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-02").orElseThrow();

        // PI listing with mineOnly=false must STILL only return own projects
        MvcResult piListRes = mockMvc.perform(get("/api/v1/research-projects?mineOnly=false")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode piProjects = objectMapper.readTree(piListRes.getResponse().getContentAsString()).path("data");
        assertTrue(piProjects.size() >= 1);
        for (JsonNode p : piProjects) {
            assertEquals("nghi.nt", p.path("ownerUsername").asText());
        }

        // PI cannot view or edit another PI's project (403 anti-IDOR)
        mockMvc.perform(get("/api/v1/research-projects/" + otherPrj.getId())
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/research-projects/" + otherPrj.getId())
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rawDossierText\":\"Hacked\"}"))
                .andExpect(status().isForbidden());

        // PI CAN edit own project dossier after TMP-04 request
        mockMvc.perform(put("/api/v1/research-projects/" + ownPrj.getId())
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rawDossierText\":\"Thuyết minh đã bổ sung Lý lịch KH có xác nhận Trưởng khoa\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.rawDossierText").value(org.hamcrest.Matchers.containsString("Trưởng khoa")));

        // PI and Research Manager cannot edit daily checklist; Research Specialist CAN
        mockMvc.perform(patch("/api/v1/research-projects/" + ownPrj.getId() + "/checklist/c3")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DAT\",\"note\":\"Tự duyệt\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/research-projects/" + ownPrj.getId() + "/checklist/c3")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DAT\",\"note\":\"Trưởng phòng không sửa trực tiếp checklist\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/research-projects/" + ownPrj.getId() + "/checklist/c3")
                        .header("Authorization", "Bearer " + rsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DAT\",\"note\":\"Đã nhận bản cứng có dấu xác nhận\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.checklist[2].status").value("Đạt"));

        // Executive dashboard summary returns live server KPIs + AI governance counters
        mockMvc.perform(get("/api/v1/dashboard/summary")
                        .header("Authorization", "Bearer " + execToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalProjects").isNumber())
                .andExpect(jsonPath("$.data.pendingProposalsCount").isNumber())
                .andExpect(jsonPath("$.data.totalAiRuns").isNumber())
                .andExpect(jsonPath("$.data.totalPiiMasked").isNumber());

        // Invalid enum category must return 400 Bad Request, never 500
        mockMvc.perform(post("/api/v1/research-outputs")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"lecturerName\":\"A\",\"lecturerCode\":\"C\",\"unit\":\"U\",\"title\":\"T\",\"category\":\"FAKE_CAT\",\"totalAuthors\":1,\"role\":\"LEAD\",\"year\":2026}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        // SSE Realtime stream requires authentication (401 anonymous, 200 authenticated)
        mockMvc.perform(get("/api/v1/events/stream"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/events/stream")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk());
    }
}
