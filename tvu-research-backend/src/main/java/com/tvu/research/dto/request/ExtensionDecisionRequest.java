package com.tvu.research.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ExtensionDecisionRequest {

    private boolean approve;

    @Size(max = 1000, message = "Ghi chú phê duyệt gia hạn tối đa 1000 ký tự.")
    private String note;
}
