package com.tvu.research.service;

import com.tvu.research.dto.request.ChangePasswordRequest;
import com.tvu.research.dto.request.LoginRequest;
import com.tvu.research.dto.request.RegisterRequest;
import com.tvu.research.dto.response.AuthResponse;
import com.tvu.research.dto.response.UserProfileResponse;

public interface IAuthService {

    AuthResponse login(LoginRequest request);

    UserProfileResponse register(RegisterRequest request);

    void changePassword(ChangePasswordRequest request);

    UserProfileResponse getCurrentProfile();
}
