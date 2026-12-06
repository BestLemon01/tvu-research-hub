package com.tvu.research.service.impl;

import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateProjectRequest;
import com.tvu.research.dto.request.ExtensionDecisionRequest;
import com.tvu.research.dto.request.ExtensionRequestDto;
import com.tvu.research.dto.request.ProjectDecisionRequest;
import com.tvu.research.dto.request.UpdateChecklistItemRequest;
import com.tvu.research.dto.request.UpdateProjectRequest;
import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ResearchProjectResponse;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ProjectChecklistItemEntity;
import com.tvu.research.entity.ResearchOutputEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.UserEntity;
import com.tvu.research.entity.enums.AuthorRole;
import com.tvu.research.entity.enums.ChecklistStatus;
import com.tvu.research.entity.enums.HemisSheet;
import com.tvu.research.entity.enums.OutputStatus;
import com.tvu.research.entity.enums.Qd287Category;
import com.tvu.research.entity.enums.Qd402Stage;
import com.tvu.research.entity.enums.RecordLifecycleStatus;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.AuditLogRepository;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchOutputRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.repository.UserRepository;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAuditService;
import com.tvu.research.service.IProjectService;
import com.tvu.research.util.JsonListUtil;
import com.tvu.research.util.Qd287CalculatorUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProjectServiceImpl implements IProjectService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final ResearchProjectRepository projectRepository;
    private final JournalManuscriptRepository manuscriptRepository;
    private final ResearchOutputRepository outputRepository;
    private final UserRepository userRepository;
    private final AuditLogRepository auditLogRepository;
    private final IAuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<ResearchProjectResponse> listProjects(boolean mineOnly) {
        UserPrincipal current = SecurityUtils.currentUser();
        boolean restrictToOwner = mineOnly || current.getRole() == UserRole.PI;
        List<ResearchProjectEntity> list = restrictToOwner
                ? projectRepository.findAllByOwnerUsernameIgnoreCaseAndDeletedFalseOrderByIdDesc(current.getUsername())
                : projectRepository.findAllByDeletedFalseOrderByIdDesc();
        return list.stream().map(ResearchProjectResponse::from).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ResearchProjectResponse getProject(Long id) {
        UserPrincipal current = SecurityUtils.currentUser();
        ResearchProjectEntity entity = projectRepository.findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + id));
        if (current.getRole() == UserRole.PI && !isOwnedBy(entity, current)) {
            throw new AccessDeniedException("Chủ nhiệm đề tài chỉ được xem hồ sơ đề tài của chính mình.");
        }
        return ResearchProjectResponse.from(entity);
    }

    @Override
    @Transactional
    public ResearchProjectResponse updateProject(Long projectId, UpdateProjectRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);
        if (current.getRole() == UserRole.PI) {
            if (!isOwnedBy(project, current)) {
                throw new AccessDeniedException("Bạn chỉ được chỉnh sửa đề tài do chính mình làm chủ nhiệm.");
            }
            if (project.getStage() == Qd402Stage.NGHIEM_THU || project.getStage() == Qd402Stage.LUU_TRU) {
                throw new BusinessRuleException("Đề tài đã ở giai đoạn " + project.getStage().getLabel() + ", chủ nhiệm không thể tự chỉnh sửa.");
            }
            if (request.getBudgetMillions() != null && project.getStage() != Qd402Stage.TIEP_NHAN) {
                throw new BusinessRuleException("Không thể tự thay đổi kinh phí đề tài sau giai đoạn Tiếp nhận.");
            }
        }
        if (StringUtils.hasText(request.getTitle())) {
            project.setTitle(request.getTitle().trim());
        }
        if (StringUtils.hasText(request.getField())) {
            project.setField(request.getField().trim());
        }
        if (request.getBudgetMillions() != null) {
            project.setBudgetMillions(request.getBudgetMillions());
        }
        if (request.getDeadlineDate() != null && current.getRole() != UserRole.PI) {
            if (request.getDeadlineDate().isBefore(project.getStartDate())) {
                throw new BusinessRuleException("Hạn mốc hoàn thành không được nhỏ hơn ngày bắt đầu.");
            }
            project.setDeadlineDate(request.getDeadlineDate());
        }
        if (request.getRawDossierText() != null) {
            project.setRawDossierText(request.getRawDossierText().trim());
        }
        ResearchProjectEntity saved = projectRepository.save(project);
        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Cập nhật nội dung thuyết minh / hồ sơ đề tài",
                current.getRole() == UserRole.PI
                        ? "Chủ nhiệm đề tài bổ sung & lưu lại thuyết minh hồ sơ"
                        : "Chuyên viên Phòng KH,CN&ĐMST cập nhật thông tin hồ sơ đề tài"
        );
        return ResearchProjectResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchProjectResponse updateChecklistItem(Long projectId, String itemCode, UpdateChecklistItemRequest request) {
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);
        ProjectChecklistItemEntity target = project.getChecklistItems().stream()
                .filter(i -> i.getItemCode().equalsIgnoreCase(itemCode))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mục hồ sơ " + itemCode));

        ChecklistStatus nextStatus;
        try {
            nextStatus = ChecklistStatus.fromInput(request.getStatus());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException(ex.getMessage());
        }
        target.setStatus(nextStatus);
        if (request.getNote() != null) {
            target.setNote(request.getNote().trim());
        }
        ResearchProjectEntity saved = projectRepository.save(project);
        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Cập nhật checklist [" + target.getLabel() + "] -> " + nextStatus.getLabel(),
                "Cán bộ NCKH xác nhận trạng thái thành phần hồ sơ QĐ 402"
        );
        return ResearchProjectResponse.from(saved);
    }

    private boolean isOwnedBy(ResearchProjectEntity project, UserPrincipal current) {
        return current.getUsername().equalsIgnoreCase(project.getOwnerUsername());
    }

    @Override
    @Transactional
    public ResearchProjectResponse createProject(CreateProjectRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        String code = generateUniqueProjectCode();
        LocalDate start = request.getStartDate() != null ? request.getStartDate() : LocalDate.now(VN_ZONE);
        LocalDate deadline = request.getDeadlineDate() != null ? request.getDeadlineDate() : start.plusDays(30);
        if (deadline.isBefore(start)) {
            throw new BusinessRuleException("Hạn mốc hoàn thành không được nhỏ hơn ngày bắt đầu.");
        }

        String piName = current.getRole() == UserRole.PI
                ? current.getFullName()
                : request.getPrincipalInvestigator().trim();
        String unit = current.getRole() == UserRole.PI
                ? current.getUnit()
                : request.getUnit().trim();
        String field = StringUtils.hasText(request.getField()) ? request.getField().trim() : "Khoa học ứng dụng";
        String rawDossier = StringUtils.hasText(request.getRawDossierText())
                ? request.getRawDossierText().trim()
                : "HỒ SƠ ĐĂNG KÝ ĐỀ TÀI " + code + "\nTên đề tài: " + request.getTitle().trim()
                        + "\nChủ nhiệm: " + piName + " (" + unit + ")"
                        + "\nTổng kinh phí đề xuất: " + request.getBudgetMillions() + " triệu VNĐ.";

        ResearchProjectEntity project = ResearchProjectEntity.builder()
                .code(code)
                .title(request.getTitle().trim())
                .principalInvestigator(piName)
                .ownerUsername(current.getUsername())
                .unit(unit)
                .field(field)
                .stage(Qd402Stage.TIEP_NHAN)
                .startDate(start)
                .deadlineDate(deadline)
                .budgetMillions(request.getBudgetMillions())
                .expectedOutputsJson(JsonListUtil.toJson(
                        request.getExpectedOutputs() != null && !request.getExpectedOutputs().isEmpty()
                                ? request.getExpectedOutputs()
                                : List.of("01 Báo cáo tổng kết", "01 Bài báo Tạp chí KH ĐH Trưng Vương")))
                .abstractText(StringUtils.hasText(request.getAbstractText()) ? request.getAbstractText().trim() : request.getTitle().trim())
                .keywordsJson(JsonListUtil.toJson(
                        request.getKeywords() != null && !request.getKeywords().isEmpty()
                                ? request.getKeywords()
                                : List.of(field, "ĐH Trưng Vương")))
                .rawDossierText(rawDossier)
                .build();

        addDefaultChecklist(project);
        ResearchProjectEntity saved = projectRepository.save(project);

        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Tiếp nhận hồ sơ đăng ký đề tài mới vào hệ thống.",
                "Đã tạo hồ sơ ở giai đoạn Tiếp nhận"
        );
        log.info("Created project {} by {}", saved.getCode(), current.getUsername());
        return ResearchProjectResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchProjectResponse advanceStage(Long projectId, String note) {
        ProjectDecisionRequest req = new ProjectDecisionRequest();
        req.setNote(note);
        return advanceStage(projectId, req);
    }

    @Override
    @Transactional
    public ResearchProjectResponse advanceStage(Long projectId, ProjectDecisionRequest request) {
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);

        Qd402Stage currentStage = project.getStage();
        Qd402Stage nextStage = currentStage.nextStage()
                .orElseThrow(() -> new BusinessRuleException("Đề tài " + project.getCode() + " đã ở giai đoạn cuối (Lưu trữ)."));

        if (nextStage == Qd402Stage.NGHIEM_THU) {
            boolean hasCoreFailures = project.getChecklistItems().stream()
                    .filter(i -> !"c7".equalsIgnoreCase(i.getItemCode()))
                    .anyMatch(i -> i.getStatus() == ChecklistStatus.CHUA_DAT);
            if (hasCoreFailures) {
                throw new BusinessRuleException(
                        "Không thể chuyển sang Nghiệm thu khi còn thành phần hồ sơ QĐ 402 (mục 1–6) ở trạng thái Chưa đạt."
                );
            }
            if (request != null && StringUtils.hasText(request.getAcceptanceGrade())) {
                project.setAcceptanceGrade(request.getAcceptanceGrade().trim());
            } else if (!StringUtils.hasText(project.getAcceptanceGrade())) {
                project.setAcceptanceGrade("Đạt");
            }
            if (request != null && StringUtils.hasText(request.getCouncilDecisionCode())) {
                project.setCouncilDecisionCode(request.getCouncilDecisionCode().trim());
            }
        }

        if (nextStage == Qd402Stage.LUU_TRU) {
            boolean allPassed = project.getChecklistItems().stream()
                    .allMatch(i -> i.getStatus() == ChecklistStatus.DAT);
            if (!allPassed) {
                throw new BusinessRuleException(
                        "Cần hoàn tất Đạt cả 07 thành phần hồ sơ QĐ 402 trước khi chuyển sang Lưu trữ."
                );
            }
        }

        String note = request != null ? request.getNote() : null;
        String effectiveNote = StringUtils.hasText(note)
                ? note.trim()
                : "Phê duyệt chuyển sang giai đoạn " + nextStage.getLabel() + ".";

        project.setStage(nextStage);
        project.setHumanApprovalNote(effectiveNote);
        ResearchProjectEntity saved = projectRepository.save(project);

        if (nextStage == Qd402Stage.NGHIEM_THU || nextStage == Qd402Stage.LUU_TRU) {
            syncProjectToSheetNv(saved);
        }

        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Phê duyệt chuyển giai đoạn từ \"" + currentStage.getLabel() + "\" sang \"" + nextStage.getLabel() + "\""
                        + (StringUtils.hasText(saved.getAcceptanceGrade()) && nextStage == Qd402Stage.NGHIEM_THU
                        ? " (Xếp loại: " + saved.getAcceptanceGrade() + ")" : "") + ".",
                effectiveNote
        );
        return ResearchProjectResponse.from(saved);
    }

    private void syncProjectToSheetNv(ResearchProjectEntity project) {
        ResearchOutputEntity existing = outputRepository.findBySourceProjectIdAndDeletedFalse(project.getId()).orElse(null);
        if (existing != null && existing.getStatus() == OutputStatus.DA_THAM_DINH) {
            return;
        }
        String lecturerCode = userRepository.findByUsernameIgnoreCaseAndDeletedFalse(project.getOwnerUsername())
                .map(UserEntity::getLecturerCode)
                .filter(StringUtils::hasText)
                .orElse("GV-TVU-" + project.getCode().substring(Math.max(0, project.getCode().length() - 2)));
        Qd287Category category = Qd287Category.UNIVERSITY_PROJECT;
        ResearchOutputEntity output = existing != null
                ? existing
                : ResearchOutputEntity.builder()
                        .sourceProjectId(project.getId())
                        .ownerUsername(project.getOwnerUsername())
                        .status(OutputStatus.CHO_THAM_DINH)
                        .build();
        output.setLecturerName(project.getPrincipalInvestigator());
        output.setLecturerCode(lecturerCode);
        output.setUnit(project.getUnit());
        output.setTitle(project.getTitle());
        output.setCategory(category);
        output.setBaseHours(category.getBaseHours());
        output.setTotalAuthors(1);
        output.setAuthorRole(AuthorRole.LEAD);
        output.setConvertedHours(Qd287CalculatorUtil.calculateHours(category, 1, AuthorRole.LEAD));
        output.setPublicationYear(LocalDate.now(VN_ZONE).getYear());
        output.setEvidenceCode(StringUtils.hasText(project.getCouncilDecisionCode())
                ? project.getCouncilDecisionCode()
                : "Nghiệm thu " + project.getCode() + (StringUtils.hasText(project.getAcceptanceGrade()) ? " (" + project.getAcceptanceGrade() + ")" : ""));
        output.setHemisSheet(HemisSheet.NV);
        output.setSourceOrigin("Đề tài QĐ 402");
        if (output.getStatus() == null) {
            output.setStatus(OutputStatus.CHO_THAM_DINH);
        }
        outputRepository.save(output);
    }

    @Override
    @Transactional
    public ResearchProjectResponse requestExtension(Long projectId, ExtensionRequestDto request) {
        UserPrincipal current = SecurityUtils.currentUser();
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);
        if (project.getStage() == Qd402Stage.LUU_TRU) {
            throw new BusinessRuleException("Đề tài đã hoàn tất Lưu trữ, không thể xin gia hạn.");
        }
        if (current.getRole() == UserRole.PI && !isOwnedBy(project, current)) {
            throw new AccessDeniedException("Chủ nhiệm đề tài chỉ được xin gia hạn cho đề tài của chính mình.");
        }
        if (!request.getRequestedDeadlineDate().isAfter(project.getDeadlineDate())) {
            throw new BusinessRuleException("Ngày đề xuất gia hạn phải lớn hơn hạn mốc hiện tại (" + project.getDeadlineDate() + ").");
        }
        project.setExtensionRequestedDate(request.getRequestedDeadlineDate());
        project.setExtensionReason(request.getReason().trim());
        project.setExtensionStatus("PENDING");
        ResearchProjectEntity saved = projectRepository.save(project);
        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Đề nghị gia hạn thời gian thực hiện đến " + request.getRequestedDeadlineDate(),
                request.getReason().trim()
        );
        return ResearchProjectResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchProjectResponse decideExtension(Long projectId, ExtensionDecisionRequest request) {
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);
        if (!"PENDING".equalsIgnoreCase(project.effectiveExtensionStatus()) || project.getExtensionRequestedDate() == null) {
            throw new BusinessRuleException("Đề tài " + project.getCode() + " không có đề nghị gia hạn nào đang chờ duyệt.");
        }
        LocalDate requestedDate = project.getExtensionRequestedDate();
        String decisionNote = StringUtils.hasText(request.getNote())
                ? request.getNote().trim()
                : (request.isApprove() ? "Chấp thuận gia hạn hạn mốc đến " + requestedDate : "Không chấp thuận đề nghị gia hạn.");
        if (request.isApprove()) {
            project.setDeadlineDate(requestedDate);
            project.setExtensionCount(project.effectiveExtensionCount() + 1);
            project.setExtensionStatus("APPROVED");
        } else {
            project.setExtensionStatus("REJECTED");
        }
        project.setExtensionRequestedDate(null);
        project.setHumanApprovalNote(decisionNote);
        ResearchProjectEntity saved = projectRepository.save(project);
        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                request.isApprove()
                        ? "Phê duyệt gia hạn hạn mốc đề tài đến " + requestedDate
                        : "Từ chối đề nghị gia hạn đề tài",
                decisionNote
        );
        return ResearchProjectResponse.from(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<AuditLogResponse> getTimeline(Long projectId) {
        ResearchProjectResponse project = getProject(projectId);
        return auditLogRepository.findTimelineByRecordCode(project.getCode()).stream()
                .map(AuditLogResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public ResearchProjectResponse requestRevision(Long projectId, String note) {
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);

        String effectiveNote = StringUtils.hasText(note)
                ? note.trim()
                : "Yêu cầu bổ sung hoàn thiện hồ sơ theo Mẫu TMP-04.";

        project.setHumanApprovalNote(effectiveNote);
        ResearchProjectEntity saved = projectRepository.save(project);

        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Dự thảo Thông báo yêu cầu bổ sung hồ sơ (Mẫu TMP-04).",
                effectiveNote
        );
        return ResearchProjectResponse.from(saved);
    }

    @Override
    @Transactional
    public JournalManuscriptResponse syncProjectToJournal(Long projectId) {
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);

        if (!project.getStage().isEligibleForJournalSync()) {
            throw new BusinessRuleException(
                    "Liên thông Chiều 1 chỉ được phép từ giai đoạn Nghiệm thu trở lên (hiện tại: " + project.getStage().getLabel() + ")."
            );
        }
        if (project.getLinkedManuscriptId() != null
                || manuscriptRepository.existsByLinkedProjectCodeIgnoreCaseAndDeletedFalse(project.getCode())) {
            throw new BusinessRuleException("Đề tài " + project.getCode() + " đã được liên thông sang Tạp chí trước đó.");
        }

        String msCode = JournalServiceImpl.nextUniqueManuscriptCode(manuscriptRepository);
        LocalDate today = LocalDate.now(VN_ZONE);
        String rawMs = "BẢN THẢO LIÊN THÔNG TỪ ĐỀ TÀI " + project.getCode() + " (CHIỀU 1)\n"
                + "TIÊU ĐỀ (VI): " + project.getTitle() + "\n"
                + "TÁC GIẢ: " + project.getPrincipalInvestigator() + " (" + project.getUnit() + ")\n"
                + "TÓM TẮT: " + project.getAbstractText() + "\n"
                + "TỪ KHÓA: " + String.join(", ", JsonListUtil.fromJson(project.getKeywordsJson())) + "\n"
                + "[Lưu ý: Cần bổ sung Tiêu đề tiếng Anh, Abstract tiếng Anh và cấu trúc đầy đủ trước khi gửi phản biện].";

        JournalManuscriptEntity manuscript = JournalManuscriptEntity.builder()
                .code(msCode)
                .titleVi(project.getTitle())
                .titleEn("")
                .authors(project.getPrincipalInvestigator())
                .correspondingAuthor(project.getPrincipalInvestigator())
                .ownerUsername(project.getOwnerUsername())
                .affiliation(project.getUnit() + ", Trường Đại học Trưng Vương")
                .field(project.getField())
                .step(1)
                .submittedDate(today)
                .stepUpdatedAt(today)
                .similarityPercent(null)
                .abstractVi(project.getAbstractText())
                .keywordsJson(project.getKeywordsJson())
                .rawManuscriptText(rawMs)
                .assignedReviewersJson("[]")
                .linkedProjectCode(project.getCode())
                .syncedToProject(false)
                .build();

        JournalManuscriptEntity savedMs = manuscriptRepository.save(manuscript);
        project.setLinkedManuscriptId(savedMs.getId());
        projectRepository.save(project);

        auditService.record(
                "Tạp chí 12 bước",
                project.getCode() + " -> " + savedMs.getCode(),
                "Liên thông Chiều 1: Chuyển metadata đề tài nghiệm thu sang bản thảo Tạp chí.",
                "Đã tạo bản thảo " + savedMs.getCode() + " ở Bước 1"
        );
        return JournalManuscriptResponse.from(savedMs);
    }

    @Override
    @Transactional
    public ResearchProjectResponse rejectProject(Long projectId, CloseRecordRequest request) {
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);
        if (project.getStage() == Qd402Stage.LUU_TRU) {
            throw new BusinessRuleException("Đề tài " + project.getCode() + " đã hoàn tất Lưu trữ, không thể từ chối.");
        }
        String reason = request.getReason().trim();
        project.setLifecycleStatus(RecordLifecycleStatus.REJECTED);
        project.setClosureReason(reason);
        project.setHumanApprovalNote("Từ chối / Không đạt: " + reason);
        ResearchProjectEntity saved = projectRepository.save(project);
        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Từ chối / Không đạt hồ sơ đề tài tại giai đoạn " + saved.getStage().getLabel(),
                reason
        );
        return ResearchProjectResponse.from(saved);
    }

    @Override
    @Transactional
    public ResearchProjectResponse withdrawProject(Long projectId, CloseRecordRequest request) {
        UserPrincipal current = SecurityUtils.currentUser();
        if (current.getRole() != UserRole.PI && current.getRole() != UserRole.RESEARCH_MANAGER) {
            throw new AccessDeniedException("Chỉ Chủ nhiệm đề tài hoặc Quản lý KH&CN (Trưởng phòng) mới có quyền rút hồ sơ đề tài.");
        }
        ResearchProjectEntity project = projectRepository.findByIdForUpdate(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + projectId));
        ensureProjectActive(project);
        if (project.getStage() == Qd402Stage.LUU_TRU) {
            throw new BusinessRuleException("Đề tài " + project.getCode() + " đã Lưu trữ, không thể rút hồ sơ.");
        }
        if (current.getRole() == UserRole.PI) {
            if (!isOwnedBy(project, current)) {
                throw new AccessDeniedException("Chủ nhiệm đề tài chỉ được rút hồ sơ của chính mình.");
            }
            if (project.getStage().getOrder() >= Qd402Stage.NGHIEM_THU.getOrder()) {
                throw new BusinessRuleException("Đề tài đã bước vào giai đoạn Nghiệm thu trở lên, chủ nhiệm không thể tự rút hồ sơ.");
            }
        }
        String reason = request.getReason().trim();
        project.setLifecycleStatus(RecordLifecycleStatus.WITHDRAWN);
        project.setClosureReason(reason);
        project.setHumanApprovalNote("Đã rút hồ sơ: " + reason);
        ResearchProjectEntity saved = projectRepository.save(project);
        auditService.record(
                "Đề tài QĐ 402",
                saved.getCode(),
                "Rút hồ sơ đề tài tại giai đoạn " + saved.getStage().getLabel(),
                reason
        );
        return ResearchProjectResponse.from(saved);
    }

    private void ensureProjectActive(ResearchProjectEntity project) {
        RecordLifecycleStatus status = project.effectiveLifecycleStatus();
        if (status != RecordLifecycleStatus.ACTIVE) {
            throw new BusinessRuleException(
                    "Đề tài " + project.getCode() + " đã kết thúc với trạng thái \"" + status.getLabel() + "\", không thể chỉnh sửa hay xử lý tiếp."
            );
        }
    }

    private void addDefaultChecklist(ResearchProjectEntity project) {
        String[][] items = {
                {"c1", "1. Đơn đăng ký thực hiện đề tài", "DAT", "Mới tiếp nhận."},
                {"c2", "2. Thuyết minh đề cương chi tiết", "CAN_LAM_RO", "Chờ rà soát AI & cán bộ."},
                {"c3", "3. Lý lịch khoa học có xác nhận", "CAN_LAM_RO", "Chờ kiểm tra xác nhận đơn vị."},
                {"c4", "4. Dự toán kinh phí chi tiết", "CAN_LAM_RO", "Chờ đối chiếu định mức."},
                {"c5", "5. Biên bản họp đề xuất đơn vị", "CAN_LAM_RO", "Chờ kiểm tra biên bản."},
                {"c6", "6. Cam kết không trùng lặp/đạo văn", "CAN_LAM_RO", "Chờ xác minh cam kết."},
                {"c7", "7. Minh chứng sản phẩm tiền đề", "CAN_LAM_RO", "Chờ kiểm tra minh chứng."}
        };
        for (int i = 0; i < items.length; i++) {
            project.addChecklistItem(ProjectChecklistItemEntity.builder()
                    .itemCode(items[i][0])
                    .label(items[i][1])
                    .status(ChecklistStatus.valueOf(items[i][2]))
                    .note(items[i][3])
                    .sortOrder(i + 1)
                    .build());
        }
    }

    private String generateUniqueProjectCode() {
        int year = LocalDate.now(VN_ZONE).getYear();
        long seq = projectRepository.count() + 1;
        String code = String.format("TVU-%d-%02d", year, seq);
        while (projectRepository.existsByCodeIgnoreCase(code)) {
            seq++;
            code = String.format("TVU-%d-%02d", year, seq);
        }
        return code;
    }
}
