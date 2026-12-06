package com.tvu.research.service;

import org.springframework.web.multipart.MultipartFile;

public interface IDocumentExtractService {

    ExtractedDocument extractText(MultipartFile file);

    record ExtractedDocument(
            String filename,
            String fileType,
            int characterCount,
            String text
    ) {
    }
}
