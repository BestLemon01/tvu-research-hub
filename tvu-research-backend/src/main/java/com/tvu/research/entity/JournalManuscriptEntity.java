package com.tvu.research.entity;

import com.tvu.research.entity.enums.RecordLifecycleStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "journal_manuscripts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class JournalManuscriptEntity extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, unique = true, length = 32)
    private String code;

    @Column(name = "title_vi", nullable = false, length = 500)
    private String titleVi;

    @Column(name = "title_en", length = 500)
    private String titleEn;

    @Column(name = "authors", nullable = false, length = 500)
    private String authors;

    @Column(name = "corresponding_author", nullable = false, length = 160)
    private String correspondingAuthor;

    @Column(name = "owner_username", nullable = false, length = 64)
    private String ownerUsername;

    @Column(name = "affiliation", nullable = false, length = 255)
    private String affiliation;

    @Column(name = "field", nullable = false, length = 160)
    private String field;

    @Column(name = "step", nullable = false)
    private int step;

    @Column(name = "submitted_date", nullable = false)
    private LocalDate submittedDate;

    @Column(name = "step_updated_at", nullable = false)
    private LocalDate stepUpdatedAt;

    @Column(name = "similarity_percent")
    private Integer similarityPercent;

    @Column(name = "abstract_vi", columnDefinition = "TEXT")
    private String abstractVi;

    @Column(name = "keywords_json", columnDefinition = "TEXT")
    private String keywordsJson;

    @Column(name = "raw_manuscript_text", columnDefinition = "TEXT")
    private String rawManuscriptText;

    @Column(name = "assigned_reviewers_json", columnDefinition = "TEXT")
    private String assignedReviewersJson;

    @Column(name = "linked_project_code", length = 32)
    private String linkedProjectCode;

    @Column(name = "doi", length = 160)
    private String doi;

    @Column(name = "volume_issue", length = 120)
    private String volumeIssue;

    @Column(name = "publication_year")
    private Integer publicationYear;

    @Column(name = "synced_to_project", nullable = false)
    private boolean syncedToProject;

    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_status", length = 24)
    @Builder.Default
    private RecordLifecycleStatus lifecycleStatus = RecordLifecycleStatus.ACTIVE;

    @Column(name = "closure_reason", length = 1000)
    private String closureReason;

    @Column(name = "review_round")
    @Builder.Default
    private Integer reviewRound = 1;

    @Column(name = "review_recommendation", length = 48)
    private String reviewRecommendation;

    @Column(name = "blinded_review_summary", columnDefinition = "TEXT")
    private String blindedReviewSummary;

    @Column(name = "author_revision_response", columnDefinition = "TEXT")
    private String authorRevisionResponse;

    public int effectiveReviewRound() {
        return reviewRound == null || reviewRound < 1 ? 1 : reviewRound;
    }

    public RecordLifecycleStatus effectiveLifecycleStatus() {
        return lifecycleStatus == null ? RecordLifecycleStatus.ACTIVE : lifecycleStatus;
    }
}
