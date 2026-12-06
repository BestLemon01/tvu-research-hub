package com.tvu.research.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "tvu.storage")
public class StorageProperties {

    private String mode = "auto";
    private String localDir = "./data/uploads";
    private String r2Endpoint = "";
    private String r2AccessKeyId = "";
    private String r2SecretAccessKey = "";
    private String r2Bucket = "akaine";
    private String r2Prefix = "private/tvu-research/attachments";
    private long maxFileSizeBytes = 10_485_760L;

    public boolean isR2Enabled() {
        if ("local".equalsIgnoreCase(mode)) {
            return false;
        }
        boolean credsReady = StringUtils.hasText(r2Endpoint)
                && StringUtils.hasText(r2AccessKeyId)
                && StringUtils.hasText(r2SecretAccessKey)
                && StringUtils.hasText(r2Bucket);
        return ("r2".equalsIgnoreCase(mode) || "auto".equalsIgnoreCase(mode)) && credsReady;
    }
}
