package com.tvu.research.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProjectDecisionRequest {

    @Size(max = 1000, message = "Ghi chú thẩm định tối đa 1000 ký tự.")
    private String note;
}
