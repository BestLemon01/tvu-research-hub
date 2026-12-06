package com.tvu.research.dto.response;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.tvu.research.entity.ReviewerEntity;
import com.tvu.research.util.JsonListUtil;
import lombok.Builder;
import lombok.Getter;

import java.util.List;

@Getter
@Builder
public class ReviewerResponse {

    private final Long id;
    private final String name;
    private final String academicTitle;
    private final String affiliation;
    @JsonProperty("isInternalTVU")
    private final boolean isInternalTVU;
    private final String unit;
    private final List<String> narrowSpecialties;
    private final List<String> keywords;
    private final int activeReviews;

    public static ReviewerResponse from(ReviewerEntity entity) {
        return ReviewerResponse.builder()
                .id(entity.getId())
                .name(entity.getName())
                .academicTitle(entity.getAcademicTitle())
                .affiliation(entity.getAffiliation())
                .isInternalTVU(entity.isInternalTvu())
                .unit(entity.getUnit())
                .narrowSpecialties(JsonListUtil.fromJson(entity.getNarrowSpecialtiesJson()))
                .keywords(JsonListUtil.fromJson(entity.getKeywordsJson()))
                .activeReviews(entity.getActiveReviews())
                .build();
    }
}
