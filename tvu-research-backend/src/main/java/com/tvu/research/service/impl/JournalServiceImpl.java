package com.tvu.research.service.impl;

import com.tvu.research.dto.request.AssignReviewerRequest;
import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateManuscriptRequest;
import com.tvu.research.dto.request.ManuscriptReviewSynthesisRequest;
import com.tvu.research.dto.request.PublishDoiRequest;
import com.tvu.research.dto.request.UpdateManuscriptRequest;
import com.tvu.research.dto.request.UpdateManuscriptStepRequest;
import com.tvu.research.dto.request.UpsertReviewerRequest;
import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ReviewerResponse;
import com.tvu.research.entity.*;
import com.tvu.research.entity.enums.*;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.*;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAuditService;
import com.tvu.research.service.IJournalService;
import com.tvu.research.util.CoiCheckerUtil;
import com.tvu.research.util.JsonListUtil;
import com.tvu.research.util.Qd287CalculatorUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class JournalServiceImpl implements IJournalService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final JournalManuscriptRepository manuscriptRepository;
    private final ReviewerRepository reviewerRepository;
    private final ResearchProjectRepository projectRepository;
    private final ResearchOutputRepository outputRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final IAuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<JournalManuscriptResponse> listManuscripts() {
        UserPrincipal current = SecurityUtils.currentUser();
        boolean isPi = current.getRole() == UserRole.PI;
        boolean canSeeReviewers = canSeeReviewerIdentity(current.getRole());
        List<JournalManuscriptEntity> list = isPi
                ? manuscriptRepository.findAllByOwnerUsernameIgnoreCaseAndDeletedFalseOrderByIdDesc(current.getUsername())
                : manuscriptRepository.findAllByDeletedFalseOrderByIdDesc();
        return list.stream()
                .map(m -> JournalManuscriptResponse.from(m, canSeeReviewers))
                .toList();
    }

    @Override
    @Transactional
    public JournalManuscriptResponse updateManuscript(Long manuscriptId, UpdateManuscriptRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        boolean isPi = current.getRole() == UserRole.PI;
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);
        if (isPi) {
            if (!isManuscriptOwnedBy(ms, current)) {
                throw new AccessDeniedException("Bạn chỉ được chỉnh sửa bản thảo do chính mình nộp.");
            }
            if (ms.getStep() >= 10) {
                throw new BusinessRuleException("Bản thảo đã từ Bước 10 (Duyệt đăng/Xuất bản) trở lên, tác giả không thể tự chỉnh sửa.");
            }
        }
        if (StringUtils.hasText(request.getTitleVi())) {
            ms.setTitleVi(request.getTitleVi().trim());
        }
        if (request.getTitleEn() != null) {
            ms.setTitleEn(request.getTitleEn().trim());
        }
        if (StringUtils.hasText(request.getAuthors())) {
            String authors = request.getAuthors().trim();
            ms.setAuthors(authors);
            String firstAuthor = authors.split("[,;]|\\s+và\\s+|\\s+&\\s+")[0].trim();
            ms.setCorrespondingAuthor(firstAuthor.length() > 160 ? firstAuthor.substring(0, 160) : firstAuthor);
        }
        if (StringUtils.hasText(request.getAffiliation())) {
            ms.setAffiliation(request.getAffiliation().trim());
        }
        if (StringUtils.hasText(request.getField())) {
            ms.setField(request.getField().trim());
        }
        if (request.getAbstractVi() != null) {
            ms.setAbstractVi(request.getAbstractVi().trim());
        }
        if (request.getSimilarityPercent() != null && !isPi) {
            ms.setSimilarityPercent(request.getSimilarityPercent());
        }
        if (request.getRawManuscriptText() != null) {
            ms.setRawManuscriptText(request.getRawManuscriptText().trim());
        }
        boolean submittedRevision = false;
        if (StringUtils.hasText(request.getAuthorRevisionResponse())) {
            ms.setAuthorRevisionResponse(request.getAuthorRevisionResponse().trim());
            if (isPi && ms.getStep() == 8) {
                ms.setStep(9);
                ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
                submittedRevision = true;
            }
        }
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);
        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                submittedRevision
                        ? "Tác giả nộp bản thảo chỉnh sửa & giải trình phản biện (Vòng " + saved.effectiveReviewRound() + ")"
                        : "Cập nhật thông tin / nội dung bản thảo",
                submittedRevision
                        ? "Chuyển tự động sang Bước 9: Thẩm định sau sửa"
                        : (isPi ? "Tác giả bổ sung & lưu lại bản thảo" : "Chuyên viên Tạp chí Khoa học cập nhật hồ sơ bản thảo")
        );
        return JournalManuscriptResponse.from(saved, canSeeReviewerIdentity(current.getRole()));
    }

    private boolean isManuscriptOwnedBy(JournalManuscriptEntity ms, UserPrincipal current) {
        return current.getUsername().equalsIgnoreCase(ms.getOwnerUsername());
    }

    private boolean canSeeReviewerIdentity(UserRole role) {
        return role == UserRole.JOURNAL_SPECIALIST || role == UserRole.JOURNAL_MANAGER;
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReviewerResponse> listReviewers() {
        return reviewerRepository.findAllByDeletedFalseOrderByIdAsc().stream()
                .map(ReviewerResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public JournalManuscriptResponse createManuscript(CreateManuscriptRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        String code = nextUniqueManuscriptCode(manuscriptRepository);
        LocalDate today = LocalDate.now(VN_ZONE);
        String authors = request.getAuthors().trim();
        String firstAuthor = authors.split("[,;]|\\s+và\\s+|\\s+&\\s+")[0].trim();
        String corresponding = firstAuthor.length() > 160 ? firstAuthor.substring(0, 160) : firstAuthor;
        String field = StringUtils.hasText(request.getField()) ? request.getField().trim() : "Khoa học ứng dụng";
        String rawText = StringUtils.hasText(request.getRawManuscriptText())
                ? request.getRawManuscriptText().trim()
                : "TIÊU ĐỀ (VI): " + request.getTitleVi().trim()
                        + "\nTITLE (EN): " + (StringUtils.hasText(request.getTitleEn()) ? request.getTitleEn().trim() : "[Chưa cung cấp]")
                        + "\nTÁC GIẢ: " + authors + " (" + request.getAffiliation().trim() + ")";

        JournalManuscriptEntity ms = JournalManuscriptEntity.builder()
                .code(code)
                .titleVi(request.getTitleVi().trim())
                .titleEn(request.getTitleEn() == null ? "" : request.getTitleEn().trim())
                .authors(authors)
                .correspondingAuthor(corresponding)
                .ownerUsername(current.getUsername())
                .affiliation(request.getAffiliation().trim())
                .field(field)
                .step(1)
                .submittedDate(today)
                .stepUpdatedAt(today)
                .similarityPercent(null)
                .abstractVi(StringUtils.hasText(request.getAbstractVi()) ? request.getAbstractVi().trim() : request.getTitleVi().trim())
                .keywordsJson(JsonListUtil.toJson(
                        request.getKeywords() != null && !request.getKeywords().isEmpty()
                                ? request.getKeywords()
                                : List.of(field)))
                .rawManuscriptText(rawText)
                .assignedReviewersJson("[]")
                .syncedToProject(false)
                .build();

        JournalManuscriptEntity saved = manuscriptRepository.save(ms);
        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Tiếp nhận bản thảo bài báo mới.",
                "Đã lưu bản thảo ở Bước 1: Tiếp nhận bản thảo"
        );
        return JournalManuscriptResponse.from(saved, current.getRole() != UserRole.PI);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse updateStep(Long manuscriptId, UpdateManuscriptStepRequest request) {
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);

        int currentStep = ms.getStep();
        int targetStep = request.getNextStep();
        if (targetStep == currentStep) {
            return JournalManuscriptResponse.from(ms);
        }

        validateStepTransition(currentStep, targetStep);

        UserRole currentRole = SecurityUtils.currentUser().getRole();
        if (currentStep == 9 && targetStep == 10) {
            if (currentRole != UserRole.JOURNAL_MANAGER) {
                throw new AccessDeniedException("Chỉ Quản lý Tạp chí (Tổng Biên tập) mới có quyền phê duyệt Duyệt đăng số (Bước 10).");
            }
        } else if (currentStep >= 10 && targetStep >= 10) {
            if (currentRole != UserRole.JOURNAL_SPECIALIST && currentRole != UserRole.JOURNAL_MANAGER) {
                throw new AccessDeniedException("Không có quyền thao tác bước biên tập dàn trang.");
            }
        } else {
            if (currentRole != UserRole.JOURNAL_SPECIALIST) {
                throw new AccessDeniedException("Thao tác chuyển bước biên tập chi tiết hằng ngày thuộc phạm vi Chuyên viên Tạp chí Khoa học.");
            }
        }

        ms.setStep(targetStep);
        ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);

        String action = StringUtils.hasText(request.getNote())
                ? request.getNote().trim()
                : "Xác nhận chuyển từ Bước " + currentStep + " sang Bước " + targetStep;

        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Cập nhật trạng thái quy trình Tòa soạn sang Bước " + targetStep + ".",
                action
        );
        return JournalManuscriptResponse.from(saved);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse assignReviewer(Long manuscriptId, AssignReviewerRequest request) {
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);
        if (ms.getStep() >= 10) {
            throw new BusinessRuleException("Không thể phân công thêm phản biện cho bản thảo đã từ Bước 10 trở lên.");
        }
        ReviewerEntity reviewer = reviewerRepository.findByIdForUpdate(request.getReviewerId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên gia phản biện ID=" + request.getReviewerId()));

        CoiCheckerUtil.CoiResult coi = CoiCheckerUtil.evaluate(
                ms.getAuthors(), ms.getAffiliation(), reviewer.getName(), reviewer.getUnit(), reviewer.isInternalTvu()
        );
        if (coi.isHardBlock()) {
            throw new BusinessRuleException(coi.message());
        }
        if (coi.severity() == CoiCheckerUtil.CoiSeverity.HIGH_WARNING && !request.isAcknowledgeCoiWarning()) {
            throw new BusinessRuleException(
                    coi.message() + " Yêu cầu xác nhận lý do ngoại lệ (acknowledgeCoiWarning=true) trước khi mời."
            );
        }

        String label = reviewer.getName() + " (" + reviewer.getAffiliation() + ")";
        String exactPrefix = reviewer.getName().toLowerCase() + " (";
        List<String> assigned = new ArrayList<>(JsonListUtil.fromJson(ms.getAssignedReviewersJson()));
        if (assigned.stream().anyMatch(a -> a.equalsIgnoreCase(label)
                || a.equalsIgnoreCase(reviewer.getName())
                || a.toLowerCase().startsWith(exactPrefix))) {
            throw new BusinessRuleException("Chuyên gia " + reviewer.getName() + " đã được mời cho bản thảo này.");
        }

        assigned.add(label);
        ms.setAssignedReviewersJson(JsonListUtil.toJson(assigned));
        if (ms.getStep() < 5) {
            ms.setStep(5);
            ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
        }
        reviewer.setActiveReviews(reviewer.getActiveReviews() + 1);
        reviewerRepository.save(reviewer);
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);

        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Đối chiếu CSDL Chuyên gia & kiểm tra Xung đột lợi ích (COI: " + coi.severity().name() + ").",
                "Đã mời phản biện: " + label
        );
        return JournalManuscriptResponse.from(saved);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse unassignReviewer(Long manuscriptId, Long reviewerId) {
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);
        if (ms.getStep() >= 10) {
            throw new BusinessRuleException("Không thể gỡ chuyên gia phản biện ở Bước 10 trở lên.");
        }
        ReviewerEntity reviewer = reviewerRepository.findByIdForUpdate(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên gia phản biện ID=" + reviewerId));

        String exactPrefix = reviewer.getName().toLowerCase() + " (";
        List<String> assigned = new ArrayList<>(JsonListUtil.fromJson(ms.getAssignedReviewersJson()));
        boolean removed = assigned.removeIf(entry ->
                entry.equalsIgnoreCase(reviewer.getName()) || entry.toLowerCase().startsWith(exactPrefix));
        if (!removed) {
            throw new BusinessRuleException("Chuyên gia " + reviewer.getName() + " hiện không được phân công trên bản thảo này.");
        }

        ms.setAssignedReviewersJson(JsonListUtil.toJson(assigned));
        reviewer.setActiveReviews(Math.max(0, reviewer.getActiveReviews() - 1));
        reviewerRepository.save(reviewer);
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);

        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Cập nhật phân công phản biện",
                "Đã gỡ phản biện: " + reviewer.getName() + " (" + reviewer.getAffiliation() + ")"
        );
        return JournalManuscriptResponse.from(saved);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse saveReviewSynthesis(Long manuscriptId, ManuscriptReviewSynthesisRequest request) {
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);
        if (ms.getStep() >= 12) {
            throw new BusinessRuleException("Bản thảo đã xuất bản ở Bước 12, không thể cập nhật phiếu phản biện.");
        }
        String rec = request.getRecommendation().trim().toUpperCase();
        if (!List.of("ACCEPT", "MINOR_REVISION", "MAJOR_REVISION", "REJECT").contains(rec)) {
            throw new BusinessRuleException("Khuyến nghị phản biện không hợp lệ: " + request.getRecommendation());
        }

        // Scrub accidental reviewer name mentions to strictly preserve double-blind anonymity.
        String sanitizedSummary = request.getBlindedSummary().trim();
        for (String assignedEntry : JsonListUtil.fromJson(ms.getAssignedReviewersJson())) {
            String bareName = assignedEntry.contains(" (")
                    ? assignedEntry.substring(0, assignedEntry.indexOf(" (")).trim()
                    : assignedEntry.trim();
            if (bareName.length() >= 3) {
                sanitizedSummary = sanitizedSummary.replaceAll("(?i)" + java.util.regex.Pattern.quote(bareName), "[Phản biện ẩn danh]");
            }
        }

        ms.setReviewRecommendation(rec);
        ms.setBlindedReviewSummary(sanitizedSummary);
        if (request.isStartNextRound()) {
            ms.setReviewRound(ms.effectiveReviewRound() + 1);
            ms.setAuthorRevisionResponse(null);
        }
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);

        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Tổng hợp ý kiến phản biện ẩn danh (Vòng " + saved.effectiveReviewRound() + " · Khuyến nghị: " + rec + ")",
                "Đã lưu phiếu tổng hợp phản biện gửi tác giả"
        );
        return JournalManuscriptResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> getTimeline(Long manuscriptId) {
        UserPrincipal current = SecurityUtils.currentUser();
        boolean isPi = current.getRole() == UserRole.PI;
        boolean canSeeReviewers = canSeeReviewerIdentity(current.getRole());
        JournalManuscriptEntity ms = manuscriptRepository.findByIdAndDeletedFalse(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        if (isPi && !isManuscriptOwnedBy(ms, current)) {
            throw new AccessDeniedException("Tác giả chỉ được xem lịch sử bản thảo của chính mình.");
        }
        return auditLogRepository.findTimelineByRecordCode(ms.getCode()).stream()
                .map(entity -> {
                    AuditLogResponse res = AuditLogResponse.from(entity);
                    if (canSeeReviewers) {
                        return res;
                    }
                    String action = res.getHumanAction() == null ? "" : res.getHumanAction();
                    String summary = res.getAiProposalSummary() == null ? "" : res.getAiProposalSummary();
                    boolean mentionsReviewer = action.toLowerCase().contains("phản biện:")
                            || summary.toLowerCase().contains("coi:")
                            || summary.toLowerCase().contains("xung đột lợi ích");
                    if (!mentionsReviewer) {
                        return res;
                    }
                    return AuditLogResponse.builder()
                            .id(res.getId())
                            .timestamp(res.getTimestamp())
                            .occurredAtIso(res.getOccurredAtIso())
                            .module(res.getModule())
                            .recordCode(res.getRecordCode())
                            .aiProposalSummary("Cập nhật phân công phản biện kín (mù đôi)")
                            .humanAction("Tòa soạn điều phối chuyên gia phản biện ẩn danh")
                            .actor("Tòa soạn Tạp chí")
                            .actorUsername("editorial")
                            .requestId(res.getRequestId())
                            .build();
                })
                .toList();
    }

    @Override
    @Transactional
    public JournalManuscriptResponse publishAndSyncDoi(Long manuscriptId, PublishDoiRequest request) {
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);

        if (ms.getStep() < 10) {
            throw new BusinessRuleException(
                    "Chỉ được cấp DOI và đồng bộ Chiều 2 từ Bước 10 (Duyệt đăng số) trở lên (hiện tại: Bước " + ms.getStep() + ")."
            );
        }

        String normalizedDoi = request.getDoi().trim()
                .replaceFirst("(?i)^https?://(dx\\.)?doi\\.org/", "")
                .replaceFirst("(?i)^doi:\\s*", "")
                .trim();
        if (!normalizedDoi.matches("^10\\.\\d{4,9}/[-._;()/:A-Za-z0-9]+$")) {
            throw new BusinessRuleException("Mã DOI không đúng chuẩn quốc tế (10.xxxx/...): " + request.getDoi());
        }

        ResearchOutputEntity existingOutput = outputRepository.findBySourceManuscriptIdAndDeletedFalse(ms.getId()).orElse(null);
        if (existingOutput != null && existingOutput.getStatus() == OutputStatus.DA_THAM_DINH) {
            throw new BusinessRuleException("Sản phẩm QĐ 287 của bản thảo này đã được thẩm định đạt, không thể ghi đè thông tin DOI.");
        }

        boolean transitioningToPublished = ms.getStep() < 12;
        ms.setStep(12);
        ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
        ms.setDoi(normalizedDoi);
        ms.setVolumeIssue(request.getVolumeIssue().trim());
        ms.setPublicationYear(request.getPublicationYear());
        ms.setSyncedToProject(true);
        JournalManuscriptEntity savedMs = manuscriptRepository.save(ms);
        if (transitioningToPublished) {
            releaseAssignedReviewers(savedMs);
        }

        if (StringUtils.hasText(ms.getLinkedProjectCode())) {
            projectRepository.findByCodeForUpdate(ms.getLinkedProjectCode())
                    .ifPresent(project -> {
                        project.setPublishedDoi(normalizedDoi);
                        project.setPublishedCitation(
                                ms.getCorrespondingAuthor() + " (" + request.getPublicationYear()
                                        + "), Tạp chí KH ĐH Trưng Vương, " + request.getVolumeIssue().trim() + "."
                        );
                        project.getChecklistItems().stream()
                                .filter(item -> "c7".equalsIgnoreCase(item.getItemCode()))
                                .findFirst()
                                .ifPresent(item -> {
                                    item.setStatus(ChecklistStatus.DAT);
                                    item.setNote("Đã đồng bộ minh chứng xuất bản DOI " + normalizedDoi + " từ " + ms.getCode() + ".");
                                });
                        boolean allOtherPassed = project.getChecklistItems().stream()
                                .allMatch(item -> item.getStatus() == ChecklistStatus.DAT);
                        if (allOtherPassed) {
                            project.setStage(Qd402Stage.LUU_TRU);
                        } else if (project.getStage().getOrder() < Qd402Stage.HOAN_THIEN.getOrder()) {
                            project.setStage(Qd402Stage.HOAN_THIEN);
                        }
                        projectRepository.save(project);
                    });
        }

        int authorCount = Qd287CalculatorUtil.countAuthors(ms.getAuthors());
        Qd287Category category = Qd287Category.TVU_JOURNAL;
        BigDecimal convertedHours = Qd287CalculatorUtil.calculateHours(category, authorCount, AuthorRole.LEAD);
        String resolvedLecturerCode = resolveLecturerCode(ms.getOwnerUsername(), ms.getCorrespondingAuthor(), ms.getCode());
        String unit = ms.getAffiliation().contains(",")
                ? ms.getAffiliation().split(",")[0].trim()
                : ms.getAffiliation().trim();

        ResearchOutputEntity output = existingOutput != null
                ? existingOutput
                : ResearchOutputEntity.builder()
                        .sourceManuscriptId(ms.getId())
                        .ownerUsername(ms.getOwnerUsername())
                        .status(OutputStatus.CHO_THAM_DINH)
                        .build();

        output.setLecturerName(ms.getCorrespondingAuthor());
        output.setLecturerCode(resolvedLecturerCode);
        output.setUnit(unit);
        output.setTitle(ms.getTitleVi());
        output.setCategory(category);
        output.setBaseHours(category.getBaseHours());
        output.setTotalAuthors(authorCount);
        output.setAuthorRole(AuthorRole.LEAD);
        output.setConvertedHours(convertedHours);
        output.setPublicationYear(request.getPublicationYear());
        output.setEvidenceCode("DOI: " + normalizedDoi);
        output.setHemisSheet(HemisSheet.BBKH);
        output.setSourceOrigin("Liên thông Tạp chí (Chiều 2)");
        if (output.getStatus() == null) {
            output.setStatus(OutputStatus.CHO_THAM_DINH);
        }
        outputRepository.save(output);

        auditService.record(
                "Tạp chí 12 bước",
                savedMs.getCode(),
                "Cấp DOI " + normalizedDoi + " và đồng bộ Chiều 2 về "
                        + (StringUtils.hasText(ms.getLinkedProjectCode()) ? ms.getLinkedProjectCode() : "Kho NCKH")
                        + " & Sheet BBKH HEMIS (trạng thái Chờ thẩm định QĐ 287).",
                "Xác nhận xuất bản Bước 12 & Đồng bộ dữ liệu 2 chiều"
        );
        return JournalManuscriptResponse.from(savedMs);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse rejectManuscript(Long manuscriptId, CloseRecordRequest request) {
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);
        if (ms.getStep() >= 12) {
            throw new BusinessRuleException("Bản thảo " + ms.getCode() + " đã xuất bản ở Bước 12, không thể từ chối đăng.");
        }
        String reason = request.getReason().trim();
        ms.setLifecycleStatus(RecordLifecycleStatus.REJECTED);
        ms.setClosureReason(reason);
        ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);
        releaseAssignedReviewers(saved);
        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Từ chối đăng bản thảo tại Bước " + saved.getStep(),
                reason
        );
        return JournalManuscriptResponse.from(saved);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse withdrawManuscript(Long manuscriptId, CloseRecordRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        boolean isPi = current.getRole() == UserRole.PI;
        if (!isPi && current.getRole() != UserRole.JOURNAL_MANAGER) {
            throw new AccessDeniedException("Chỉ Tác giả hoặc Quản lý Tạp chí (Tổng Biên tập) mới có quyền rút bản thảo Tạp chí.");
        }
        JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(manuscriptId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + manuscriptId));
        ensureManuscriptActive(ms);
        if (ms.getStep() >= 12) {
            throw new BusinessRuleException("Bản thảo " + ms.getCode() + " đã xuất bản ở Bước 12, không thể rút bài.");
        }
        if (isPi) {
            if (!isManuscriptOwnedBy(ms, current)) {
                throw new AccessDeniedException("Tác giả chỉ được rút bản thảo do chính mình nộp.");
            }
            if (ms.getStep() >= 10) {
                throw new BusinessRuleException("Bản thảo đã từ Bước 10 (Duyệt đăng số) trở lên, tác giả không thể tự rút bài.");
            }
        }
        String reason = request.getReason().trim();
        ms.setLifecycleStatus(RecordLifecycleStatus.WITHDRAWN);
        ms.setClosureReason(reason);
        ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
        JournalManuscriptEntity saved = manuscriptRepository.save(ms);
        releaseAssignedReviewers(saved);
        auditService.record(
                "Tạp chí 12 bước",
                saved.getCode(),
                "Rút bản thảo bài báo tại Bước " + saved.getStep(),
                reason
        );
        return JournalManuscriptResponse.from(saved, !isPi);
    }

    @Override
    @Transactional
    public ReviewerResponse createReviewer(UpsertReviewerRequest request) {
        ReviewerEntity entity = ReviewerEntity.builder()
                .name(request.getName().trim())
                .academicTitle(request.getAcademicTitle().trim())
                .affiliation(request.getAffiliation().trim())
                .internalTvu(request.isInternalTvu())
                .unit(request.getUnit().trim())
                .narrowSpecialtiesJson(JsonListUtil.toJson(sanitizeList(request.getNarrowSpecialties())))
                .keywordsJson(JsonListUtil.toJson(sanitizeList(request.getKeywords())))
                .activeReviews(0)
                .build();
        ReviewerEntity saved = reviewerRepository.save(entity);
        auditService.record(
                "Tạp chí 12 bước",
                "RV-" + saved.getId(),
                "Thêm chuyên gia phản biện vào danh mục Tòa soạn",
                saved.getName() + " (" + saved.getAffiliation() + ")"
        );
        return ReviewerResponse.from(saved);
    }

    @Override
    @Transactional
    public ReviewerResponse updateReviewer(Long reviewerId, UpsertReviewerRequest request) {
        ReviewerEntity entity = reviewerRepository.findByIdForUpdate(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên gia phản biện ID=" + reviewerId));
        entity.setName(request.getName().trim());
        entity.setAcademicTitle(request.getAcademicTitle().trim());
        entity.setAffiliation(request.getAffiliation().trim());
        entity.setInternalTvu(request.isInternalTvu());
        entity.setUnit(request.getUnit().trim());
        entity.setNarrowSpecialtiesJson(JsonListUtil.toJson(sanitizeList(request.getNarrowSpecialties())));
        entity.setKeywordsJson(JsonListUtil.toJson(sanitizeList(request.getKeywords())));
        ReviewerEntity saved = reviewerRepository.save(entity);
        auditService.record(
                "Tạp chí 12 bước",
                "RV-" + saved.getId(),
                "Cập nhật thông tin chuyên gia phản biện",
                saved.getName() + " (" + saved.getAffiliation() + ")"
        );
        return ReviewerResponse.from(saved);
    }

    @Override
    @Transactional
    public void deleteReviewer(Long reviewerId) {
        ReviewerEntity reviewer = reviewerRepository.findByIdForUpdate(reviewerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên gia phản biện ID=" + reviewerId));
        String exactPrefix = reviewer.getName().toLowerCase() + " (";
        boolean inUse = manuscriptRepository.findAllByDeletedFalseOrderByIdDesc().stream()
                .flatMap(ms -> JsonListUtil.fromJson(ms.getAssignedReviewersJson()).stream())
                .anyMatch(entry -> entry.equalsIgnoreCase(reviewer.getName())
                        || entry.toLowerCase().startsWith(exactPrefix));
        if (inUse) {
            throw new BusinessRuleException(
                    "Không thể xóa chuyên gia \"" + reviewer.getName() + "\" vì đang có lịch sử phân công phản biện trên bản thảo."
            );
        }
        reviewer.setDeleted(true);
        reviewer.setActive(false);
        reviewerRepository.save(reviewer);
        auditService.record(
                "Tạp chí 12 bước",
                "RV-" + reviewer.getId(),
                "Xóa chuyên gia khỏi danh mục phản biện",
                reviewer.getName() + " (" + reviewer.getAffiliation() + ")"
        );
    }

    private void ensureManuscriptActive(JournalManuscriptEntity ms) {
        RecordLifecycleStatus status = ms.effectiveLifecycleStatus();
        if (status != RecordLifecycleStatus.ACTIVE) {
            throw new BusinessRuleException(
                    "Bản thảo " + ms.getCode() + " đã kết thúc với trạng thái \"" + status.getLabel() + "\", không thể chỉnh sửa hay xử lý tiếp."
            );
        }
    }

    private List<String> sanitizeList(List<String> input) {
        if (input == null) {
            return List.of();
        }
        return input.stream()
                .filter(StringUtils::hasText)
                .map(String::trim)
                .distinct()
                .toList();
    }

    private void validateStepTransition(int current, int target) {
        if (current == 12) {
            throw new BusinessRuleException("Bản thảo đã xuất bản ở Bước 12, không thể chuyển hoặc lùi bước.");
        }
        if (target == current + 1) {
            return;
        }
        if (target == current - 1) {
            return;
        }
        if ((current == 7 || current == 9) && target == 8) {
            return;
        }
        throw new BusinessRuleException(
                "Không được nhảy cóc quy trình Tòa soạn từ Bước " + current + " sang Bước " + target
                        + ". Chỉ cho phép tiến 1 bước hoặc lùi về bước chỉnh sửa."
        );
    }

    private void releaseAssignedReviewers(JournalManuscriptEntity ms) {
        List<String> assigned = JsonListUtil.fromJson(ms.getAssignedReviewersJson());
        if (assigned.isEmpty()) {
            return;
        }
        List<ReviewerEntity> allReviewers = reviewerRepository.findAllByDeletedFalseOrderByIdAsc();
        for (ReviewerEntity reviewer : allReviewers) {
            String exactPrefix = reviewer.getName().toLowerCase() + " (";
            boolean matched = assigned.stream().anyMatch(entry ->
                    entry.equalsIgnoreCase(reviewer.getName()) || entry.toLowerCase().startsWith(exactPrefix));
            if (matched && reviewer.getActiveReviews() > 0) {
                reviewer.setActiveReviews(reviewer.getActiveReviews() - 1);
                reviewerRepository.save(reviewer);
            }
        }
    }

    private String resolveLecturerCode(String ownerUsername, String correspondingAuthor, String manuscriptCode) {
        if (StringUtils.hasText(ownerUsername)) {
            var byOwner = userRepository.findByUsernameIgnoreCaseAndDeletedFalse(ownerUsername)
                    .map(UserEntity::getLecturerCode)
                    .filter(StringUtils::hasText);
            if (byOwner.isPresent()) {
                return byOwner.get();
            }
        }
        return userRepository.findFirstByFullNameIgnoreCaseAndDeletedFalse(correspondingAuthor)
                .map(UserEntity::getLecturerCode)
                .orElseGet(() -> {
                    String normalized = CoiCheckerUtil.normalizePersonName(correspondingAuthor);
                    return userRepository.findAllByDeletedFalseOrderByIdAsc().stream()
                            .filter(u -> CoiCheckerUtil.normalizePersonName(u.getFullName()).equals(normalized))
                            .map(UserEntity::getLecturerCode)
                            .findFirst()
                            .orElse("GV-EXT-" + manuscriptCode.substring(Math.max(0, manuscriptCode.length() - 3)));
                });
    }

    static String nextUniqueManuscriptCode(JournalManuscriptRepository repository) {
        int year = LocalDate.now(VN_ZONE).getYear();
        long seq = 20 + repository.count();
        String code = String.format("MS-%d-%03d", year, seq);
        while (repository.existsByCodeIgnoreCase(code)) {
            seq++;
            code = String.format("MS-%d-%03d", year, seq);
        }
        return code;
    }
}
