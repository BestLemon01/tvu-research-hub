package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Tên đăng nhập không được để trống.")
    @Size(min = 3, max = 64, message = "Tên đăng nhập phải từ 3 đến 64 ký tự.")
    @Pattern(regexp = "^[a-zA-Z0-9._-]+$", message = "Tên đăng nhập chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.")
    private String username;

    @NotBlank(message = "Mật khẩu không được để trống.")
    @Size(min = 8, max = 128, message = "Mật khẩu tối thiểu 8 ký tự.")
    private String password;

    @NotBlank(message = "Họ và tên không được để trống.")
    @Size(max = 120, message = "Họ và tên tối đa 120 ký tự.")
    private String fullName;

    @Size(max = 120)
    private String title;

    @NotBlank(message = "Đơn vị công tác không được để trống.")
    @Size(max = 120)
    private String unit;

    @Size(max = 32)
    private String lecturerCode;

    private String role;
}
