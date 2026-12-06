package com.tvu.research.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateManuscriptRequest {

    @Size(max = 500, message = "Tiêu đề tiếng Việt tối đa 500 ký tự")
    private String titleVi;

    @Size(max = 500, message = "Tiêu đề tiếng Anh tối đa 500 ký tự")
    private String titleEn;

    @Size(max = 500, message = "Danh sách tác giả tối đa 500 ký tự")
    private String authors;

    @Size(max = 255, message = "Đơn vị công tác tối đa 255 ký tự")
    private String affiliation;

    @Size(max = 160, message = "Lĩnh vực tối đa 160 ký tự")
    private String field;

    @Size(max = 10000, message = "Tóm tắt tối đa 10000 ký tự")
    private String abstractVi;

    @Min(value = 0, message = "Tỷ lệ trùng lặp tối thiểu 0%")
    @Max(value = 100, message = "Tỷ lệ trùng lặp tối đa 100%")
    private Integer similarityPercent;

    @Size(max = 120000, message = "Nội dung bản thảo tối đa 120000 ký tự")
    private String rawManuscriptText;

    @Size(max = 20000, message = "Giải trình chỉnh sửa tối đa 20000 ký tự")
    private String authorRevisionResponse;
}
