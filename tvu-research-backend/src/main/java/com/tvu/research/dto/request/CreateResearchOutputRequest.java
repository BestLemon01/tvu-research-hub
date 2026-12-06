package com.tvu.research.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateResearchOutputRequest {

    @NotBlank(message = "Họ tên giảng viên không được để trống.")
    @Size(max = 160)
    private String lecturerName;

    @Size(max = 32)
    private String lecturerCode;

    @NotBlank(message = "Đơn vị không được để trống.")
    @Size(max = 160)
    private String unit;

    @NotBlank(message = "Tên sản phẩm KH&CN không được để trống.")
    @Size(max = 500)
    private String title;

    @NotBlank(message = "Phân loại sản phẩm QĐ 287 không được để trống.")
    private String category;

    @NotNull
    @Min(1)
    @Max(50)
    private Integer totalAuthors;

    @NotBlank(message = "Vai trò tác giả không được để trống.")
    private String role;

    @Min(2000)
    @Max(2100)
    private Integer year;

    @Size(max = 255)
    private String evidenceCode;
}
