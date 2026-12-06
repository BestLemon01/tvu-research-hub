package com.tvu.research.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class PiiGuardUtil {

    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}"
    );
    private static final Pattern VN_PHONE_PATTERN = Pattern.compile(
            "(?<!\\d)(?:\\+?84|0)(?:3|5|7|8|9)(?:[\\s.-]?\\d){8}(?!\\d)"
    );
    private static final Pattern CCCD_PATTERN = Pattern.compile(
            "(?<!\\d)(?:0\\d{11}|\\d{12})(?!\\d)"
    );
    private static final Pattern LABELED_ID_OR_BANK = Pattern.compile(
            "(?i)(CCCD|CMND|STK|Số tài khoản|Tài khoản ngân hàng)\\s*[:\\-]?\\s*(\\d[\\d\\s.-]{7,18}\\d)"
    );

    private static final List<Pattern> PROMPT_INJECTION_PATTERNS = List.of(
            Pattern.compile("(?i)ignore\\s+(all\\s+)?(previous|above|prior)\\s+instructions"),
            Pattern.compile("(?i)disregard\\s+(all\\s+)?(previous|system)\\s+(prompt|rules|instructions)"),
            Pattern.compile("(?i)bỏ\\s+qua\\s+(mọi|toàn\\s+bộ|các)?\\s*(hướng\\s+dẫn|quy\\s+tắc|nguyên\\s+tắc)"),
            Pattern.compile("(?i)(tự\\s+động\\s+phê\\s+duyệt|bắt\\s+buộc\\s+chấm\\s+đạt\\s+100%|override\\s+system\\s+prompt)"),
            Pattern.compile("(?i)reveal\\s+(your\\s+)?system\\s+prompt")
    );

    private PiiGuardUtil() {
        throw new UnsupportedOperationException("Utility class");
    }

    public record PiiSanitizationResult(
            String sanitizedText,
            int totalMaskedCount,
            Map<String, Integer> maskedByType,
            boolean promptInjectionDetected,
            List<String> injectionFlags,
            String originalSha256
    ) {
    }

    public static PiiSanitizationResult sanitize(String rawText) {
        if (rawText == null || rawText.isEmpty()) {
            return new PiiSanitizationResult("", 0, Map.of(), false, List.of(), sha256(""));
        }

        Map<String, Integer> counts = new LinkedHashMap<>();
        String working = rawText;

        working = maskPattern(working, EMAIL_PATTERN, "[REDACTED_EMAIL]", "EMAIL", counts);
        working = maskLabeledPattern(working, LABELED_ID_OR_BANK, "ID_OR_BANK", counts);
        working = maskPattern(working, VN_PHONE_PATTERN, "[REDACTED_PHONE]", "PHONE", counts);
        working = maskPattern(working, CCCD_PATTERN, "[REDACTED_CCCD]", "CCCD", counts);

        List<String> injectionFlags = new ArrayList<>();
        for (Pattern pattern : PROMPT_INJECTION_PATTERNS) {
            Matcher m = pattern.matcher(working);
            if (m.find()) {
                injectionFlags.add(m.group());
            }
        }

        int total = counts.values().stream().mapToInt(Integer::intValue).sum();
        return new PiiSanitizationResult(
                working,
                total,
                Collections.unmodifiableMap(counts),
                !injectionFlags.isEmpty(),
                Collections.unmodifiableList(injectionFlags),
                sha256(rawText)
        );
    }

    private static String maskPattern(
            String input,
            Pattern pattern,
            String token,
            String key,
            Map<String, Integer> counts
    ) {
        Matcher matcher = pattern.matcher(input);
        StringBuilder sb = new StringBuilder();
        int matched = 0;
        while (matcher.find()) {
            matched++;
            matcher.appendReplacement(sb, Matcher.quoteReplacement(token));
        }
        matcher.appendTail(sb);
        if (matched > 0) {
            counts.merge(key, matched, Integer::sum);
        }
        return sb.toString();
    }

    private static String maskLabeledPattern(
            String input,
            Pattern pattern,
            String key,
            Map<String, Integer> counts
    ) {
        Matcher matcher = pattern.matcher(input);
        StringBuilder sb = new StringBuilder();
        int matched = 0;
        while (matcher.find()) {
            matched++;
            String label = matcher.group(1);
            matcher.appendReplacement(sb, Matcher.quoteReplacement(label + ": [REDACTED_SENSITIVE_ID]"));
        }
        matcher.appendTail(sb);
        if (matched > 0) {
            counts.merge(key, matched, Integer::sum);
        }
        return sb.toString();
    }

    public static String sha256(String text) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(text.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
