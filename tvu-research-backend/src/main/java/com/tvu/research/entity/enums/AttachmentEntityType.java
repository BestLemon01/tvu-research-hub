package com.tvu.research.entity.enums;

import java.util.Arrays;

public enum AttachmentEntityType {
    PROJECT,
    MANUSCRIPT,
    OUTPUT;

    public static AttachmentEntityType fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Loại đối tượng đính kèm (entityType) không được để trống.");
        }
        String trimmed = raw.trim();
        return Arrays.stream(values())
                .filter(v -> v.name().equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "Loại đối tượng đính kèm không hợp lệ (chỉ nhận PROJECT, MANUSCRIPT, OUTPUT): " + raw));
    }
}
