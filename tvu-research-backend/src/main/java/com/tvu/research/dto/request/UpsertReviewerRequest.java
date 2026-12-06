package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class UpsertReviewerRequest {

    @NotBlank(message = "Họ tên chuyên gia phản biện không được để trống")
    @Size(max = 160)
    private String name;

    @NotBlank(message = "Học hàm / học vị không được để trống")
    @Size(max = 120)
    private String academicTitle;

    @NotBlank(message = "Cơ quan công tác không được để trống")
    @Size(max = 255)
    private String affiliation;

    private boolean internalTvu;

    @NotBlank(message = "Đơn vị / Khoa chuyên môn không được để trống")
    @Size(max = 160)
    private String unit;

    private List<String> narrowSpecialties;

    private List<String> keywords;
}
