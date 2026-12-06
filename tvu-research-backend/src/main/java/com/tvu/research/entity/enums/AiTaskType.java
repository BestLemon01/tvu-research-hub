package com.tvu.research.entity.enums;

import lombok.Getter;

import java.util.Arrays;

@Getter
public enum AiTaskType {
    QD402_REVIEW("qd402_review", "2.1-v1"),
    JOURNAL_TRIAGE("journal_triage", "2.2-v1"),
    QD287_HEMIS("qd287_hemis", "2.3-v1"),
    EXEC_DASHBOARD("exec_dashboard", "2.4-v1");

    private final String code;
    private final String promptVersion;

    AiTaskType(String code, String promptVersion) {
        this.code = code;
        this.promptVersion = promptVersion;
    }

    public static AiTaskType fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Loại tác vụ AI (taskType) không được để trống.");
        }
        String trimmed = raw.trim();
        return Arrays.stream(values())
                .filter(t -> t.name().equalsIgnoreCase(trimmed) || t.code.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Loại tác vụ AI không hợp lệ: " + raw));
    }
}
