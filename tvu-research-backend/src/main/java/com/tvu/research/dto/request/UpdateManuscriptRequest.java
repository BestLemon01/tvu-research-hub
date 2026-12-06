package com.tvu.research.dto.request;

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

    @Size(max = 30000, message = "Nội dung bản thảo tối đa 30000 ký tự")
    private String rawManuscriptText;
}
