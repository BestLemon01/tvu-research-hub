package com.tvu.research.entity;

import com.tvu.research.entity.enums.Qd402Stage;
import com.tvu.research.entity.enums.RecordLifecycleStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "research_projects")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResearchProjectEntity extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, unique = true, length = 32)
    private String code;

    @Column(name = "title", nullable = false, length = 500)
    private String title;

    @Column(name = "principal_investigator", nullable = false, length = 160)
    private String principalInvestigator;

    @Column(name = "owner_username", nullable = false, length = 64)
    private String ownerUsername;

    @Column(name = "unit", nullable = false, length = 160)
    private String unit;

    @Column(name = "field", nullable = false, length = 160)
    private String field;

    @Enumerated(EnumType.STRING)
    @Column(name = "stage", nullable = false, length = 32)
    private Qd402Stage stage;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "deadline_date", nullable = false)
    private LocalDate deadlineDate;

    @Column(name = "budget_millions", nullable = false, precision = 10, scale = 2)
    private BigDecimal budgetMillions;

    @Column(name = "expected_outputs_json", columnDefinition = "TEXT")
    private String expectedOutputsJson;

    @Column(name = "abstract_text", columnDefinition = "TEXT")
    private String abstractText;

    @Column(name = "keywords_json", columnDefinition = "TEXT")
    private String keywordsJson;

    @Column(name = "raw_dossier_text", columnDefinition = "TEXT")
    private String rawDossierText;

    @Column(name = "linked_manuscript_id")
    private Long linkedManuscriptId;

    @Column(name = "published_doi", length = 160)
    private String publishedDoi;

    @Column(name = "published_citation", length = 500)
    private String publishedCitation;

    @Column(name = "human_approval_note", length = 1000)
    private String humanApprovalNote;

    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_status", length = 24)
    @Builder.Default
    private RecordLifecycleStatus lifecycleStatus = RecordLifecycleStatus.ACTIVE;

    @Column(name = "closure_reason", length = 1000)
    private String closureReason;

    @Column(name = "extension_requested_date")
    private LocalDate extensionRequestedDate;

    @Column(name = "extension_reason", length = 1000)
    private String extensionReason;

    @Column(name = "extension_status", length = 24)
    @Builder.Default
    private String extensionStatus = "NONE";

    @Column(name = "extension_count")
    @Builder.Default
    private Integer extensionCount = 0;

    @Column(name = "acceptance_grade", length = 32)
    private String acceptanceGrade;

    @Column(name = "council_decision_code", length = 80)
    private String councilDecisionCode;

    public int effectiveExtensionCount() {
        return extensionCount == null || extensionCount < 0 ? 0 : extensionCount;
    }

    public String effectiveExtensionStatus() {
        return extensionStatus == null || extensionStatus.isBlank() ? "NONE" : extensionStatus;
    }

    public RecordLifecycleStatus effectiveLifecycleStatus() {
        return lifecycleStatus == null ? RecordLifecycleStatus.ACTIVE : lifecycleStatus;
    }

    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("sortOrder ASC")
    @Builder.Default
    private List<ProjectChecklistItemEntity> checklistItems = new ArrayList<>();

    public void addChecklistItem(ProjectChecklistItemEntity item) {
        item.setProject(this);
        this.checklistItems.add(item);
    }
}
