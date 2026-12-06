package com.tvu.research.entity;

import com.tvu.research.entity.enums.ChecklistStatus;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "project_checklist_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectChecklistItemEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_id", nullable = false)
    private ResearchProjectEntity project;

    @Column(name = "item_code", nullable = false, length = 16)
    private String itemCode;

    @Column(name = "label", nullable = false, length = 255)
    private String label;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private ChecklistStatus status;

    @Column(name = "note", length = 500)
    private String note;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;
}
