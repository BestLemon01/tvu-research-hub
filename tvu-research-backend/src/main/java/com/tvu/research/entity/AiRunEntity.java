package com.tvu.research.entity;

import com.tvu.research.entity.enums.AiRunStatus;
import com.tvu.research.entity.enums.AiTaskType;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "ai_runs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AiRunEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "task_type", nullable = false, length = 32)
    private AiTaskType taskType;

    @Column(name = "prompt_version", nullable = false, length = 32)
    private String promptVersion;

    @Column(name = "target_record_code", length = 64)
    private String targetRecordCode;

    @Column(name = "actor_username", nullable = false, length = 64)
    private String actorUsername;

    @Column(name = "provider_mode", nullable = false, length = 24)
    private String providerMode;

    @Column(name = "model_id", nullable = false, length = 64)
    private String modelId;

    @Column(name = "pii_masked_count", nullable = false)
    private int piiMaskedCount;

    @Column(name = "pii_types_json", length = 500)
    private String piiTypesJson;

    @Column(name = "prompt_injection_detected", nullable = false)
    private boolean promptInjectionDetected;

    @Column(name = "input_sha256", nullable = false, length = 64)
    private String inputSha256;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    private AiRunStatus status;

    @Column(name = "latency_ms", nullable = false)
    private long latencyMs;

    @Column(name = "error_message", length = 1000)
    private String errorMessage;

    @Column(name = "output_json", columnDefinition = "TEXT")
    private String outputJson;

    @Column(name = "markdown_output", columnDefinition = "TEXT")
    private String markdownOutput;

    @Column(name = "request_id", length = 64)
    private String requestId;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
