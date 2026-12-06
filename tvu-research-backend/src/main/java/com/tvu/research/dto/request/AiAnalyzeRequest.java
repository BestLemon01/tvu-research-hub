package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AiAnalyzeRequest {

    @NotBlank(message = "Loại tác vụ AI (taskType) không được để trống.")
    private String taskType;

    private Long targetId;

    @Size(max = 120000, message = "Nội dung đầu vào vượt quá 120.000 ký tự.")
    private String inputContent;

    private boolean createProposal = true;
}
