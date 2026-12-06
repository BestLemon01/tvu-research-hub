package com.tvu.research.dto.response;

import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.util.JsonListUtil;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Getter
@Builder
public class JournalManuscriptResponse {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final Long id;
    private final String code;
    private final String titleVi;
    private final String titleEn;
    private final String authors;
    private final String correspondingAuthor;
    private final String ownerUsername;
    private final String affiliation;
    private final String field;
    private final int step;
    private final String submittedDate;
    private final long daysInCurrentStep;
    private final Integer similarityPercent;
    private final String abstractVi;
    private final List<String> keywords;
    private final String rawManuscriptText;
    private final List<String> assignedReviewers;
    private final String linkedProjectCode;
    private final String doi;
    private final String volumeIssue;
    private final Integer publicationYear;
    private final boolean syncedToProject;
    private final String lifecycleStatus;
    private final String lifecycleStatusLabel;
    private final String closureReason;
    private final int reviewRound;
    private final String reviewRecommendation;
    private final String blindedReviewSummary;
    private final String authorRevisionResponse;

    public static JournalManuscriptResponse from(JournalManuscriptEntity entity) {
        return from(entity, true);
    }

    public static JournalManuscriptResponse from(JournalManuscriptEntity entity, boolean includeReviewers) {
        long days = Math.max(0, ChronoUnit.DAYS.between(entity.getStepUpdatedAt(), LocalDate.now(VN_ZONE)));
        return JournalManuscriptResponse.builder()
                .id(entity.getId())
                .code(entity.getCode())
                .titleVi(entity.getTitleVi())
                .titleEn(entity.getTitleEn() == null ? "" : entity.getTitleEn())
                .authors(entity.getAuthors())
                .correspondingAuthor(entity.getCorrespondingAuthor())
                .ownerUsername(entity.getOwnerUsername())
                .affiliation(entity.getAffiliation())
                .field(entity.getField())
                .step(entity.getStep())
                .submittedDate(entity.getSubmittedDate().toString())
                .daysInCurrentStep(days)
                .similarityPercent(entity.getSimilarityPercent())
                .abstractVi(entity.getAbstractVi())
                .keywords(JsonListUtil.fromJson(entity.getKeywordsJson()))
                .rawManuscriptText(entity.getRawManuscriptText())
                .assignedReviewers(includeReviewers ? JsonListUtil.fromJson(entity.getAssignedReviewersJson()) : List.of())
                .linkedProjectCode(entity.getLinkedProjectCode())
                .doi(entity.getDoi())
                .volumeIssue(entity.getVolumeIssue())
                .publicationYear(entity.getPublicationYear())
                .syncedToProject(entity.isSyncedToProject())
                .lifecycleStatus(entity.effectiveLifecycleStatus().name())
                .lifecycleStatusLabel(entity.effectiveLifecycleStatus().getLabel())
                .closureReason(entity.getClosureReason())
                .reviewRound(entity.effectiveReviewRound())
                .reviewRecommendation(entity.getReviewRecommendation())
                .blindedReviewSummary(entity.getBlindedReviewSummary())
                .authorRevisionResponse(entity.getAuthorRevisionResponse())
                .build();
    }
}
