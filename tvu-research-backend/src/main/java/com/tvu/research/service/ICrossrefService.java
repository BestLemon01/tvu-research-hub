package com.tvu.research.service;

public interface ICrossrefService {

    CrossrefVerificationResult verifyDoi(String rawDoi);

    record CrossrefVerificationResult(
            String normalizedDoi,
            boolean validSyntax,
            boolean liveChecked,
            boolean foundInCrossref,
            String title,
            String publisher,
            Integer publishedYear,
            String statusNote
    ) {
    }
}
