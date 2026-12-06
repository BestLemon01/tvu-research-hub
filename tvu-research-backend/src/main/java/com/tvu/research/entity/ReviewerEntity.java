package com.tvu.research.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "reviewers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReviewerEntity extends BaseAuditEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 160)
    private String name;

    @Column(name = "academic_title", nullable = false, length = 120)
    private String academicTitle;

    @Column(name = "affiliation", nullable = false, length = 255)
    private String affiliation;

    @Column(name = "internal_tvu", nullable = false)
    private boolean internalTvu;

    @Column(name = "unit", nullable = false, length = 160)
    private String unit;

    @Column(name = "narrow_specialties_json", columnDefinition = "TEXT")
    private String narrowSpecialtiesJson;

    @Column(name = "keywords_json", columnDefinition = "TEXT")
    private String keywordsJson;

    @Column(name = "active_reviews", nullable = false)
    private int activeReviews;
}
