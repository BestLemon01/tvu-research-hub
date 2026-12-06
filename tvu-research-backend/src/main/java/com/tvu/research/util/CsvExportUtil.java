package com.tvu.research.util;

import com.tvu.research.entity.enums.HemisSheet;
import com.tvu.research.entity.enums.Qd287Category;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;

public final class CsvExportUtil {

    private static final String UTF8_BOM = "\uFEFF";

    private CsvExportUtil() {
        throw new UnsupportedOperationException("Utility class");
    }

    public record HemisCsvRow(
            String lecturerCode,
            String lecturerName,
            String unit,
            String title,
            String categoryOrLevel,
            int year,
            int totalAuthors,
            String authorRole,
            String convertedHours,
            String evidenceCode,
            String status
    ) {
    }

    public static String escapeCsvCell(Object value) {
        String str = value == null ? "" : String.valueOf(value);
        String neutralized = neutralizeFormula(str);
        if (neutralized.contains(",") || neutralized.contains("\"")
                || neutralized.contains("\n") || neutralized.contains("\r")) {
            return "\"" + neutralized.replace("\"", "\"\"") + "\"";
        }
        return neutralized;
    }

    private static String neutralizeFormula(String raw) {
        if (raw.isEmpty()) {
            return raw;
        }
        char first = raw.charAt(0);
        if (isFormulaTrigger(first) || first == '\t' || first == '\r' || first == '\n') {
            return "'" + raw;
        }
        String trimmed = raw.stripLeading();
        if (!trimmed.isEmpty() && isFormulaTrigger(trimmed.charAt(0))) {
            return "'" + raw;
        }
        return raw;
    }

    private static boolean isFormulaTrigger(char c) {
        return c == '=' || c == '+' || c == '-' || c == '@';
    }

    public static byte[] buildHemisCsv(HemisSheet sheet, List<HemisCsvRow> rows) {
        List<String> headers = sheet == HemisSheet.NV
                ? List.of(
                        "Mã cán bộ",
                        "Họ và tên Chủ nhiệm/Tác giả",
                        "Đơn vị",
                        "Tên nhiệm vụ KH&CN",
                        "Cấp quản lý / Loại hình",
                        "Năm thực hiện/nghiệm thu",
                        "Số tác giả",
                        "Vai trò",
                        "Giờ NCKH quy đổi (QĐ 287)",
                        "Số quyết định / Minh chứng",
                        "Trạng thái thẩm định"
                )
                : List.of(
                        "Mã cán bộ",
                        "Họ và tên Tác giả",
                        "Đơn vị",
                        "Tên bài báo khoa học",
                        "Phân loại tạp chí (QĐ 287)",
                        "Năm công bố",
                        "Tổng số tác giả",
                        "Vai trò tác giả",
                        "Giờ NCKH quy đổi (QĐ 287)",
                        "Mã DOI / Minh chứng",
                        "Trạng thái thẩm định"
                );

        StringBuilder sb = new StringBuilder(UTF8_BOM);
        appendRow(sb, headers);
        for (HemisCsvRow row : rows) {
            String levelOrCat = sheet == HemisSheet.NV
                    && Qd287Category.UNIVERSITY_PROJECT.getLabel().equals(row.categoryOrLevel())
                    ? "Cấp Trường (QĐ 402)"
                    : row.categoryOrLevel();
            appendRow(sb, Arrays.asList(
                    row.lecturerCode(),
                    row.lecturerName(),
                    row.unit(),
                    row.title(),
                    levelOrCat,
                    row.year(),
                    row.totalAuthors(),
                    row.authorRole(),
                    row.convertedHours(),
                    row.evidenceCode(),
                    row.status()
            ));
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void appendRow(StringBuilder sb, List<?> cells) {
        for (int i = 0; i < cells.size(); i++) {
            if (i > 0) {
                sb.append(',');
            }
            sb.append(escapeCsvCell(cells.get(i)));
        }
        sb.append("\r\n");
    }
}
