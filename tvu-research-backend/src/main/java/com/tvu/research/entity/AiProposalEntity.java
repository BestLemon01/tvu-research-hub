package com.tvu.research.entity;

import com.tvu.research.entity.enums.ProposalStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "ai_proposals")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiProposalEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "ai_run_id", nullable = false)
    private Long aiRunId;

    @Column(name = "proposal_type", nullable = false, length = 64)
    private String proposalType;

    @Column(name = "target_module", nullable = false, length = 32)
    private String targetModule;

    @Column(name = "target_id", nullable = false)
    private Long targetId;

    @Column(name = "target_code", nullable = false, length = 64)
    private String targetCode;

    @Column(name = "summary", nullable = false, length = 500)
    private String summary;

    @Column(name = "payload_json", columnDefinition = "TEXT")
    private String payloadJson;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    @Builder.Default
    private ProposalStatus status = ProposalStatus.PENDING;

    @Column(name = "created_by", nullable = false, length = 64)
    private String createdBy;

    @Column(name = "decided_by", length = 64)
    private String decidedBy;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "decision_note", length = 1000)
    private String decisionNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
