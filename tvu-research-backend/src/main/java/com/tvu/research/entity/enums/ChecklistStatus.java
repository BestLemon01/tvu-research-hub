package com.tvu.research.entity.enums;

import lombok.Getter;

import java.util.Arrays;

@Getter
public enum ChecklistStatus {
    DAT("Đạt"),
    CHUA_DAT("Chưa đạt"),
    CAN_LAM_RO("Cần làm rõ");

    private final String label;

    ChecklistStatus(String label) {
        this.label = label;
    }

    public static ChecklistStatus fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            return CAN_LAM_RO;
        }
        String trimmed = raw.trim();
        return Arrays.stream(values())
                .filter(s -> s.name().equalsIgnoreCase(trimmed) || s.label.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Trạng thái checklist không hợp lệ: " + raw));
    }
}
