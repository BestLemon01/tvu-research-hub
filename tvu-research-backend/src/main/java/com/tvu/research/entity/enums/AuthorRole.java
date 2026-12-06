package com.tvu.research.entity.enums;

import lombok.Getter;

import java.util.Arrays;

@Getter
public enum AuthorRole {
    LEAD("Tác giả chính / Chủ nhiệm", true),
    CORRESPONDING("Tác giả liên hệ", true),
    CO_AUTHOR("Đồng tác giả", false);

    private final String label;
    private final boolean priorityShare;

    AuthorRole(String label, boolean priorityShare) {
        this.label = label;
        this.priorityShare = priorityShare;
    }

    public static AuthorRole fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            return LEAD;
        }
        String trimmed = raw.trim();
        return Arrays.stream(values())
                .filter(r -> r.name().equalsIgnoreCase(trimmed) || r.label.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Vai trò tác giả không hợp lệ: " + raw));
    }
}
