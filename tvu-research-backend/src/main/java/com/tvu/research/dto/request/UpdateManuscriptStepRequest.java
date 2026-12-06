package com.tvu.research.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateManuscriptStepRequest {

    @NotNull(message = "Bước quy trình không được để trống.")
    @Min(value = 1, message = "Bước quy trình từ 1 đến 12.")
    @Max(value = 12, message = "Bước quy trình từ 1 đến 12.")
    private Integer nextStep;

    @Size(max = 500)
    private String note;
}
