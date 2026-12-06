package com.tvu.research.util;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

public final class CoiCheckerUtil {

    private static final Pattern TITLE_PREFIX = Pattern.compile(
            "^(?:(?:pgs|gs|ts|ths|ks|cn|bs|gv|ncs)\\.?\\s*)+",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern AUTHOR_SPLITTER = Pattern.compile(
            "[,;]|\\s+và\\s+|\\s+&\\s+",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern MULTI_SPACE = Pattern.compile("\\s+");

    private CoiCheckerUtil() {
        throw new UnsupportedOperationException("Utility class");
    }

    public enum CoiSeverity {
        NONE,
        MEDIUM_NOTE,
        HIGH_WARNING,
        HARD_BLOCK
    }

    public record CoiResult(CoiSeverity severity, String message) {
        public boolean isHardBlock() {
            return severity == CoiSeverity.HARD_BLOCK;
        }
    }

    public static String normalizePersonName(String rawName) {
        if (rawName == null) {
            return "";
        }
        String nfc = Normalizer.normalize(rawName.trim(), Normalizer.Form.NFC);
        String withoutParens = nfc.replaceAll("\\([^)]*\\)", " ").trim();
        String withoutTitles = TITLE_PREFIX.matcher(withoutParens).replaceFirst("").trim();
        return MULTI_SPACE.matcher(withoutTitles).replaceAll(" ").toLowerCase(Locale.ROOT);
    }

    public static CoiResult evaluate(
            String manuscriptAuthors,
            String manuscriptAffiliation,
            String reviewerName,
            String reviewerUnit,
            boolean internalTvu
    ) {
        String normReviewer = normalizePersonName(reviewerName);
        List<String> normAuthors = manuscriptAuthors == null
                ? List.of()
                : Arrays.stream(AUTHOR_SPLITTER.split(manuscriptAuthors))
                        .map(CoiCheckerUtil::normalizePersonName)
                        .filter(s -> !s.isEmpty())
                        .toList();

        if (!normReviewer.isEmpty() && normAuthors.stream().anyMatch(a -> a.equals(normReviewer))) {
            return new CoiResult(
                    CoiSeverity.HARD_BLOCK,
                    "Xung đột lợi ích nghiêm trọng: Chuyên gia trùng danh sách tác giả bản thảo."
            );
        }

        String normAffil = manuscriptAffiliation == null
                ? ""
                : Normalizer.normalize(manuscriptAffiliation, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
        String normRevUnit = reviewerUnit == null
                ? ""
                : Normalizer.normalize(reviewerUnit, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);

        boolean authorAtTvu = normAffil.contains("trưng vương") || normAffil.contains("tvu");
        if (internalTvu && authorAtTvu && !normRevUnit.isEmpty() && normAffil.contains(normRevUnit)) {
            return new CoiResult(
                    CoiSeverity.HIGH_WARNING,
                    "Xung đột lợi ích tiềm ẩn: Cùng đơn vị công tác (" + reviewerUnit + ")."
            );
        }

        if (internalTvu && authorAtTvu) {
            return new CoiResult(
                    CoiSeverity.MEDIUM_NOTE,
                    "Lưu ý: Cùng trường ĐH Trưng Vương (khuyến nghị ưu tiên phản biện độc lập ngoài trường)."
            );
        }

        return new CoiResult(CoiSeverity.NONE, null);
    }
}
