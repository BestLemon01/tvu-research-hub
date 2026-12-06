package com.tvu.research.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProjectDecisionRequest {

    @Size(max = 1000, message = "Ghi chú thẩm định tối đa 1000 ký tự.")
    private String note;

    @Size(max = 32, message = "Xếp loại nghiệm thu tối đa 32 ký tự.")
    private String acceptanceGrade;

    @Size(max = 80, message = "Số quyết định hội đồng tối đa 80 ký tự.")
    private String councilDecisionCode;
}
