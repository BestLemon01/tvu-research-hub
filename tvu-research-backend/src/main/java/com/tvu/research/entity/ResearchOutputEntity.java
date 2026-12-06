package com.tvu.research.entity;

import com.tvu.research.entity.enums.AuthorRole;
import com.tvu.research.entity.enums.HemisSheet;
import com.tvu.research.entity.enums.OutputStatus;
import com.tvu.research.entity.enums.Qd287Category;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "research_outputs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResearchOutputEntity extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "lecturer_name", nullable = false, length = 160)
    private String lecturerName;

    @Column(name = "lecturer_code", nullable = false, length = 32)
    private String lecturerCode;

    @Column(name = "owner_username", nullable = false, length = 64)
    private String ownerUsername;

    @Column(name = "unit", nullable = false, length = 160)
    private String unit;

    @Column(name = "title", nullable = false, length = 500)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 48)
    private Qd287Category category;

    @Column(name = "base_hours", nullable = false, precision = 8, scale = 1)
    private BigDecimal baseHours;

    @Column(name = "total_authors", nullable = false)
    private int totalAuthors;

    @Enumerated(EnumType.STRING)
    @Column(name = "author_role", nullable = false, length = 32)
    private AuthorRole authorRole;

    @Column(name = "converted_hours", nullable = false, precision = 8, scale = 1)
    private BigDecimal convertedHours;

    @Column(name = "publication_year", nullable = false)
    private int publicationYear;

    @Column(name = "evidence_code", nullable = false, length = 255)
    private String evidenceCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "hemis_sheet", nullable = false, length = 16)
    private HemisSheet hemisSheet;

    @Column(name = "source_origin", nullable = false, length = 120)
    private String sourceOrigin;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 32)
    private OutputStatus status;

    @Column(name = "source_manuscript_id", unique = true)
    private Long sourceManuscriptId;

    @Column(name = "source_project_id", unique = true)
    private Long sourceProjectId;

    @Column(name = "review_note", length = 1000)
    private String reviewNote;
}
