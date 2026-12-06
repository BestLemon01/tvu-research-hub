package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminCreateUserRequest {

    @NotBlank(message = "Tên đăng nhập không được để trống")
    @Size(min = 3, max = 64, message = "Tên đăng nhập từ 3 đến 64 ký tự")
    @Pattern(regexp = "^[a-zA-Z0-9._-]+$", message = "Tên đăng nhập chỉ gồm chữ, số và ký tự . _ -")
    private String username;

    @NotBlank(message = "Mật khẩu không được để trống")
    @Size(min = 8, max = 100, message = "Mật khẩu phải từ 8 đến 100 ký tự")
    private String password;

    @NotBlank(message = "Họ và tên không được để trống")
    @Size(max = 120)
    private String fullName;

    @Size(max = 120)
    private String title;

    @NotBlank(message = "Đơn vị công tác không được để trống")
    @Size(max = 120)
    private String unit;

    @Size(max = 32)
    private String lecturerCode;

    @NotBlank(message = "Vai trò không được để trống")
    private String role;
}
