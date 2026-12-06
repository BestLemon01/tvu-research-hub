package com.tvu.research.entity.enums;

import lombok.Getter;

@Getter
public enum RecordLifecycleStatus {
    ACTIVE("Đang xử lý"),
    REJECTED("Từ chối / Không đạt"),
    WITHDRAWN("Đã rút hồ sơ");

    private final String label;

    RecordLifecycleStatus(String label) {
        this.label = label;
    }
}
