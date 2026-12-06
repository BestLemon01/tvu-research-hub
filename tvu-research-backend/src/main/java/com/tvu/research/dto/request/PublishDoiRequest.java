package com.tvu.research.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class PublishDoiRequest {

    @NotBlank(message = "Mã DOI không được để trống.")
    @Size(max = 160)
    private String doi;

    @NotBlank(message = "Tập / Số xuất bản không được để trống.")
    @Size(max = 120)
    private String volumeIssue;

    @NotNull(message = "Năm xuất bản không được để trống.")
    @Min(2000)
    @Max(2100)
    private Integer publicationYear;
}
