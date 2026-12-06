package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;

@Data
public class ExtensionRequestDto {

    @NotNull(message = "Ngày gia hạn đề xuất không được để trống.")
    private LocalDate requestedDeadlineDate;

    @NotBlank(message = "Vui lòng nhập lý do xin gia hạn.")
    @Size(max = 1000, message = "Lý do gia hạn tối đa 1000 ký tự.")
    private String reason;
}
