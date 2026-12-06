package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ManuscriptReviewSynthesisRequest {

    @NotBlank(message = "Khuyến nghị phản biện không được để trống.")
    @Size(max = 48)
    private String recommendation;

    @NotBlank(message = "Vui lòng nhập nội dung tổng hợp nhận xét phản biện ẩn danh.")
    @Size(max = 20000, message = "Nội dung nhận xét tối đa 20000 ký tự.")
    private String blindedSummary;

    private boolean startNextRound;
}
