package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class AssignReviewerRequest {

    @NotNull(message = "ID chuyên gia phản biện không được để trống.")
    private Long reviewerId;

    private boolean acknowledgeCoiWarning;
}
