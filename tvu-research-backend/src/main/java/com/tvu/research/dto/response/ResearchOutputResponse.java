package com.tvu.research.dto.response;

import com.tvu.research.entity.ResearchOutputEntity;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@Builder
public class ResearchOutputResponse {

    private final Long id;
    private final String lecturerName;
    private final String lecturerCode;
    private final String ownerUsername;
    private final String unit;
    private final String title;
    private final String categoryCode;
    private final String category;
    private final BigDecimal baseHours;
    private final int totalAuthors;
    private final String roleCode;
    private final String role;
    private final BigDecimal convertedHours;
    private final int year;
    private final String evidenceCode;
    private final String hemisSheet;
    private final String sourceOrigin;
    private final String statusCode;
    private final String status;
    private final String reviewNote;

    public static ResearchOutputResponse from(ResearchOutputEntity entity) {
        return ResearchOutputResponse.builder()
                .id(entity.getId())
                .lecturerName(entity.getLecturerName())
                .lecturerCode(entity.getLecturerCode())
                .ownerUsername(entity.getOwnerUsername())
                .unit(entity.getUnit())
                .title(entity.getTitle())
                .categoryCode(entity.getCategory().name())
                .category(entity.getCategory().getLabel())
                .baseHours(entity.getBaseHours())
                .totalAuthors(entity.getTotalAuthors())
                .roleCode(entity.getAuthorRole().name())
                .role(entity.getAuthorRole().getLabel())
                .convertedHours(entity.getConvertedHours())
                .year(entity.getPublicationYear())
                .evidenceCode(entity.getEvidenceCode())
                .hemisSheet(entity.getHemisSheet().name())
                .sourceOrigin(entity.getSourceOrigin())
                .statusCode(entity.getStatus().name())
                .status(entity.getStatus().getLabel())
                .reviewNote(entity.getReviewNote())
                .build();
    }
}
