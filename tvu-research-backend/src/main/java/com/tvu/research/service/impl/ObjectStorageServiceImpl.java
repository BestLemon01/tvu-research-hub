package com.tvu.research.service.impl;

import com.tvu.research.config.StorageProperties;
import com.tvu.research.exception.BusinessRuleException;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.service.IObjectStorageClient;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Slf4j
@Service
public class ObjectStorageServiceImpl implements IObjectStorageClient {

    private final StorageProperties storageProperties;
    private final S3Client s3Client;
    private final Path localRoot;

    public ObjectStorageServiceImpl(StorageProperties storageProperties) {
        this.storageProperties = storageProperties;
        this.localRoot = Paths.get(storageProperties.getLocalDir()).toAbsolutePath().normalize();
        if (storageProperties.isR2Enabled()) {
            this.s3Client = S3Client.builder()
                    .httpClientBuilder(UrlConnectionHttpClient.builder())
                    .endpointOverride(URI.create(storageProperties.getR2Endpoint().trim()))
                    .credentialsProvider(StaticCredentialsProvider.create(
                            AwsBasicCredentials.create(
                                    storageProperties.getR2AccessKeyId().trim(),
                                    storageProperties.getR2SecretAccessKey().trim()
                            )
                    ))
                    .region(Region.of("auto"))
                    .serviceConfiguration(S3Configuration.builder()
                            .pathStyleAccessEnabled(true)
                            .chunkedEncodingEnabled(false)
                            .build())
                    .build();
            log.info("Attachment ObjectStorage initialized in R2 mode (bucket={}, prefix={})",
                    storageProperties.getR2Bucket(), storageProperties.getR2Prefix());
        } else {
            this.s3Client = null;
            log.info("Attachment ObjectStorage initialized in LOCAL mode (dir={})", this.localRoot);
        }
    }

    @PreDestroy
    public void shutdown() {
        if (s3Client != null) {
            try {
                s3Client.close();
            } catch (Exception ignored) {
                // ignore shutdown error
            }
        }
    }

    @Override
    public StoredObject putObject(String relativeKey, byte[] content, String contentType) {
        String cleanRel = sanitizeRelativeKey(relativeKey);
        if (s3Client != null) {
            String prefix = storageProperties.getR2Prefix().replaceAll("^/+|/+$", "");
            String fullKey = prefix.isEmpty() ? cleanRel : prefix + "/" + cleanRel;
            try {
                s3Client.putObject(
                        PutObjectRequest.builder()
                                .bucket(storageProperties.getR2Bucket().trim())
                                .key(fullKey)
                                .contentType(contentType)
                                .contentLength((long) content.length)
                                .build(),
                        RequestBody.fromBytes(content)
                );
                return new StoredObject("R2", fullKey);
            } catch (Exception ex) {
                log.error("Failed to upload attachment to R2 (key={}): {}", fullKey, ex.getMessage());
                throw new BusinessRuleException("Không thể lưu file đính kèm lên kho lưu trữ R2: " + ex.getMessage());
            }
        }

        try {
            Path target = resolveLocalPath(cleanRel);
            Files.createDirectories(target.getParent());
            Files.write(target, content);
            return new StoredObject("LOCAL", cleanRel);
        } catch (IOException ex) {
            log.error("Failed to store local attachment (key={}): {}", cleanRel, ex.getMessage());
            throw new BusinessRuleException("Không thể lưu file đính kèm cục bộ.");
        }
    }

    @Override
    public byte[] getObject(String provider, String storageKey) {
        if ("R2".equalsIgnoreCase(provider)) {
            if (s3Client == null) {
                throw new BusinessRuleException("Kho lưu trữ R2 chưa được cấu hình để tải tệp này.");
            }
            try {
                ResponseBytes<GetObjectResponse> bytes = s3Client.getObjectAsBytes(
                        GetObjectRequest.builder()
                                .bucket(storageProperties.getR2Bucket().trim())
                                .key(storageKey)
                                .build()
                );
                return bytes.asByteArray();
            } catch (NoSuchKeyException ex) {
                throw new ResourceNotFoundException("Không tìm thấy tệp minh chứng trên kho lưu trữ R2.");
            } catch (Exception ex) {
                log.error("Failed to download attachment from R2 (key={}): {}", storageKey, ex.getMessage());
                throw new BusinessRuleException("Không thể tải tệp minh chứng từ kho R2.");
            }
        }

        try {
            Path target = resolveLocalPath(storageKey);
            if (!Files.exists(target)) {
                throw new ResourceNotFoundException("Không tìm thấy tệp minh chứng cục bộ.");
            }
            return Files.readAllBytes(target);
        } catch (ResourceNotFoundException ex) {
            throw ex;
        } catch (IOException ex) {
            log.error("Failed to read local attachment (key={}): {}", storageKey, ex.getMessage());
            throw new BusinessRuleException("Không thể đọc tệp minh chứng.");
        }
    }

    @Override
    public void deleteObject(String provider, String storageKey) {
        if ("R2".equalsIgnoreCase(provider)) {
            if (s3Client == null) {
                return;
            }
            try {
                s3Client.deleteObject(
                        DeleteObjectRequest.builder()
                                .bucket(storageProperties.getR2Bucket().trim())
                                .key(storageKey)
                                .build()
                );
            } catch (Exception ex) {
                log.warn("Could not delete object from R2 (key={}): {}", storageKey, ex.getMessage());
            }
            return;
        }

        try {
            Path target = resolveLocalPath(storageKey);
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            log.warn("Could not delete local attachment (key={}): {}", storageKey, ex.getMessage());
        }
    }

    private String sanitizeRelativeKey(String key) {
        String normalized = key.replace("\\", "/").replaceAll("^/+", "");
        if (normalized.contains("..") || normalized.isBlank()) {
            throw new BusinessRuleException("Đường dẫn lưu trữ không hợp lệ.");
        }
        return normalized;
    }

    private Path resolveLocalPath(String relativeKey) {
        Path resolved = localRoot.resolve(sanitizeRelativeKey(relativeKey)).normalize();
        if (!resolved.startsWith(localRoot)) {
            throw new BusinessRuleException("Đường dẫn tệp vượt phạm vi thư mục lưu trữ.");
        }
        return resolved;
    }
}
