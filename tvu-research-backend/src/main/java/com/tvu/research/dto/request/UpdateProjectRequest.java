package com.tvu.research.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
public class UpdateProjectRequest {

    @Size(max = 500, message = "Tên đề tài tối đa 500 ký tự")
    private String title;

    @Size(max = 160, message = "Lĩnh vực tối đa 160 ký tự")
    private String field;

    @DecimalMin(value = "0.0", message = "Kinh phí không được âm")
    @DecimalMax(value = "2000.0", message = "Kinh phí tối đa 2000 triệu VNĐ")
    private BigDecimal budgetMillions;

    private LocalDate deadlineDate;

    @Size(max = 120000, message = "Nội dung thuyết minh tối đa 120000 ký tự")
    private String rawDossierText;
}
