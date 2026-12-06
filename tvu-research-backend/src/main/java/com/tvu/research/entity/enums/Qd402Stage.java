package com.tvu.research.entity.enums;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

@Getter
public enum Qd402Stage {
    TIEP_NHAN(1, "Tiếp nhận"),
    XET_DUYET(2, "Xét duyệt"),
    GIAO_NHIEM_VU(3, "Giao nhiệm vụ"),
    THEO_DOI_TIEN_DO(4, "Theo dõi tiến độ"),
    NGHIEM_THU(5, "Nghiệm thu"),
    HOAN_THIEN(6, "Hoàn thiện"),
    LUU_TRU(7, "Lưu trữ");

    private final int order;
    private final String label;

    Qd402Stage(int order, String label) {
        this.order = order;
        this.label = label;
    }

    public Optional<Qd402Stage> nextStage() {
        return Arrays.stream(values())
                .filter(s -> s.order == this.order + 1)
                .findFirst();
    }

    public boolean isEligibleForJournalSync() {
        return this.order >= NGHIEM_THU.order;
    }

    public static Qd402Stage fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Giai đoạn QĐ 402 không được để trống.");
        }
        String trimmed = raw.trim();
        return Arrays.stream(values())
                .filter(s -> s.name().equalsIgnoreCase(trimmed) || s.label.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Giai đoạn QĐ 402 không hợp lệ: " + raw));
    }
}
