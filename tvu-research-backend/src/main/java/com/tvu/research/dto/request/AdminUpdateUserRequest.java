package com.tvu.research.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AdminUpdateUserRequest {

    @Size(max = 120)
    private String fullName;

    @Size(max = 120)
    private String title;

    @Size(max = 120)
    private String unit;

    private String role;

    private Boolean active;
}
