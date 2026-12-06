package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CloseRecordRequest {

    @NotBlank(message = "Vui lòng nhập lý do từ chối hoặc rút hồ sơ")
    @Size(min = 5, max = 1000, message = "Lý do phải từ 5 đến 1000 ký tự")
    private String reason;
}
