package com.tvu.research.service;

import com.tvu.research.dto.request.AdminCreateUserRequest;
import com.tvu.research.dto.request.AdminResetPasswordRequest;
import com.tvu.research.dto.request.AdminUpdateUserRequest;
import com.tvu.research.dto.response.AdminUserResponse;

import java.util.List;

public interface IAdminUserService {

    List<AdminUserResponse> listUsers();

    AdminUserResponse createUser(AdminCreateUserRequest request);

    AdminUserResponse updateUser(Long id, AdminUpdateUserRequest request);

    AdminUserResponse resetPassword(Long id, AdminResetPasswordRequest request);
}
