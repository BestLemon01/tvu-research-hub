package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class CreateManuscriptRequest {

    @NotBlank(message = "Tiêu đề tiếng Việt không được để trống.")
    @Size(max = 500)
    private String titleVi;

    @Size(max = 500)
    private String titleEn;

    @NotBlank(message = "Danh sách tác giả không được để trống.")
    @Size(max = 500)
    private String authors;

    @NotBlank(message = "Đơn vị công tác không được để trống.")
    @Size(max = 255)
    private String affiliation;

    @Size(max = 160)
    private String field;

    private String abstractVi;
    private List<String> keywords;
    @Size(max = 120000, message = "Nội dung bản thảo tối đa 120000 ký tự.")
    private String rawManuscriptText;
}
