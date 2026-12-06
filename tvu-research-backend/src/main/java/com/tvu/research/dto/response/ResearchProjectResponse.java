package com.tvu.research.dto.response;

import com.tvu.research.entity.ProjectChecklistItemEntity;
import com.tvu.research.entity.ResearchProjectEntity;
import com.tvu.research.util.JsonListUtil;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Getter
@Builder
public class ResearchProjectResponse {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final Long id;
    private final String code;
    private final String title;
    private final String principalInvestigator;
    private final String ownerUsername;
    private final String unit;
    private final String field;
    private final String stageCode;
    private final String stage;
    private final String startDate;
    private final String deadlineDate;
    private final long daysUntilDeadline;
    private final BigDecimal budgetMillions;
    private final List<String> expectedOutputs;
    private final String abstractText;
    private final List<String> keywords;
    private final String rawDossierText;
    private final List<ChecklistItemResponse> checklist;
    private final Long linkedManuscriptId;
    private final boolean eligibleForJournalSync;
    private final String publishedDoi;
    private final String publishedCitation;
    private final String humanApprovalNote;
    private final String lifecycleStatus;
    private final String lifecycleStatusLabel;
    private final String closureReason;
    private final String extensionRequestedDate;
    private final String extensionReason;
    private final String extensionStatus;
    private final int extensionCount;
    private final String acceptanceGrade;
    private final String councilDecisionCode;

    @Getter
    @Builder
    public static class ChecklistItemResponse {
        private final String id;
        private final String label;
        private final String status;
        private final String note;

        public static ChecklistItemResponse from(ProjectChecklistItemEntity item) {
            return ChecklistItemResponse.builder()
                    .id(item.getItemCode())
                    .label(item.getLabel())
                    .status(item.getStatus().getLabel())
                    .note(item.getNote())
                    .build();
        }
    }

    public static ResearchProjectResponse from(ResearchProjectEntity entity) {
        long days = ChronoUnit.DAYS.between(LocalDate.now(VN_ZONE), entity.getDeadlineDate());
        return ResearchProjectResponse.builder()
                .id(entity.getId())
                .code(entity.getCode())
                .title(entity.getTitle())
                .principalInvestigator(entity.getPrincipalInvestigator())
                .ownerUsername(entity.getOwnerUsername())
                .unit(entity.getUnit())
                .field(entity.getField())
                .stageCode(entity.getStage().name())
                .stage(entity.getStage().getLabel())
                .startDate(entity.getStartDate().toString())
                .deadlineDate(entity.getDeadlineDate().toString())
                .daysUntilDeadline(days)
                .budgetMillions(entity.getBudgetMillions())
                .expectedOutputs(JsonListUtil.fromJson(entity.getExpectedOutputsJson()))
                .abstractText(entity.getAbstractText())
                .keywords(JsonListUtil.fromJson(entity.getKeywordsJson()))
                .rawDossierText(entity.getRawDossierText())
                .checklist(entity.getChecklistItems().stream().map(ChecklistItemResponse::from).toList())
                .linkedManuscriptId(entity.getLinkedManuscriptId())
                .eligibleForJournalSync(entity.effectiveLifecycleStatus() == com.tvu.research.entity.enums.RecordLifecycleStatus.ACTIVE
                        && entity.getStage().isEligibleForJournalSync()
                        && entity.getLinkedManuscriptId() == null)
                .publishedDoi(entity.getPublishedDoi())
                .publishedCitation(entity.getPublishedCitation())
                .humanApprovalNote(entity.getHumanApprovalNote())
                .lifecycleStatus(entity.effectiveLifecycleStatus().name())
                .lifecycleStatusLabel(entity.effectiveLifecycleStatus().getLabel())
                .closureReason(entity.getClosureReason())
                .extensionRequestedDate(entity.getExtensionRequestedDate() != null ? entity.getExtensionRequestedDate().toString() : null)
                .extensionReason(entity.getExtensionReason())
                .extensionStatus(entity.effectiveExtensionStatus())
                .extensionCount(entity.effectiveExtensionCount())
                .acceptanceGrade(entity.getAcceptanceGrade())
                .councilDecisionCode(entity.getCouncilDecisionCode())
                .build();
    }
}
