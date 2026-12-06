package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateChecklistItemRequest {

    @NotBlank(message = "Trạng thái không được để trống")
    private String status;

    @Size(max = 500, message = "Ghi chú minh chứng tối đa 500 ký tự")
    private String note;
}
