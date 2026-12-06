package com.tvu.research.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tvu.research.entity.enums.AiTaskType;
import com.tvu.research.service.IAiGateway;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component("stubAiGateway")
@RequiredArgsConstructor
public class StubAiGatewayImpl implements IAiGateway {

    private final ObjectMapper objectMapper;

    @Override
    public AiGatewayResult generateStructuredJson(AiTaskType taskType, String systemInstruction, String userPrompt) {
        try {
            Map<String, Object> payload = switch (taskType) {
                case QD402_REVIEW -> buildQd402Stub(userPrompt);
                case JOURNAL_TRIAGE -> buildJournalStub(userPrompt);
                case QD287_HEMIS -> buildQd287Stub(userPrompt);
                case EXEC_DASHBOARD -> buildExecStub(userPrompt);
            };
            return new AiGatewayResult("stub", "tvu-deterministic-stub-v1", objectMapper.writeValueAsString(payload));
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize stub AI JSON", ex);
        }
    }

    private Map<String, Object> buildQd402Stub(String prompt) {
        String lower = prompt.toLowerCase();
        List<String> missing = new ArrayList<>();
        if (lower.contains("chưa có xác nhận") || lower.contains("thiếu xác nhận")) {
            missing.add("Mục 3: Lý lịch khoa học thiếu xác nhận của Lãnh đạo Khoa/Đơn vị");
        }
        if (lower.contains("chưa đính kèm") || lower.contains("chưa nộp bản cam kết")) {
            missing.add("Mục 6: Chưa đính kèm Văn bản cam kết không trùng lặp/đạo văn");
        }
        if (lower.contains("không tìm thấy phụ lục")) {
            missing.add("Mục 7: Chưa có phụ lục minh chứng năng lực/sản phẩm tiền đề");
        }

        List<String> contradictions = new ArrayList<>();
        if (lower.contains("scopus") && lower.contains("tạp chí")) {
            contradictions.add("Mục tiêu (Mục 3.1) cam kết bài báo Scopus nhưng Sản phẩm dự kiến (Mục 6) ghi bài báo Tạp chí trường.");
        }

        String recommendation = missing.isEmpty() && contradictions.isEmpty()
                ? "Đủ điều kiện trình xét duyệt (chờ Cán bộ Quản lý NCKH phê duyệt)"
                : "Cần bổ sung hoàn thiện hồ sơ theo Mẫu TMP-04 (chờ Cán bộ Quản lý NCKH xác nhận)";

        Map<String, Object> extracted = new LinkedHashMap<>();
        extracted.put("recommendation", recommendation);
        extracted.put("missingItems", missing);
        extracted.put("contradictions", contradictions);
        extracted.put("proposalDraftNote", missing.isEmpty()
                ? "Hồ sơ cơ bản đầy đủ, đề xuất trình Hội đồng xét duyệt."
                : "Yêu cầu bổ sung (Mẫu TMP-04): " + String.join("; ", missing));

        String markdown = """
                ## 1. Tóm tắt kết quả rà soát hồ sơ QĐ 402
                - **Đề xuất dự thảo:** %s
                - **Số hạng mục thiếu sót phát hiện:** %d | **Số mâu thuẫn nội dung:** %d
                - *Lưu ý kiểm soát an toàn: Kết quả này chỉ là dự thảo tham khảo, không tự động thay đổi trạng thái hồ sơ.*

                ## 2. Chi tiết trích xuất & Cảnh báo lỗi nghiệp vụ
                - **Thiếu sót hồ sơ:** %s
                - **Mâu thuẫn Mục tiêu – Sản phẩm:** %s

                ## 3. Dự thảo Thông báo Mẫu TMP-04 / Hành động đề xuất
                > Kính gửi Chủ nhiệm đề tài, Phòng KH,CN&ĐMST đề nghị bổ sung các hạng mục nêu trên trong vòng 05 ngày làm việc để đủ điều kiện trình Hội đồng xét duyệt theo QĐ 402.
                """.formatted(
                recommendation,
                missing.size(),
                contradictions.size(),
                missing.isEmpty() ? "Không phát hiện mục thiếu nghiêm trọng." : String.join("; ", missing),
                contradictions.isEmpty() ? "Không phát hiện mâu thuẫn." : String.join("; ", contradictions)
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("summary", recommendation);
        out.put("markdownReport", markdown);
        out.put("extractedData", extracted);
        return out;
    }

    private Map<String, Object> buildJournalStub(String prompt) {
        String lower = prompt.toLowerCase();
        List<String> missingSections = new ArrayList<>();
        if (lower.contains("chưa có trong bản thảo") || !lower.contains("title (en)")) {
            missingSections.add("Tiêu đề tiếng Anh");
        }
        if (lower.contains("không tìm thấy trong bản thảo") || !lower.contains("abstract")) {
            missingSections.add("Abstract tiếng Anh");
        }
        if (lower.contains("thiếu chuẩn") || lower.contains("thiếu năm")) {
            missingSections.add("Chuẩn hóa trích dẫn Tài liệu tham khảo (APA/IEEE)");
        }

        Map<String, Object> extracted = new LinkedHashMap<>();
        extracted.put("missingSections", missingSections);
        extracted.put("narrowSpecialties", List.of("Kiểm soát nội bộ COSO", "Quản trị rủi ro SME", "Kiểm toán hoạt động"));
        extracted.put("suggestedKeywords", List.of("COSO", "Internal Control", "SME", "Audit"));
        extracted.put("proposalDraftNote", "Đã kiểm tra thể thức bản thảo; đề xuất ưu tiên chuyên gia phản biện ngoài trường không có COI.");

        String markdown = """
                ## 1. Tóm tắt kết quả sơ loại bản thảo (12 bước)
                - **Trạng thái thể thức:** %s
                - **Số hạng mục cần chỉnh sửa trước phản biện:** %d

                ## 2. Chi tiết kiểm tra cấu trúc & Đối chiếu COI (từ CSDL máy chủ)
                - **Phần còn thiếu / chưa chuẩn:** %s
                - **Chuyên môn hẹp đề xuất:** Kiểm soát nội bộ COSO, Quản trị rủi ro SME, Kiểm toán hoạt động.
                - **Cảnh báo xung đột lợi ích (COI):** Đã được máy chủ kiểm tra deterministic theo học vị và đơn vị công tác.

                ## 3. Dự thảo Thư biên tập cho Thư ký Tòa soạn
                > Kính gửi Tác giả, Tòa soạn đã tiếp nhận bản thảo. Đề nghị tác giả hoàn thiện các mục thể thức còn thiếu trước khi chuyển phản biện kín 2 chiều.
                """.formatted(
                missingSections.isEmpty() ? "Đạt thể thức cơ bản" : "Cần bổ sung thể thức trước khi gửi phản biện",
                missingSections.size(),
                missingSections.isEmpty() ? "Đầy đủ các phần chính." : String.join("; ", missingSections)
        );

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("summary", "Sơ loại bản thảo hoàn tất (" + missingSections.size() + " mục cần lưu ý)");
        out.put("markdownReport", markdown);
        out.put("extractedData", extracted);
        return out;
    }

    private Map<String, Object> buildQd287Stub(String prompt) {
        Map<String, Object> extracted = new LinkedHashMap<>();
        extracted.put("calculationAuthority", "Server deterministic Qd287CalculatorUtil");
        extracted.put("hemisSheets", List.of("NV", "BBKH"));

        String markdown = """
                ## 1. Tóm tắt thẩm định quy đổi giờ NCKH (QĐ 287)
                - Toàn bộ giờ chuẩn quy đổi được tính **100% deterministic bởi máy chủ** theo công thức QĐ 287 (1/3 ưu tiên tác giả chính/liên hệ + 2/3 chia đều).
                - AI chỉ đối soát tính đầy đủ minh chứng và chuẩn hóa mô tả trước khi xuất HEMIS.

                ## 2. Kiểm tra minh chứng & Chuẩn hóa Sheet NV / BBKH
                - Các sản phẩm thiếu mã DOI hoặc số Quyết định nghiệm thu được gắn cờ yêu cầu bổ sung trước kỳ báo cáo Bộ GD&ĐT.
                - Dữ liệu xuất CSV đã tự động gắn UTF-8 BOM và chống CSV Formula Injection.

                ## 3. Hành động đề xuất cho Phòng KH,CN&ĐMST
                - Rà soát các bản ghi ở trạng thái `Chờ thẩm định` (bao gồm bài báo đồng bộ Chiều 2 từ Tạp chí) và xác nhận đạt trước khi xuất file HEMIS.
                """;

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("summary", "Đã đối soát danh mục QĐ 287 & HEMIS dựa trên bảng tính chuẩn từ máy chủ");
        out.put("markdownReport", markdown);
        out.put("extractedData", extracted);
        return out;
    }

    private Map<String, Object> buildExecStub(String prompt) {
        Map<String, Object> extracted = new LinkedHashMap<>();
        extracted.put("dataAuthority", "Server live DB snapshot");
        extracted.put("topActions", List.of(
                "Đôn đốc chủ nhiệm các đề tài quá hạn / còn <= 10 ngày nộp báo cáo tiến độ QĐ 402.",
                "Nhắc phản biện kín đối với các bản thảo Tạp chí vượt ngưỡng 14 ngày tại Bước 6.",
                "Hoàn tất thẩm định các sản phẩm QĐ 287 ở trạng thái Chờ thẩm định để chốt xuất CSV HEMIS."
        ));

        String markdown = """
                ## 1. Tóm tắt điều hành KH&CN toàn trường (từ CSDL trực tiếp)
                - Báo cáo tổng hợp trực tiếp từ trạng thái thời gian thực của Phân hệ 1 (QĐ 402), Phân hệ 2 (Tạp chí 12 bước) và Kho NCKH QĐ 287.

                ## 2. Cảnh báo rủi ro tiến độ & Điểm nghẽn
                - Các đề tài có hạn mốc `<= 10 ngày` hoặc quá hạn (`< 0 ngày`) và các bản thảo phản biện `> 14 ngày` được tính động từ ngày hiện tại trên máy chủ.

                ## 3. Đề xuất 03 chỉ đạo trọng tâm trong tuần cho Ban Giám hiệu
                1. **Đôn đốc tiến độ QĐ 402:** Gửi công văn nhắc việc đối với các đề tài quá hạn nộp báo cáo định kỳ.
                2. **Tháo gỡ nghẽn phản biện Tạp chí:** Thư ký Tòa soạn nhắc hạn hoặc bổ sung phản biện dự phòng cho bài quá 14 ngày.
                3. **Chốt sổ QĐ 287 & HEMIS:** Phòng KH,CN&ĐMST hoàn tất thẩm định các dòng `Chờ thẩm định` trước khi xuất CSV nộp Bộ GD&ĐT.
                """;

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("summary", "Báo cáo điều hành & 03 chỉ đạo ưu tiên đã tổng hợp từ dữ liệu thật");
        out.put("markdownReport", markdown);
        out.put("extractedData", extracted);
        return out;
    }
}
