package com.tvu.research.entity.enums;

import lombok.Getter;

import java.math.BigDecimal;
import java.util.Arrays;

@Getter
public enum Qd287Category {
    WOS_SCOPUS("Bài báo quốc tế (WoS/Scopus)", BigDecimal.valueOf(600), HemisSheet.BBKH),
    HDGSNN("Bài báo Tạp chí HĐGSNN (>= 0.75đ)", BigDecimal.valueOf(300), HemisSheet.BBKH),
    TVU_JOURNAL("Bài báo Tạp chí KH ĐH Trưng Vương", BigDecimal.valueOf(180), HemisSheet.BBKH),
    UNIVERSITY_PROJECT("Đề tài KH&CN cấp Trường (Nghiệm thu)", BigDecimal.valueOf(240), HemisSheet.NV),
    MONOGRAPH_TEXTBOOK("Sách chuyên khảo / Giáo trình", BigDecimal.valueOf(450), HemisSheet.BBKH),
    TECHNICAL_INITIATIVE("Sáng kiến cải tiến kỹ thuật / Quản lý", BigDecimal.valueOf(150), HemisSheet.NV);

    private final String label;
    private final BigDecimal baseHours;
    private final HemisSheet defaultSheet;

    Qd287Category(String label, BigDecimal baseHours, HemisSheet defaultSheet) {
        this.label = label;
        this.baseHours = baseHours;
        this.defaultSheet = defaultSheet;
    }

    public static Qd287Category fromInput(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Phân loại sản phẩm QĐ 287 không được để trống.");
        }
        String trimmed = raw.trim();
        return Arrays.stream(values())
                .filter(c -> c.name().equalsIgnoreCase(trimmed) || c.label.equalsIgnoreCase(trimmed))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Phân loại QĐ 287 không hợp lệ: " + raw));
    }
}
