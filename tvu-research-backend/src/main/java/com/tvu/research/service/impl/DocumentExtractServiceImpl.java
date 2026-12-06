package com.tvu.research.service.impl;

import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.service.IDocumentExtractService;
import lombok.extern.slf4j.Slf4j;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.openxml4j.util.ZipSecureFile;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.Writer;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

@Slf4j
@Service
public class DocumentExtractServiceImpl implements IDocumentExtractService {

    private static final int MAX_EXTRACTED_CHARS = 120_000;
    private static final int MAX_PDF_PAGES = 150;

    static {
        ZipSecureFile.setMinInflateRatio(0.05d);
        ZipSecureFile.setMaxEntrySize(25L * 1024 * 1024);
        ZipSecureFile.setMaxTextSize(2L * 1024 * 1024);
    }

    @Override
    public ExtractedDocument extractText(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Tệp tải lên trống. Vui lòng chọn tệp .docx, .pdf, .txt hoặc .md.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.txt";
        String lower = originalName.toLowerCase(Locale.ROOT);

        try {
            String rawText;
            String fileType;

            if (lower.endsWith(".docx")) {
                fileType = "docx";
                rawText = extractDocx(file.getInputStream());
            } else if (lower.endsWith(".pdf")) {
                fileType = "pdf";
                rawText = extractPdf(file.getBytes());
            } else if (lower.endsWith(".txt") || lower.endsWith(".md") || lower.endsWith(".csv")) {
                fileType = lower.substring(lower.lastIndexOf('.') + 1);
                rawText = new String(file.getBytes(), StandardCharsets.UTF_8);
            } else {
                throw new BusinessRuleException("Định dạng tệp không hỗ trợ. Chỉ chấp nhận: .docx, .pdf, .txt, .md, .csv.");
            }

            String cleaned = rawText.replace("\u0000", "").trim();
            if (cleaned.isEmpty()) {
                throw new BusinessRuleException("Không trích xuất được nội dung văn bản từ tệp (có thể tệp chỉ chứa ảnh scan).");
            }
            if (cleaned.length() > MAX_EXTRACTED_CHARS) {
                cleaned = cleaned.substring(0, MAX_EXTRACTED_CHARS);
            }

            log.info("Extracted {} chars from {} ({})", cleaned.length(), originalName, fileType);
            return new ExtractedDocument(originalName, fileType, cleaned.length(), cleaned);
        } catch (BusinessRuleException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Failed to extract text from {}: {}", originalName, ex.getMessage());
            throw new BusinessRuleException("Không thể đọc nội dung tệp '" + originalName + "': tệp bị hỏng, vượt giới hạn giải nén hoặc sai định dạng.");
        }
    }

    private String extractDocx(InputStream inputStream) throws IOException {
        try (XWPFDocument document = new XWPFDocument(inputStream);
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText();
        }
    }

    private String extractPdf(byte[] bytes) throws IOException {
        try (PDDocument document = Loader.loadPDF(bytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setStartPage(1);
            stripper.setEndPage(Math.min(document.getNumberOfPages(), MAX_PDF_PAGES));
            BoundedStringWriter writer = new BoundedStringWriter(MAX_EXTRACTED_CHARS);
            try {
                stripper.writeText(document, writer);
            } catch (LimitReachedException ignored) {
                // Stop reading once MAX_EXTRACTED_CHARS is collected
            }
            return writer.toString();
        }
    }

    private static final class LimitReachedException extends RuntimeException {
    }

    private static final class BoundedStringWriter extends Writer {
        private final StringBuilder buffer = new StringBuilder();
        private final int maxChars;

        private BoundedStringWriter(int maxChars) {
            this.maxChars = maxChars;
        }

        @Override
        public void write(char[] cbuf, int off, int len) {
            int remaining = maxChars - buffer.length();
            if (remaining <= 0) {
                throw new LimitReachedException();
            }
            int toCopy = Math.min(len, remaining);
            buffer.append(cbuf, off, toCopy);
            if (buffer.length() >= maxChars) {
                throw new LimitReachedException();
            }
        }

        @Override
        public void flush() {
        }

        @Override
        public void close() {
        }

        @Override
        public String toString() {
            return buffer.toString();
        }
    }
}
