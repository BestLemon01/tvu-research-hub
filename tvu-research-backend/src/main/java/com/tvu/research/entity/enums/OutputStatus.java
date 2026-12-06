package com.tvu.research.entity.enums;

import lombok.Getter;

@Getter
public enum OutputStatus {
    CHO_THAM_DINH("Chờ thẩm định"),
    DA_THAM_DINH("Đã thẩm định");

    private final String label;

    OutputStatus(String label) {
        this.label = label;
    }
}
