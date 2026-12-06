package com.tvu.research;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.config.DataInitializer;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.ReviewerEntity;
import com.tvu.research.entity.enums.ChecklistStatus;
import com.tvu.research.entity.enums.HemisSheet;
import com.tvu.research.entity.enums.OutputStatus;
import com.tvu.research.entity.enums.Qd402Stage;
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

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class EnterpriseManagementOverhaulTest {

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
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("token").asText();
    }

    @Test
    @DisplayName("QĐ 402: Extension request/decision, checklist gates on Nghiệm thu & Lưu trữ, and idempotent Sheet NV 240h sync")
    void qd402ExtensionChecklistGateAndSheetNvSync() throws Exception {
        String piToken = loginAs("nghi.nt");
        String rsToken = loginAs("chuyenvien.khcn");
        String rmToken = loginAs("son.nq");
        String execToken = loginAs("oanh.nh");

        ResearchProjectEntity prj = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-01").orElseThrow();
        LocalDate currentDeadline = prj.getDeadlineDate();

        // Extension <= current deadline must fail 400
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/request-extension")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"requestedDeadlineDate\":\"" + currentDeadline + "\",\"reason\":\"Xin gia hạn không hợp lệ\"}"))
                .andExpect(status().isBadRequest());

        // Valid extension request by owning PI -> PENDING
        LocalDate newDeadline = currentDeadline.plusDays(90);
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/request-extension")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"requestedDeadlineDate\":\"" + newDeadline + "\",\"reason\":\"Cần thêm thời gian khảo sát thực địa\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.extensionStatus").value("PENDING"))
                .andExpect(jsonPath("$.data.extensionRequestedDate").value(newDeadline.toString()));

        // Executive Board forbidden from deciding extension
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/decide-extension")
                        .header("Authorization", "Bearer " + execToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"approve\":true,\"note\":\"BGH không có quyền duyệt gia hạn\"}"))
                .andExpect(status().isForbidden());

        // RM approves extension -> deadlineDate updated, extensionCount=1
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/decide-extension")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"approve\":true,\"note\":\"Chấp thuận gia hạn 90 ngày theo quy chế\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.deadlineDate").value(newDeadline.toString()))
                .andExpect(jsonPath("$.data.extensionStatus").value("APPROVED"))
                .andExpect(jsonPath("$.data.extensionCount").value(1));

        // Move to THEO_DOI_TIEN_DO and mark c2 = CHUA_DAT -> gate must block NGHIEM_THU
        prj.setStage(Qd402Stage.THEO_DOI_TIEN_DO);
        prj.getChecklistItems().stream().filter(i -> "c2".equals(i.getItemCode())).findFirst().orElseThrow()
                .setStatus(ChecklistStatus.CHUA_DAT);
        projectRepository.save(prj);

        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Thử nghiệm thu sớm\",\"acceptanceGrade\":\"Khá\"}"))
                .andExpect(status().isBadRequest());

        // Fix c1..c6 to DAT, leave c7 = CAN_LAM_RO -> NGHIEM_THU succeeds & syncs Sheet NV 240h
        prj.getChecklistItems().forEach(i -> i.setStatus("c7".equals(i.getItemCode()) ? ChecklistStatus.CAN_LAM_RO : ChecklistStatus.DAT));
        projectRepository.save(prj);

        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"note\":\"Hội đồng nghiệm thu xếp loại Xuất sắc\",\"acceptanceGrade\":\"Xuất sắc\",\"councilDecisionCode\":\"QĐ-402/2026-NT01\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stageCode").value("NGHIEM_THU"))
                .andExpect(jsonPath("$.data.acceptanceGrade").value("Xuất sắc"))
                .andExpect(jsonPath("$.data.councilDecisionCode").value("QĐ-402/2026-NT01"));

        ResearchOutputEntity nvOutput = outputRepository.findBySourceProjectIdAndDeletedFalse(prj.getId()).orElseThrow();
        assertEquals(HemisSheet.NV, nvOutput.getHemisSheet());
        assertEquals(0, nvOutput.getConvertedHours().compareTo(java.math.BigDecimal.valueOf(240.0)));
        assertEquals(OutputStatus.CHO_THAM_DINH, nvOutput.getStatus());

        // Advance NGHIEM_THU -> HOAN_THIEN succeeds, then HOAN_THIEN -> LUU_TRU must block because c7 != DAT
        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stageCode").value("HOAN_THIEN"));

        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isBadRequest());

        // Research Manager does not edit daily checklist items -> 403; Research Specialist marks c7 = DAT -> 200
        mockMvc.perform(patch("/api/v1/research-projects/" + prj.getId() + "/checklist/c7")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DAT\",\"note\":\"Trưởng phòng không sửa trực tiếp checklist\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/research-projects/" + prj.getId() + "/checklist/c7")
                        .header("Authorization", "Bearer " + rsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DAT\",\"note\":\"Đã nộp đủ minh chứng bài báo\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/research-projects/" + prj.getId() + "/advance-stage")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.stageCode").value("LUU_TRU"));

        // Timeline accessible to owning PI, forbidden to other PI
        mockMvc.perform(get("/api/v1/research-projects/" + prj.getId() + "/timeline")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").isNotEmpty());

        ResearchProjectEntity otherPrj = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-02").orElseThrow();
        mockMvc.perform(get("/api/v1/research-projects/" + otherPrj.getId() + "/timeline")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Journal: similarityPercent, unassign/reject activeReviews decrement, blinded review synthesis scrubbing, PI Step-8 revision 8->9, and Chiều 2 c7")
    void journalReviewRoundsUnassignRedactionAndChieu2C7() throws Exception {
        String piToken = loginAs("nghi.nt");
        String jsToken = loginAs("chuyenvien.tapchi");
        String jmToken = loginAs("mai.dtt");

        MvcResult created = mockMvc.perform(post("/api/v1/manuscripts")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "titleVi": "Nghiên cứu phản biện mù đôi và vòng chỉnh sửa OJS",
                                  "titleEn": "Double-Blind Peer Review & Revision Rounds",
                                  "authors": "ThS. Nguyễn Thanh Nghị",
                                  "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
                                  "field": "Luật"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long msId = objectMapper.readTree(created.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Update similarityPercent by Journal Specialist (Manager gets 403)
        mockMvc.perform(put("/api/v1/manuscripts/" + msId)
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"similarityPercent\":14}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/manuscripts/" + msId)
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"similarityPercent\":14}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.similarityPercent").value(14));

        ReviewerEntity externalRv = reviewerRepository.findAllByDeletedFalseOrderByIdAsc().stream()
                .filter(r -> !r.isInternalTvu())
                .findFirst().orElseThrow();
        int initialActive = externalRv.getActiveReviews();

        // Assign reviewer by Journal Specialist -> activeReviews + 1
        mockMvc.perform(post("/api/v1/manuscripts/" + msId + "/assign-reviewer")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewerId\":" + externalRv.getId() + ",\"acknowledgeCoiWarning\":false}"))
                .andExpect(status().isOk());
        assertEquals(initialActive + 1, reviewerRepository.findById(externalRv.getId()).orElseThrow().getActiveReviews());

        // Save blinded synthesis mentioning reviewer name -> name MUST be scrubbed
        mockMvc.perform(post("/api/v1/manuscripts/" + msId + "/review-synthesis")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recommendation\":\"MINOR_REVISION\",\"blindedSummary\":\"Chuyên gia " + externalRv.getName() + " đề nghị bổ sung bảng so sánh kết quả.\",\"startNextRound\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reviewRecommendation").value("MINOR_REVISION"))
                .andExpect(jsonPath("$.data.blindedReviewSummary").value(org.hamcrest.Matchers.containsString("[Phản biện ẩn danh]")))
                .andExpect(jsonPath("$.data.blindedReviewSummary").value(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString(externalRv.getName()))));

        // PI timeline must redact reviewer identity
        MvcResult piTimeline = mockMvc.perform(get("/api/v1/manuscripts/" + msId + "/timeline")
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isOk())
                .andReturn();
        assertFalse(piTimeline.getResponse().getContentAsString(StandardCharsets.UTF_8).contains(externalRv.getName()),
                "PI manuscript timeline must never expose reviewer name");

        // Move manuscript to Step 8 -> PI submits authorRevisionResponse -> auto advances 8 -> 9
        JournalManuscriptEntity msEntity = manuscriptRepository.findById(msId).orElseThrow();
        msEntity.setStep(8);
        manuscriptRepository.save(msEntity);

        mockMvc.perform(put("/api/v1/manuscripts/" + msId)
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"authorRevisionResponse\":\"Đã bổ sung bảng so sánh kết quả ở Mục 4.2.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(9))
                .andExpect(jsonPath("$.data.authorRevisionResponse").value(org.hamcrest.Matchers.containsString("Mục 4.2")));

        // Unassign reviewer by Journal Specialist -> activeReviews decrements back to initialActive
        mockMvc.perform(delete("/api/v1/manuscripts/" + msId + "/reviewers/" + externalRv.getId())
                        .header("Authorization", "Bearer " + jsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.assignedReviewers.length()").value(0));
        assertEquals(initialActive, reviewerRepository.findById(externalRv.getId()).orElseThrow().getActiveReviews());

        // Step 9 -> 10 (Duyệt đăng số): Specialist gets 403, Editor-in-Chief (JM) succeeds
        mockMvc.perform(patch("/api/v1/manuscripts/" + msId + "/step")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":10}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/manuscripts/" + msId + "/step")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nextStep\":10}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.step").value(10));

        // Chiều 2 on MS-2026-014 (linked to TVU-2026-05): Specialist gets 403, JM succeeds and marks c7
        JournalManuscriptEntity msLinked = manuscriptRepository.findByCodeIgnoreCaseAndDeletedFalse("MS-2026-014").orElseThrow();
        mockMvc.perform(post("/api/v1/manuscripts/" + msLinked.getId() + "/publish-doi")
                        .header("Authorization", "Bearer " + jsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"doi\":\"10.64223/tvu-j.2026.04.777\",\"volumeIssue\":\"Tập 12, Số 04\",\"publicationYear\":2026}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/manuscripts/" + msLinked.getId() + "/publish-doi")
                        .header("Authorization", "Bearer " + jmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"doi\":\"10.64223/tvu-j.2026.04.777\",\"volumeIssue\":\"Tập 12, Số 04\",\"publicationYear\":2026}"))
                .andExpect(status().isOk());

        ResearchProjectEntity linkedPrj = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-05").orElseThrow();
        String c7Note = linkedPrj.getChecklistItems().stream()
                .filter(i -> "c7".equalsIgnoreCase(i.getItemCode()))
                .findFirst().orElseThrow().getNote();
        assertTrue(c7Note.contains("10.64223/tvu-j.2026.04.777"), "Chiều 2 must update c7 proof note, not c6");
    }

    @Test
    @DisplayName("QĐ 287: Reject -> PI edit resubmits to CHO_THAM_DINH, CSV exports ONLY DA_THAM_DINH, PI cannot delete approved, and 100k char dossier saves")
    void qd287LifecycleApprovedOnlyCsvAndLargeDossierSave() throws Exception {
        String piToken = loginAs("nghi.nt");
        String rsToken = loginAs("chuyenvien.khcn");
        String rmToken = loginAs("son.nq");
        String execToken = loginAs("oanh.nh");

        MvcResult created = mockMvc.perform(post("/api/v1/research-outputs")
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "lecturerName": "ThS. Nguyễn Thanh Nghị",
                                  "lecturerCode": "GV-LUAT-005",
                                  "unit": "Khoa Luật",
                                  "title": "Bài báo kiểm thử xuất CSV chỉ lấy đã duyệt",
                                  "category": "TVU_JOURNAL",
                                  "totalAuthors": 2,
                                  "role": "LEAD",
                                  "year": 2026,
                                  "evidenceCode": "PENDING-PROOF-UNIQUE-999"
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long outId = objectMapper.readTree(created.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Unapproved record MUST NOT appear in HEMIS CSV export
        MvcResult csvBefore = mockMvc.perform(get("/api/v1/research-outputs/export-csv?sheet=BBKH&year=2026")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andReturn();
        assertFalse(csvBefore.getResponse().getContentAsString(StandardCharsets.UTF_8).contains("PENDING-PROOF-UNIQUE-999"));

        // RM rejects output -> TU_CHOI with reviewNote
        mockMvc.perform(post("/api/v1/research-outputs/" + outId + "/reject")
                        .header("Authorization", "Bearer " + rmToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Thiếu mã DOI hoặc bản PDF trang bìa tạp chí\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.statusCode").value("TU_CHOI"))
                .andExpect(jsonPath("$.data.reviewNote").value(org.hamcrest.Matchers.containsString("DOI")));

        // PI edits output -> resets to CHO_THAM_DINH and clears reviewNote
        mockMvc.perform(put("/api/v1/research-outputs/" + outId)
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"evidenceCode\":\"DOI: 10.64223/tvu-j.2026.04.999\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.statusCode").value("CHO_THAM_DINH"))
                .andExpect(jsonPath("$.data.reviewNote").doesNotExist());

        // RM approves -> now appears in CSV, and PI can no longer delete it
        mockMvc.perform(post("/api/v1/research-outputs/" + outId + "/approve")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk());

        MvcResult csvAfter = mockMvc.perform(get("/api/v1/research-outputs/export-csv?sheet=BBKH&year=2026")
                        .header("Authorization", "Bearer " + rmToken))
                .andExpect(status().isOk())
                .andReturn();
        assertTrue(csvAfter.getResponse().getContentAsString(StandardCharsets.UTF_8).contains("10.64223/tvu-j.2026.04.999"));

        mockMvc.perform(delete("/api/v1/research-outputs/" + outId)
                        .header("Authorization", "Bearer " + piToken))
                .andExpect(status().isBadRequest());

        // 100,000-char dossier update succeeds (matching 120k document extraction cap)
        ResearchProjectEntity ownPrj = projectRepository.findByCodeIgnoreCaseAndDeletedFalse("TVU-2026-01").orElseThrow();
        String bigDossier = "Nội dung thuyết minh đề tài khoa học cấp trường. ".repeat(2000);
        mockMvc.perform(put("/api/v1/research-projects/" + ownPrj.getId())
                        .header("Authorization", "Bearer " + piToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("rawDossierText", bigDossier))))
                .andExpect(status().isOk());
    }
}
