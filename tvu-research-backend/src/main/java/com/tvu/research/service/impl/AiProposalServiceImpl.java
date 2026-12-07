package com.tvu.research.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.dto.response.AiProposalResponse;
import com.tvu.research.entity.AiProposalEntity;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ProjectChecklistItemEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.entity.enums.ChecklistStatus;
import com.tvu.research.entity.enums.ProposalStatus;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.AiProposalRepository;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ResearchProjectRepository;
import com.tvu.research.security.ModuleAccess;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.security.UserPrincipal;
import com.tvu.research.service.IAiProposalService;
import com.tvu.research.service.IAuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AiProposalServiceImpl implements IAiProposalService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final AiProposalRepository proposalRepository;
    private final ResearchProjectRepository projectRepository;
    private final JournalManuscriptRepository manuscriptRepository;
    private final IAuditService auditService;
    private final ObjectMapper objectMapper;

    @Override
    @Transactional(readOnly = true)
    public List<AiProposalResponse> listProposals() {
        UserRole role = SecurityUtils.currentUser().getRole();
        return proposalRepository.findTop50ByOrderByCreatedAtDescIdDesc().stream()
                .filter(p -> ModuleAccess.canReadProposalModule(role, p.getTargetModule()))
                .map(AiProposalResponse::from)
                .toList();
    }

    @Override
    @Transactional
    public AiProposalResponse confirmProposal(Long proposalId, String decisionNote) {
        UserPrincipal current = SecurityUtils.currentUser();
        AiProposalEntity proposal = proposalRepository.findByIdForUpdate(proposalId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề xuất AI ID=" + proposalId));

        if (proposal.getStatus() != ProposalStatus.PENDING) {
            throw new BusinessRuleException("Đề xuất AI này đã được xử lý (" + proposal.getStatus() + ").");
        }
        enforceProposalModuleAuthority(proposal.getTargetModule(), current.getRole());

        String appliedNote = truncate(resolveAppliedNote(proposal, decisionNote), 900);
        if ("QD402".equals(proposal.getTargetModule())) {
            ResearchProjectEntity project = projectRepository.findByIdForUpdate(proposal.getTargetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề tài ID=" + proposal.getTargetId()));
            project.setHumanApprovalNote(appliedNote);
            applyProposalChecklistHints(project, proposal);
            projectRepository.save(project);
        } else if ("JOURNAL".equals(proposal.getTargetModule())) {
            JournalManuscriptEntity ms = manuscriptRepository.findByIdForUpdate(proposal.getTargetId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + proposal.getTargetId()));
            if (ms.getStep() == 1) {
                ms.setStep(2);
                ms.setStepUpdatedAt(LocalDate.now(VN_ZONE));
                manuscriptRepository.save(ms);
            }
        }

        proposal.setStatus(ProposalStatus.CONFIRMED);
        proposal.setDecidedBy(current.getUsername());
        proposal.setDecidedAt(Instant.now());
        proposal.setDecisionNote(appliedNote);
        AiProposalEntity saved = proposalRepository.save(proposal);

        auditService.record(
                "QD402".equals(proposal.getTargetModule()) ? "Đề tài QĐ 402" : "Tạp chí 12 bước",
                proposal.getTargetCode(),
                "Đề xuất AI #" + proposal.getId() + ": " + proposal.getSummary(),
                "Con người xác nhận (confirm=true): " + appliedNote
        );
        return AiProposalResponse.from(saved);
    }

    @Override
    @Transactional
    public AiProposalResponse rejectProposal(Long proposalId, String decisionNote) {
        UserPrincipal current = SecurityUtils.currentUser();
        AiProposalEntity proposal = proposalRepository.findByIdForUpdate(proposalId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đề xuất AI ID=" + proposalId));

        if (proposal.getStatus() != ProposalStatus.PENDING) {
            throw new BusinessRuleException("Đề xuất AI này đã được xử lý (" + proposal.getStatus() + ").");
        }
        enforceProposalModuleAuthority(proposal.getTargetModule(), current.getRole());

        String note = truncate(
                StringUtils.hasText(decisionNote) ? decisionNote.trim() : "Cán bộ từ chối áp dụng đề xuất AI.",
                900
        );
        proposal.setStatus(ProposalStatus.REJECTED);
        proposal.setDecidedBy(current.getUsername());
        proposal.setDecidedAt(Instant.now());
        proposal.setDecisionNote(note);
        AiProposalEntity saved = proposalRepository.save(proposal);

        auditService.record(
                "QD402".equals(proposal.getTargetModule()) ? "Đề tài QĐ 402" : "Tạp chí 12 bước",
                proposal.getTargetCode(),
                "Đề xuất AI #" + proposal.getId() + ": " + proposal.getSummary(),
                "Con người từ chối đề xuất AI: " + note
        );
        return AiProposalResponse.from(saved);
    }

    private void enforceProposalModuleAuthority(String targetModule, UserRole role) {
        if ("QD402".equals(targetModule) && role != UserRole.RESEARCH_MANAGER) {
            throw new AccessDeniedException("Chỉ Quản lý KH&CN (Trưởng phòng) mới có quyền phê duyệt đề xuất AI của Phân hệ Đề tài KH&CN.");
        }
        if ("JOURNAL".equals(targetModule) && role != UserRole.JOURNAL_MANAGER) {
            throw new AccessDeniedException("Chỉ Quản lý Tạp chí (Tổng Biên tập) mới có quyền phê duyệt đề xuất AI của Phân hệ Xuất bản Tạp chí.");
        }
    }

    private String resolveAppliedNote(AiProposalEntity proposal, String userNote) {
        if (StringUtils.hasText(userNote)) {
            return userNote.trim();
        }
        try {
            JsonNode payload = objectMapper.readTree(proposal.getPayloadJson());
            String fromPayload = payload.path("note").asText("").trim();
            if (!fromPayload.isEmpty()) {
                return fromPayload;
            }
        } catch (Exception ignored) {
        }
        return proposal.getSummary();
    }

    private void applyProposalChecklistHints(ResearchProjectEntity project, AiProposalEntity proposal) {
        try {
            JsonNode root = objectMapper.readTree(proposal.getPayloadJson());
            JsonNode missing = root.path("extractedData").path("missingItems");
            if (!missing.isArray() || missing.isEmpty()) {
                return;
            }
            for (JsonNode itemNode : missing) {
                String text = itemNode.asText("").toLowerCase();
                if (text.isBlank()) continue;
                for (ProjectChecklistItemEntity chk : project.getChecklistItems()) {
                    String labelLower = chk.getLabel().toLowerCase();
                    boolean matched = (text.contains("lý lịch") && labelLower.contains("lý lịch"))
                            || (text.contains("cam kết") && labelLower.contains("cam kết"))
                            || (text.contains("dự toán") && labelLower.contains("dự toán"))
                            || (text.contains("thuyết minh") && labelLower.contains("thuyết minh"))
                            || (text.contains("biên bản") && labelLower.contains("biên bản"))
                            || (text.contains("minh chứng") && labelLower.contains("minh chứng"))
                            || (text.contains("đăng ký") && labelLower.contains("đăng ký"));
                    if (matched) {
                        chk.setStatus(ChecklistStatus.CHUA_DAT);
                        chk.setNote(truncate("Xác nhận từ Đề xuất AI #" + proposal.getId() + ": " + itemNode.asText("").trim(), 500));
                    }
                }
            }
        } catch (Exception ignored) {
        }
    }

    private String truncate(String s, int max) {
        if (s == null || s.length() <= max) {
            return s;
        }
        return s.substring(0, max - 3) + "...";
    }
}
