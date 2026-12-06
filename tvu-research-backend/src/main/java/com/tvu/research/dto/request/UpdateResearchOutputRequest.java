package com.tvu.research.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class UpdateResearchOutputRequest {

    @Size(max = 500, message = "Tên sản phẩm tối đa 500 ký tự.")
    private String title;

    private String category;

    @Min(value = 1, message = "Số tác giả tối thiểu là 1.")
    @Max(value = 50, message = "Số tác giả tối đa là 50.")
    private Integer totalAuthors;

    private String role;

    @Min(value = 2000, message = "Năm công bố không hợp lệ.")
    @Max(value = 2100, message = "Năm công bố không hợp lệ.")
    private Integer year;

    @Size(max = 255, message = "Mã minh chứng tối đa 255 ký tự.")
    private String evidenceCode;
}
