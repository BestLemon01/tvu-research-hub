package com.tvu.research.util;

import com.tvu.research.entity.enums.AuthorRole;
import com.tvu.research.entity.enums.Qd287Category;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Arrays;
import java.util.regex.Pattern;

public final class Qd287CalculatorUtil {

    private static final Pattern AUTHOR_SPLITTER = Pattern.compile("[,;]|\\s+và\\s+|\\s+&\\s+", Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE);

    private Qd287CalculatorUtil() {
        throw new UnsupportedOperationException("Utility class");
    }

    public static BigDecimal calculateHours(Qd287Category category, int totalAuthors, AuthorRole role) {
        BigDecimal base = category.getBaseHours();
        int n = Math.max(1, totalAuthors);
        if (n == 1) {
            return base.setScale(1, RoundingMode.HALF_UP);
        }
        BigDecimal twoThirds = base.multiply(BigDecimal.valueOf(2))
                .divide(BigDecimal.valueOf(3), 6, RoundingMode.HALF_UP);
        BigDecimal sharedPerAuthor = twoThirds.divide(BigDecimal.valueOf(n), 6, RoundingMode.HALF_UP);
        BigDecimal priorityBonus = role.isPriorityShare()
                ? base.divide(BigDecimal.valueOf(3), 6, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return priorityBonus.add(sharedPerAuthor).setScale(1, RoundingMode.HALF_UP);
    }

    public static int countAuthors(String authorsText) {
        if (authorsText == null || authorsText.isBlank()) {
            return 1;
        }
        long count = Arrays.stream(AUTHOR_SPLITTER.split(authorsText))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .count();
        return (int) Math.max(1, count);
    }
}
