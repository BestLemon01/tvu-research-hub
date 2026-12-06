package com.tvu.research.dto.request;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class CreateProjectRequest {

    @NotBlank(message = "Tên đề tài không được để trống.")
    @Size(max = 500, message = "Tên đề tài tối đa 500 ký tự.")
    private String title;

    @NotBlank(message = "Chủ nhiệm đề tài không được để trống.")
    @Size(max = 160)
    private String principalInvestigator;

    @NotBlank(message = "Đơn vị công tác không được để trống.")
    @Size(max = 160)
    private String unit;

    @Size(max = 160)
    private String field;

    @NotNull(message = "Kinh phí đề xuất không được để trống.")
    @DecimalMin(value = "1.0", message = "Kinh phí tối thiểu 1 triệu VNĐ.")
    @DecimalMax(value = "2000.0", message = "Kinh phí đề tài cấp trường tối đa 2000 triệu VNĐ.")
    private BigDecimal budgetMillions;

    private LocalDate startDate;
    private LocalDate deadlineDate;
    private List<String> expectedOutputs;
    private String abstractText;
    private List<String> keywords;
    @Size(max = 120000, message = "Nội dung thuyết minh tối đa 120000 ký tự.")
    private String rawDossierText;
}
