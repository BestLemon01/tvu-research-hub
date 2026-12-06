package com.tvu.research.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "occurred_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant occurredAt = Instant.now();

    @Column(name = "module", nullable = false, length = 64)
    private String module;

    @Column(name = "record_code", nullable = false, length = 64)
    private String recordCode;

    @Column(name = "ai_proposal_summary", nullable = false, length = 1000)
    private String aiProposalSummary;

    @Column(name = "human_action", nullable = false, length = 1000)
    private String humanAction;

    @Column(name = "actor_username", nullable = false, length = 64)
    private String actorUsername;

    @Column(name = "actor_label", nullable = false, length = 200)
    private String actorLabel;

    @Column(name = "request_id", length = 64)
    private String requestId;
}
