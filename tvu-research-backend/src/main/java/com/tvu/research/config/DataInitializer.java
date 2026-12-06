package com.tvu.research.config;

import com.tvu.research.entity.*;
import com.tvu.research.entity.enums.*;
import com.tvu.research.repository.*;
import com.tvu.research.util.JsonListUtil;
import com.tvu.research.util.Qd287CalculatorUtil;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    public static final String DEFAULT_DEMO_PASSWORD = "Tvu@2026!";

    private final UserRepository userRepository;
    private final ResearchProjectRepository projectRepository;
    private final JournalManuscriptRepository manuscriptRepository;
    private final ReviewerRepository reviewerRepository;
    private final ResearchOutputRepository outputRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${tvu.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${tvu.bootstrap.admin-username:}")
    private String bootstrapAdminUsername;

    @Value("${tvu.bootstrap.admin-password:}")
    private String bootstrapAdminPassword;

    @Value("${tvu.bootstrap.admin-fullname:Quản trị Hệ thống TVU}")
    private String bootstrapAdminFullName;

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            bootstrapProductionAdminIfNeeded();
            log.info("Demo data seeding disabled (tvu.seed.enabled=false).");
            return;
        }
        seedUsers();
        seedReviewers();
        seedProjectsAndManuscripts();
        seedOutputs();
        seedAuditLogs();
    }

    private void bootstrapProductionAdminIfNeeded() {
        if (userRepository.count() > 0) {
            return;
        }
        if (!StringUtils.hasText(bootstrapAdminUsername) || !StringUtils.hasText(bootstrapAdminPassword)) {
            log.warn("No users exist in database and TVU_BOOTSTRAP_ADMIN_USER/PASS are not set.");
            return;
        }
        if (bootstrapAdminPassword.length() < 10) {
            throw new IllegalStateException("TVU_BOOTSTRAP_ADMIN_PASS must be at least 10 characters.");
        }
        String normalizedUsername = bootstrapAdminUsername.trim().toLowerCase();
        userRepository.save(UserEntity.builder()
                .username(normalizedUsername)
                .passwordHash(passwordEncoder.encode(bootstrapAdminPassword))
                .fullName(bootstrapAdminFullName.trim())
                .title("Quản trị Hệ thống")
                .unit("Quản trị Hệ thống")
                .lecturerCode("GV-ADMIN-001")
                .role(UserRole.SYSTEM_ADMIN)
                .build());
        log.info("Bootstrapped initial production SYSTEM_ADMIN account '{}'", normalizedUsername);
    }

    private void seedUsers() {
        String encoded = passwordEncoder.encode(DEFAULT_DEMO_PASSWORD);
        if (userRepository.count() == 0) {
            userRepository.saveAll(List.of(
                    UserEntity.builder()
                            .username("nghi.nt")
                            .passwordHash(encoded)
                            .fullName("ThS. Nguyễn Thanh Nghị")
                            .title("Giảng viên · Chủ nhiệm Đề tài")
                            .unit("Khoa Luật")
                            .lecturerCode("GV-LUAT-005")
                            .role(UserRole.PI)
                            .build(),
                    UserEntity.builder()
                            .username("son.nq")
                            .passwordHash(encoded)
                            .fullName("PGS. TS Ngô Quang Sơn")
                            .title("Trưởng phòng KH,CN&ĐMST")
                            .unit("Phòng KH,CN&ĐMST")
                            .lecturerCode("GV-KHCN-001")
                            .role(UserRole.RESEARCH_MANAGER)
                            .build(),
                    UserEntity.builder()
                            .username("mai.dtt")
                            .passwordHash(encoded)
                            .fullName("ThS. Đặng Thị Thanh Mai")
                            .title("Tổng Biên tập Tạp chí Khoa học")
                            .unit("Tạp chí Khoa học")
                            .lecturerCode("GV-TCKH-001")
                            .role(UserRole.JOURNAL_MANAGER)
                            .build(),
                    UserEntity.builder()
                            .username("oanh.nh")
                            .passwordHash(encoded)
                            .fullName("TS. Nguyễn Huy Oanh")
                            .title("Ban Giám hiệu Trường ĐH Trưng Vương")
                            .unit("Ban Giám hiệu")
                            .lecturerCode("GV-BGH-001")
                            .role(UserRole.EXECUTIVE_BOARD)
                            .build()
            ));
            log.info("Seeded base TVU ResearchHub accounts");
        }
        if (!userRepository.existsByUsernameIgnoreCase("chuyenvien.khcn")) {
            userRepository.save(UserEntity.builder()
                    .username("chuyenvien.khcn")
                    .passwordHash(encoded)
                    .fullName("TS. Nguyễn Khắc Thiện")
                    .title("Chuyên viên Phòng KH,CN&ĐMST")
                    .unit("Phòng KH,CN&ĐMST")
                    .lecturerCode("GV-KHCN-002")
                    .role(UserRole.RESEARCH_SPECIALIST)
                    .build());
        }
        if (!userRepository.existsByUsernameIgnoreCase("chuyenvien.tapchi")) {
            userRepository.save(UserEntity.builder()
                    .username("chuyenvien.tapchi")
                    .passwordHash(encoded)
                    .fullName("ThS. Lê Minh Phương")
                    .title("Chuyên viên Tạp chí Khoa học")
                    .unit("Tạp chí Khoa học")
                    .lecturerCode("GV-TCKH-002")
                    .role(UserRole.JOURNAL_SPECIALIST)
                    .build());
        }
        if (!userRepository.existsByUsernameIgnoreCase("admin.tvu")) {
            String adminCode = userRepository.existsByLecturerCodeIgnoreCase("GV-ADMIN-001")
                    ? "GV-ADMIN-LOCAL"
                    : "GV-ADMIN-001";
            userRepository.save(UserEntity.builder()
                    .username("admin.tvu")
                    .passwordHash(encoded)
                    .fullName("Quản trị Hệ thống TVU")
                    .title("Quản trị Hệ thống")
                    .unit("Quản trị Hệ thống")
                    .lecturerCode(adminCode)
                    .role(UserRole.SYSTEM_ADMIN)
                    .build());
            log.info("Seeded local dev SYSTEM_ADMIN account 'admin.tvu'");
        }
    }

    private void seedReviewers() {
        if (reviewerRepository.count() > 0) {
            return;
        }
        reviewerRepository.saveAll(List.of(
                ReviewerEntity.builder()
                        .name("PGS.TS. Lê Văn Hưng")
                        .academicTitle("Phó Giáo sư, Tiến sĩ")
                        .affiliation("Đại học Kinh tế Quốc dân")
                        .internalTvu(false)
                        .unit("Viện Kế toán - Kiểm toán")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Kiểm soát nội bộ COSO", "Kiểm toán hoạt động doanh nghiệp SME", "Quản trị rủi ro tài chính")))
                        .keywordsJson(JsonListUtil.toJson(List.of("COSO", "Kiểm soát nội bộ", "SME", "Kiểm toán")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Nguyễn Thu Thủy")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Học viện Tài chính")
                        .internalTvu(false)
                        .unit("Khoa Kế toán")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Kế toán quản trị doanh nghiệp sản xuất", "Kiểm soát chi phí & hàng tồn kho")))
                        .keywordsJson(JsonListUtil.toJson(List.of("Kế toán quản trị", "Kiểm soát nội bộ", "Thông tư 133")))
                        .activeReviews(2)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Trần Thị Lan Anh")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Trường Đại học Trưng Vương")
                        .internalTvu(true)
                        .unit("Khoa Kinh tế - QTKD")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Quản trị chuỗi cung ứng", "Chuyển đổi số doanh nghiệp vừa và nhỏ")))
                        .keywordsJson(JsonListUtil.toJson(List.of("Chuỗi cung ứng", "Chuyển đổi số", "SME")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("PGS.TS. Nguyễn Hữu Quang")
                        .academicTitle("Phó Giáo sư, Tiến sĩ")
                        .affiliation("Trường Đại học Luật Hà Nội")
                        .internalTvu(false)
                        .unit("Khoa Pháp luật Kinh tế")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Luật Kinh tế & Thương mại", "Pháp lý chuyển đổi số & AI")))
                        .keywordsJson(JsonListUtil.toJson(List.of("Luật Kinh tế", "Án lệ", "AI pháp lý")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Phạm Minh Đức")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Đại học Bách khoa Hà Nội")
                        .internalTvu(false)
                        .unit("Trường CNTT & Truyền thông")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Hệ thống nhúng & IoT nông nghiệp", "Thị giác máy tính ứng dụng")))
                        .keywordsJson(JsonListUtil.toJson(List.of("ESP32", "MQTT", "IoT", "Thị giác máy tính")))
                        .activeReviews(0)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Nguyễn Thị Lan Phương")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Trường Đại học Ngoại ngữ - ĐHQGHN")
                        .internalTvu(false)
                        .unit("Khoa Sau đại học")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Tiếng Anh chuyên ngành (ESP)", "Thiết kế học liệu số SCORM")))
                        .keywordsJson(JsonListUtil.toJson(List.of("ESP", "Học liệu số", "Giảng dạy tương tác")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("PGS.TS. Lê Hùng Sơn")
                        .academicTitle("Phó Giáo sư, Tiến sĩ")
                        .affiliation("Trường Đại học Trưng Vương")
                        .internalTvu(true)
                        .unit("Ban Giám hiệu")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Quản trị chiến lược đại học", "Chủ tịch HĐ tuyển chọn đề tài NCKH (QĐ 597/QĐ-ĐHTV)")))
                        .keywordsJson(JsonListUtil.toJson(List.of("QĐ 597", "Quản trị đại học", "Nhóm nghiên cứu mạnh")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("PGS.TS. Hoàng Minh Thảo")
                        .academicTitle("Phó Giáo sư, Tiến sĩ")
                        .affiliation("Trường Đại học Trưng Vương")
                        .internalTvu(true)
                        .unit("Hội đồng Khoa học & Đào tạo")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Phản biện 1 HĐ tuyển chọn QĐ 597", "Quản lý khoa học & công nghệ")))
                        .keywordsJson(JsonListUtil.toJson(List.of("QĐ 402", "QĐ 597", "Thẩm định đề tài")))
                        .activeReviews(2)
                        .build(),
                ReviewerEntity.builder()
                        .name("PGS.TS. An Như Hải")
                        .academicTitle("Phó Giáo sư, Tiến sĩ")
                        .affiliation("Trường Đại học Trưng Vương")
                        .internalTvu(true)
                        .unit("Viện Đào tạo sau Đại học")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Phản biện 2 HĐ tuyển chọn QĐ 597", "Đào tạo sau đại học & phương pháp nghiên cứu")))
                        .keywordsJson(JsonListUtil.toJson(List.of("Sau đại học", "QĐ 597", "Phương pháp nghiên cứu")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Nguyễn Tuấn Anh")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Trường Đại học Công nghệ Giao thông vận tải")
                        .internalTvu(false)
                        .unit("Khoa Công nghệ")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Ủy viên ngoài trường HĐ tuyển chọn QĐ 597", "Ứng dụng công nghệ số & trí tuệ nhân tạo")))
                        .keywordsJson(JsonListUtil.toJson(List.of("AI ứng dụng", "Chuyển đổi số", "QĐ 597")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Hà Văn Tuấn")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Học viện Chính trị Quốc gia Hồ Chí Minh")
                        .internalTvu(false)
                        .unit("Viện Kinh tế Chính trị")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Ủy viên ngoài trường HĐ tuyển chọn QĐ 597", "Kinh tế hội nhập & nông nghiệp công nghệ cao")))
                        .keywordsJson(JsonListUtil.toJson(List.of("Hội nhập kinh tế", "Nông nghiệp công nghệ cao", "Dệt may")))
                        .activeReviews(1)
                        .build(),
                ReviewerEntity.builder()
                        .name("TS. Nguyễn Khắc Thiện")
                        .academicTitle("Tiến sĩ")
                        .affiliation("Trường Đại học Trưng Vương")
                        .internalTvu(true)
                        .unit("Phòng KH,CN&ĐMST")
                        .narrowSpecialtiesJson(JsonListUtil.toJson(List.of("Thư ký HĐ tuyển chọn QĐ 597", "Quản lý đề tài KH&CN & Cuộc thi AI QĐ 754")))
                        .keywordsJson(JsonListUtil.toJson(List.of("QĐ 597", "QĐ 754", "KHCN-ĐMST")))
                        .activeReviews(1)
                        .build()
        ));
    }

    private void seedProjectsAndManuscripts() {
        if (projectRepository.count() > 0 || manuscriptRepository.count() > 0) {
            return;
        }
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));

        JournalManuscriptEntity ms1 = manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2026-018")
                .titleVi("Tối ưu hóa quy trình kiểm soát nội bộ tại doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc")
                .titleEn("")
                .authors("ThS. Hoàng Thị Mai, CN. Nguyễn Văn Long")
                .correspondingAuthor("ThS. Hoàng Thị Mai")
                .ownerUsername("mai.ht")
                .affiliation("Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương")
                .field("Kế toán & Kiểm toán")
                .step(2)
                .submittedDate(today.minusDays(6))
                .stepUpdatedAt(today.minusDays(5))
                .similarityPercent(11)
                .abstractVi("Nghiên cứu khảo sát thực trạng kiểm soát nội bộ theo khung COSO tại 45 doanh nghiệp sản xuất vừa và nhỏ.")
                .keywordsJson(JsonListUtil.toJson(List.of("Kiểm soát nội bộ", "Khung COSO", "Doanh nghiệp SME")))
                .rawManuscriptText("""
                        TIÊU ĐỀ (TIẾNG VIỆT): Tối ưu hóa quy trình kiểm soát nội bộ tại doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc
                        TIÊU ĐỀ (TIẾNG ANH): [Chưa có trong bản thảo]
                        TÁC GIẢ: ThS. Hoàng Thị Mai (Khoa Kinh tế - QTKD, Trường ĐH Trưng Vương); CN. Nguyễn Văn Long
                        TÓM TẮT (TIẾNG VIỆT): Nghiên cứu khảo sát thực trạng kiểm soát nội bộ theo khung COSO tại 45 doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc.
                        ABSTRACT (TIẾNG ANH): [Không tìm thấy trong bản thảo]
                        1. ĐẶT VẤN ĐỀ: Kiểm soát nội bộ đóng vai trò then chốt...
                        2. PHƯƠNG PHÁP NGHIÊN CỨU: Thống kê mô tả và phỏng vấn sâu 15 kế toán trưởng...
                        3. KẾT QUẢ VÀ THẢO LUẬN: 62% doanh nghiệp chưa có phần mềm quản trị kho...
                        TÀI LIỆU THAM KHẢO: [1] COSO (2013); [2] Thông tư 133/2016/TT-BTC (thiếu chuẩn trích dẫn APA/IEEE).
                        """)
                .assignedReviewersJson("[]")
                .syncedToProject(false)
                .build());

        manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2026-016")
                .titleVi("Ứng dụng AI trong cá nhân hóa lộ trình học tập môn Pháp luật đại cương cho sinh viên năm nhất")
                .titleEn("Applying AI for Personalized Learning Pathways in General Law for First-Year University Students")
                .authors("TS. Bùi Đức Thịnh")
                .correspondingAuthor("TS. Bùi Đức Thịnh")
                .ownerUsername("thinh.bd")
                .affiliation("Khoa Luật, Trường Đại học Trưng Vương")
                .field("Pháp luật & Công nghệ giáo dục")
                .step(6)
                .submittedDate(today.minusDays(40))
                .stepUpdatedAt(today.minusDays(19))
                .similarityPercent(7)
                .abstractVi("Thử nghiệm mô hình gợi ý bài tập thích ứng dựa trên kết quả kiểm tra đầu vào của 210 sinh viên năm nhất.")
                .keywordsJson(JsonListUtil.toJson(List.of("Cá nhân hóa học tập", "Pháp luật đại cương", "AI trong giáo dục")))
                .rawManuscriptText("Bản thảo MS-2026-016 đang ở Bước 6 phản biện kín, quá ngưỡng 14 ngày chưa đủ 02 phiếu phản biện.")
                .assignedReviewersJson(JsonListUtil.toJson(List.of("PGS.TS. Nguyễn Hữu Quang (ĐH Luật Hà Nội)", "TS. Đặng Minh Châu (ĐH Quốc gia HN)")))
                .syncedToProject(false)
                .build());

        JournalManuscriptEntity ms3 = manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2026-014")
                .titleVi("Phát triển học liệu số tương tác cho học phần Tiếng Anh chuyên ngành Điều dưỡng")
                .titleEn("Developing Interactive Digital Learning Materials for English for Nursing")
                .authors("ThS. Đỗ Thu Hà, ThS. Lê Thanh Tâm")
                .correspondingAuthor("ThS. Đỗ Thu Hà")
                .ownerUsername("ha.dt")
                .affiliation("Khoa Ngôn ngữ & Y tế, Trường Đại học Trưng Vương")
                .field("Phương pháp giảng dạy & Y tế")
                .step(10)
                .submittedDate(today.minusDays(80))
                .stepUpdatedAt(today.minusDays(4))
                .similarityPercent(6)
                .abstractVi("Thiết kế 12 bài học tương tác chuẩn SCORM mô phỏng giao tiếp lâm sàng Điều dưỡng song ngữ Anh - Việt.")
                .keywordsJson(JsonListUtil.toJson(List.of("Tiếng Anh chuyên ngành", "Điều dưỡng", "Học liệu số SCORM")))
                .rawManuscriptText("Bản thảo MS-2026-014 liên thông từ TVU-2026-05, đã duyệt đăng Bước 10, sẵn sàng cấp DOI ở Bước 12.")
                .assignedReviewersJson(JsonListUtil.toJson(List.of("TS. Nguyễn Thị Lan Phương (ĐH Ngoại ngữ)", "TS. Phạm Quốc Việt (ĐH Y Dược)")))
                .linkedProjectCode("TVU-2026-05")
                .syncedToProject(false)
                .build());

        JournalManuscriptEntity ms6 = manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2026-009")
                .titleVi("Mô hình dự báo rủi ro tín dụng doanh nghiệp nhỏ và vừa bằng học máy")
                .titleEn("Credit Risk Prediction for SMEs Using Machine Learning Models")
                .authors("TS. Vũ Quốc Bảo")
                .correspondingAuthor("TS. Vũ Quốc Bảo")
                .ownerUsername("son.nq")
                .affiliation("Khoa Tài chính - Ngân hàng, Trường Đại học Trưng Vương")
                .field("Tài chính định lượng & Học máy")
                .step(12)
                .submittedDate(today.minusDays(170))
                .stepUpdatedAt(today.minusDays(10))
                .similarityPercent(5)
                .abstractVi("Ứng dụng XGBoost và SHAP trên dữ liệu 420 doanh nghiệp vừa và nhỏ đạt AUC 0,89.")
                .keywordsJson(JsonListUtil.toJson(List.of("Rủi ro tín dụng", "SME", "XGBoost", "SHAP")))
                .rawManuscriptText("Bài báo đã xuất bản Tập 12, Số 04 và đồng bộ mã DOI về đề tài TVU-2026-06.")
                .assignedReviewersJson(JsonListUtil.toJson(List.of("PGS.TS. Hoàng Xuân Bình (HV Ngân hàng)")))
                .linkedProjectCode("TVU-2026-06")
                .doi("10.64223/tvu-j.2026.04.012")
                .volumeIssue("Tập 12, Số 04")
                .publicationYear(2026)
                .syncedToProject(true)
                .build());

        JournalManuscriptEntity ms7 = manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2025-021")
                .titleVi("Nâng cao chất lượng lao động ngành dệt may Việt Nam trong hội nhập kinh tế quốc tế: Nghiên cứu trường hợp Công ty may Hồ Gươm")
                .titleEn("Enhancing Labor Quality in Vietnam's Garment Industry under International Economic Integration: Case Study at Ho Guom Garment JSC")
                .authors("TS. Nguyễn Huy Oanh, ThS. Trần Văn Minh")
                .correspondingAuthor("TS. Nguyễn Huy Oanh")
                .ownerUsername("oanh.nh")
                .affiliation("Khoa Kinh tế, Trường Đại học Trưng Vương")
                .field("Kinh tế & Quản trị nguồn nhân lực")
                .step(4)
                .submittedDate(today.minusDays(22))
                .stepUpdatedAt(today.minusDays(6))
                .similarityPercent(9)
                .abstractVi("Nghiên cứu gắn với đề tài ĐHTV-02/2025 (QĐ 648/QĐ-ĐHTV ngày 08/08/2025), đánh giá thực trạng tay nghề, năng suất và tiêu chuẩn lao động xanh tại Công ty may Hồ Gươm.")
                .keywordsJson(JsonListUtil.toJson(List.of("Chất lượng lao động", "Ngành dệt may", "Công ty may Hồ Gươm", "QĐ 648")))
                .rawManuscriptText("Bản thảo MS-2025-021 trích xuất từ kết quả bước đầu đề tài ĐHTV-02/2025 theo QĐ 648/QĐ-ĐHTV (kinh phí 45 triệu đồng, Khoa Kinh tế). Tỷ lệ trùng lặp 9%, đã vượt qua sơ loại cấu trúc Việt/Anh.")
                .assignedReviewersJson(JsonListUtil.toJson(List.of("TS. Hà Văn Tuấn (HV Chính trị Quốc gia HCM)")))
                .linkedProjectCode("ĐHTV-02/2025")
                .syncedToProject(false)
                .build());

        manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2025-022")
                .titleVi("Mô hình tổ chức và đánh giá hiệu quả nhóm nghiên cứu mạnh tại trường đại học định hướng ứng dụng")
                .titleEn("Organization and Performance Evaluation Model of Strong Research Groups in Application-Oriented Universities")
                .authors("PGS.TS. Lê Hùng Sơn, TS. Nguyễn Khắc Thiện")
                .correspondingAuthor("PGS.TS. Lê Hùng Sơn")
                .ownerUsername("son.nq")
                .affiliation("Trường Đại học Trưng Vương")
                .field("Quản trị đại học & Chính sách KH&CN")
                .step(8)
                .submittedDate(today.minusDays(58))
                .stepUpdatedAt(today.minusDays(3))
                .similarityPercent(8)
                .abstractVi("Tổng kết bộ tiêu chí xét chọn, công nhận và đánh giá nhóm nghiên cứu tiềm năng, nhóm nghiên cứu mạnh theo QĐ 430/QĐ-ĐHTV ngày 22/07/2024.")
                .keywordsJson(JsonListUtil.toJson(List.of("Nhóm nghiên cứu mạnh", "Nhóm nghiên cứu tiềm năng", "QĐ 430", "KPI khoa học")))
                .rawManuscriptText("Bản thảo MS-2025-022 đang ở Bước 8 chỉnh sửa theo ý kiến phản biện kín vòng 1, phân tích đối chiếu QĐ 430/QĐ-ĐHTV với Nghị định 109/2022/NĐ-CP.")
                .assignedReviewersJson(JsonListUtil.toJson(List.of("PGS.TS. Hoàng Minh Thảo (ĐH Trưng Vương)", "TS. Nguyễn Tuấn Anh (ĐH Công nghệ GTVT)")))
                .linkedProjectCode("ĐHTV-NCM-01/2025")
                .syncedToProject(false)
                .build());

        manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2026-023")
                .titleVi("Thúc đẩy hoạt động nghiên cứu khoa học của học viên, sinh viên gắn với liêm chính học thuật theo QĐ 548/QĐ-ĐHTV")
                .titleEn("Promoting Student Scientific Research with Academic Integrity under Decision 548/QD-DHTV")
                .authors("ThS. Nguyễn Thanh Nghị, SV. Phạm Minh Anh")
                .correspondingAuthor("ThS. Nguyễn Thanh Nghị")
                .ownerUsername("nghi.nt")
                .affiliation("Khoa Luật, Trường Đại học Trưng Vương")
                .field("Giáo dục đại học & Liêm chính học thuật")
                .step(1)
                .submittedDate(today.minusDays(2))
                .stepUpdatedAt(today.minusDays(2))
                .similarityPercent(12)
                .abstractVi("Phân tích cơ chế khuyến khích, quyền sở hữu trí tuệ và quy trình xét giải thưởng NCKH học viên, sinh viên theo QĐ 548/QĐ-ĐHTV ngày 26/09/2024.")
                .keywordsJson(JsonListUtil.toJson(List.of("NCKH sinh viên", "QĐ 548", "Sở hữu trí tuệ", "Liêm chính học thuật")))
                .rawManuscriptText("Bản thảo MS-2026-023 vừa nộp Bước 1 (Tiếp nhận), đang chờ kiểm tra thể thức và tỷ lệ tương đồng.")
                .assignedReviewersJson("[]")
                .linkedProjectCode("ĐHTV-SV-01/2025")
                .syncedToProject(false)
                .build());

        manuscriptRepository.save(JournalManuscriptEntity.builder()
                .code("MS-2026-024")
                .titleVi("Khung đánh giá sản phẩm ứng dụng trí tuệ nhân tạo trong giảng dạy và quản trị đại học từ Cuộc thi AI ĐHTV 2026")
                .titleEn("Evaluation Framework for Applied AI Solutions in Teaching and University Governance from TVU AI Contest 2026")
                .authors("TS. Nguyễn Khắc Thiện, ThS. Trịnh Minh Trường")
                .correspondingAuthor("TS. Nguyễn Khắc Thiện")
                .ownerUsername("son.nq")
                .affiliation("Phòng KH,CN&ĐMST, Trường Đại học Trưng Vương")
                .field("Trí tuệ nhân tạo & Quản trị đại học")
                .step(6)
                .submittedDate(today.minusDays(18))
                .stepUpdatedAt(today.minusDays(15))
                .similarityPercent(6)
                .abstractVi("Đề xuất bộ tiêu chí chấm điểm tính ứng dụng, an toàn dữ liệu và liêm chính AI dựa trên Thể lệ Cuộc thi Ứng dụng trí tuệ nhân tạo theo QĐ 754/QĐ-ĐHTV ngày 05/10/2026.")
                .keywordsJson(JsonListUtil.toJson(List.of("Cuộc thi AI", "QĐ 754", "Trí tuệ nhân tạo", "Đánh giá ứng dụng")))
                .rawManuscriptText("""
                        TIÊU ĐỀ (TIẾNG VIỆT): Khung đánh giá sản phẩm ứng dụng trí tuệ nhân tạo trong giảng dạy và quản trị đại học từ Cuộc thi AI ĐHTV 2026
                        TIÊU ĐỀ (TIẾNG ANH): Evaluation Framework for Applied AI Solutions in Teaching and University Governance from TVU AI Contest 2026
                        CĂN CỨ PHÁP LÝ: Quyết định số 754/QĐ-ĐHTV ngày 05/10/2026 ban hành Thể lệ Cuộc thi Ứng dụng trí tuệ nhân tạo (AI); Quyết định số 329/QĐ-ĐHTV về chức năng, nhiệm vụ và quyền hạn các đơn vị.
                        TÓM TẮT: Bài báo tổng hợp tiêu chí kỹ thuật, đạo đức AI, bảo mật PII và hiệu quả triển khai thực tế tại Trường Đại học Trưng Vương.
                        """)
                .assignedReviewersJson(JsonListUtil.toJson(List.of("TS. Nguyễn Tuấn Anh (ĐH Công nghệ GTVT)", "TS. Phạm Minh Đức (ĐH Bách khoa HN)")))
                .linkedProjectCode("ĐHTV-AI-2026-01")
                .syncedToProject(false)
                .build());

        ResearchProjectEntity prj1 = ResearchProjectEntity.builder()
                .code("TVU-2026-01")
                .title("Ứng dụng mô hình ngôn ngữ lớn hỗ trợ phân tích văn bản pháp quy trong giảng dạy Luật Kinh tế tại Trường ĐH Trưng Vương")
                .principalInvestigator("ThS. Nguyễn Thanh Nghị")
                .ownerUsername("nghi.nt")
                .unit("Khoa Luật")
                .field("Pháp luật & Công nghệ giáo dục")
                .stage(Qd402Stage.TIEP_NHAN)
                .startDate(today.minusDays(50))
                .deadlineDate(today.plusDays(14))
                .budgetMillions(BigDecimal.valueOf(48))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Trợ lý AI tra cứu án lệ", "01 Bài báo Tạp chí KH ĐH Trưng Vương")))
                .abstractText("Đề tài xây dựng bộ dữ liệu văn bản pháp quy chuyên ngành Luật Kinh tế kết hợp RAG.")
                .keywordsJson(JsonListUtil.toJson(List.of("Luật Kinh tế", "LLM", "RAG", "Giáo dục đại học")))
                .rawDossierText("""
                        HỒ SƠ ĐĂNG KÝ ĐỀ TÀI KH&CN CẤP TRƯỜNG (QĐ 402)
                        1. Đơn đăng ký: Đã ký. Chủ nhiệm: ThS. Nguyễn Thanh Nghị - Khoa Luật. Tổng kinh phí: 48.000.000 VNĐ.
                        2. Thuyết minh: Mục tiêu (Mục 3.1) ghi xuất bản 02 bài Scopus Q2; Sản phẩm dự kiến (Mục 6) ghi 01 bài Tạp chí trường.
                        3. Lý lịch khoa học: Chưa có xác nhận của Trưởng Khoa Luật (thiếu chữ ký, dấu trang 4).
                        4. Dự toán kinh phí: Gộp chung 32.000.000 VNĐ chi thuê chuyên gia, chưa tách định mức.
                        5. Biên bản họp Khoa Luật: Số 12/BB-KL.
                        6. Văn bản cam kết không trùng lặp/đạo văn: Chưa đính kèm.
                        7. Minh chứng sản phẩm tiền đề: Không tìm thấy phụ lục.
                        """)
                .build();
        addChecklist(prj1, new String[][]{
                {"c1", "1. Đơn đăng ký thực hiện đề tài", "DAT", "Đầy đủ chữ ký Chủ nhiệm."},
                {"c2", "2. Thuyết minh đề cương chi tiết", "CAN_LAM_RO", "Mâu thuẫn mục tiêu Scopus Q2 và sản phẩm Tạp chí trường."},
                {"c3", "3. Lý lịch khoa học có xác nhận", "CHUA_DAT", "Thiếu xác nhận của Trưởng Khoa Luật."},
                {"c4", "4. Dự toán kinh phí chi tiết", "CAN_LAM_RO", "Chưa tách định mức theo quy chế chi tiêu nội bộ."},
                {"c5", "5. Biên bản họp đề xuất đơn vị", "DAT", "Biên bản số 12/BB-KL hợp lệ."},
                {"c6", "6. Cam kết không trùng lặp/đạo văn", "CHUA_DAT", "Chưa nộp bản cam kết."},
                {"c7", "7. Minh chứng sản phẩm tiền đề", "CAN_LAM_RO", "Chưa bổ sung minh chứng công bố liên quan."}
        });
        projectRepository.save(prj1);

        ResearchProjectEntity prj2 = ResearchProjectEntity.builder()
                .code("TVU-2026-02")
                .title("Nghiên cứu giải pháp chuyển đổi số quản trị chuỗi cung ứng nông sản sạch vùng trung du Bắc Bộ")
                .principalInvestigator("TS. Trần Thị Lan Anh")
                .ownerUsername("son.nq")
                .unit("Khoa Kinh tế - QTKD")
                .field("Quản trị Kinh doanh & Chuỗi cung ứng")
                .stage(Qd402Stage.XET_DUYET)
                .startDate(today.minusDays(75))
                .deadlineDate(today.plusDays(6))
                .budgetMillions(BigDecimal.valueOf(55))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Báo cáo khuyến nghị chính sách", "01 Bài báo Tạp chí HĐGSNN")))
                .abstractText("Khảo sát 120 hợp tác xã nông nghiệp tại Vĩnh Phúc và Phú Thọ.")
                .keywordsJson(JsonListUtil.toJson(List.of("Chuyển đổi số", "Chuỗi cung ứng", "Nông sản sạch")))
                .rawDossierText("Hồ sơ TVU-2026-02 đầy đủ 07/07 thành phần theo QĐ 402, kinh phí 55 triệu VNĐ.")
                .build();
        addAllPassedChecklist(prj2);
        projectRepository.save(prj2);

        ResearchProjectEntity prj3 = ResearchProjectEntity.builder()
                .code("TVU-2026-03")
                .title("Xây dựng hệ thống nhận diện bệnh lá cây chè bằng thị giác máy tính phục vụ đào tạo thực hành")
                .principalInvestigator("ThS. Lê Hoàng Nam")
                .ownerUsername("son.nq")
                .unit("Khoa Công nghệ Thông tin")
                .field("Trí tuệ nhân tạo & Nông nghiệp thông minh")
                .stage(Qd402Stage.THEO_DOI_TIEN_DO)
                .startDate(today.minusDays(270))
                .deadlineDate(today.minusDays(6))
                .budgetMillions(BigDecimal.valueOf(60))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Bộ dữ liệu 2.400 ảnh lá chè", "01 Phần mềm nhận diện web")))
                .abstractText("Thu thập và gán nhãn 2.400 ảnh bệnh lá chè tại Phú Thọ.")
                .keywordsJson(JsonListUtil.toJson(List.of("Thị giác máy tính", "Học sâu", "Nông nghiệp thông minh")))
                .rawDossierText("Báo cáo tiến độ TVU-2026-03 quá hạn 06 ngày, đã thu thập 2.100/2.400 mẫu ảnh.")
                .build();
        addChecklist(prj3, new String[][]{
                {"c1", "1. Đơn đăng ký thực hiện đề tài", "DAT", "Đã lưu hồ sơ gốc."},
                {"c2", "2. Thuyết minh đề cương chi tiết", "DAT", "Đã phê duyệt."},
                {"c3", "3. Lý lịch khoa học có xác nhận", "DAT", "Đủ."},
                {"c4", "4. Dự toán kinh phí chi tiết", "DAT", "Đã tạm ứng đợt 1."},
                {"c5", "5. Biên bản họp đề xuất đơn vị", "DAT", "Đủ."},
                {"c6", "6. Cam kết không trùng lặp/đạo văn", "DAT", "Đủ."},
                {"c7", "7. Báo cáo tiến độ định kỳ 6 tháng", "CHUA_DAT", "Quá hạn nộp báo cáo."}
        });
        projectRepository.save(prj3);

        ResearchProjectEntity prj4 = ResearchProjectEntity.builder()
                .code("TVU-2026-04")
                .title("Đánh giá năng lực tự chủ tài chính của các trường đại học ngoài công lập giai đoạn 2021–2025")
                .principalInvestigator("PGS.TS. Phạm Văn Hùng")
                .ownerUsername("son.nq")
                .unit("Viện Nghiên cứu Quản trị")
                .field("Tài chính giáo dục & Quản trị đại học")
                .stage(Qd402Stage.NGHIEM_THU)
                .startDate(today.minusDays(390))
                .deadlineDate(today.plusDays(8))
                .budgetMillions(BigDecimal.valueOf(65))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Báo cáo nghiệm thu Xuất sắc", "01 Bài báo Tạp chí Khoa học")))
                .abstractText("Phân tích dữ liệu tài chính công khai của 18 trường đại học ngoài công lập bằng mô hình Panel Data.")
                .keywordsJson(JsonListUtil.toJson(List.of("Tự chủ tài chính", "Đại học ngoài công lập", "Quản trị đại học")))
                .rawDossierText("Hồ sơ nghiệm thu TVU-2026-04 đạt loại Xuất sắc 91,5/100 điểm, sẵn sàng Liên thông Chiều 1 sang Tạp chí.")
                .build();
        addAllPassedChecklist(prj4);
        projectRepository.save(prj4);

        ResearchProjectEntity prj5 = ResearchProjectEntity.builder()
                .code("TVU-2026-05")
                .title("Phát triển học liệu số tương tác cho học phần Tiếng Anh chuyên ngành Điều dưỡng")
                .principalInvestigator("ThS. Đỗ Thu Hà")
                .ownerUsername("ha.dt")
                .unit("Khoa Ngôn ngữ & Y tế")
                .field("Phương pháp giảng dạy & Y tế")
                .stage(Qd402Stage.HOAN_THIEN)
                .startDate(today.minusDays(420))
                .deadlineDate(today.plusDays(18))
                .budgetMillions(BigDecimal.valueOf(42))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Bộ học liệu số SCORM", "01 Bài báo MS-2026-014")))
                .abstractText("Thiết kế 12 bài học SCORM song ngữ Anh - Việt cho Điều dưỡng.")
                .keywordsJson(JsonListUtil.toJson(List.of("Tiếng Anh chuyên ngành", "Điều dưỡng", "SCORM")))
                .rawDossierText("Đề tài TVU-2026-05 đã liên thông bản thảo MS-2026-014, đang chờ cấp DOI Bước 12.")
                .linkedManuscriptId(ms3.getId())
                .build();
        addChecklist(prj5, new String[][]{
                {"c1", "1. Đơn đăng ký & QĐ giao nhiệm vụ", "DAT", "Đủ."},
                {"c2", "2. Báo cáo tổng kết đề tài", "DAT", "Đủ."},
                {"c3", "3. Lý lịch khoa học có xác nhận", "DAT", "Đủ."},
                {"c4", "4. Quyết toán kinh phí", "DAT", "Đủ."},
                {"c5", "5. Biên bản nghiệm thu", "DAT", "Đạt loại Tốt."},
                {"c6", "6. Minh chứng công bố bài báo", "CAN_LAM_RO", "Chờ mã DOI từ MS-2026-014."},
                {"c7", "7. Bàn giao sản phẩm lưu trữ", "DAT", "Đã nộp gói SCORM."}
        });
        projectRepository.save(prj5);

        ResearchProjectEntity prj6 = ResearchProjectEntity.builder()
                .code("TVU-2026-06")
                .title("Mô hình dự báo rủi ro tín dụng doanh nghiệp nhỏ và vừa bằng học máy")
                .principalInvestigator("TS. Vũ Quốc Bảo")
                .ownerUsername("son.nq")
                .unit("Khoa Tài chính - Ngân hàng")
                .field("Tài chính định lượng & Học máy")
                .stage(Qd402Stage.LUU_TRU)
                .startDate(today.minusDays(540))
                .deadlineDate(today.minusDays(35))
                .budgetMillions(BigDecimal.valueOf(52))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Mô hình XGBoost", "01 Bài báo DOI 10.64223/tvu-j.2026.04.012")))
                .abstractText("Ứng dụng XGBoost và SHAP trên 420 doanh nghiệp vừa và nhỏ đạt AUC 0,89.")
                .keywordsJson(JsonListUtil.toJson(List.of("Rủi ro tín dụng", "SME", "XGBoost")))
                .rawDossierText("Hồ sơ lưu trữ TVU-2026-06 đã nhận đồng bộ DOI từ MS-2026-009.")
                .linkedManuscriptId(ms6.getId())
                .publishedDoi("10.64223/tvu-j.2026.04.012")
                .publishedCitation("Vũ Quốc Bảo (2026), Tạp chí KH ĐH Trưng Vương, Tập 12, Số 04.")
                .build();
        addAllPassedChecklist(prj6);
        projectRepository.save(prj6);

        ResearchProjectEntity prj7 = ResearchProjectEntity.builder()
                .code("ĐHTV-02/2025")
                .title("Chất lượng lao động ngành dệt may trong điều kiện hội nhập kinh tế quốc tế - Nghiên cứu trường hợp tại Công ty may Hồ Gươm")
                .principalInvestigator("TS. Nguyễn Huy Oanh")
                .ownerUsername("oanh.nh")
                .unit("Khoa Kinh tế")
                .field("Kinh tế & Quản trị nguồn nhân lực")
                .stage(Qd402Stage.THEO_DOI_TIEN_DO)
                .startDate(LocalDate.of(2025, 8, 8))
                .deadlineDate(LocalDate.of(2026, 8, 8))
                .budgetMillions(BigDecimal.valueOf(45))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Báo cáo tổng kết đề tài cấp Trường", "01 Bài báo khoa học (MS-2025-021)")))
                .abstractText("Đề tài được giao theo QĐ số 648/QĐ-ĐHTV ngày 08/08/2025 (Phó Hiệu trưởng Lê Hùng Sơn ký), thời gian thực hiện 12 tháng, kinh phí 45 triệu đồng từ nguồn Khoa Kinh tế.")
                .keywordsJson(JsonListUtil.toJson(List.of("Chất lượng lao động", "Dệt may", "Công ty may Hồ Gươm", "QĐ 648/QĐ-ĐHTV")))
                .rawDossierText("""
                        HỒ SƠ ĐỀ TÀI KH&CN CẤP TRƯỜNG ĐHTV-02/2025
                        - Căn cứ giao nhiệm vụ: Quyết định số 648/QĐ-ĐHTV ngày 08/08/2025 về việc giao nhiệm vụ nghiên cứu đề tài khoa học cấp Trường năm 2025.
                        - Căn cứ quy định: Quyết định số 402/QĐ-ĐHTV ngày 04/07/2024 ban hành Quy định về quản lý đề tài KH&CN cấp trường; Quyết định số 597/QĐ-ĐHTV ngày 28/07/2025 thành lập Hội đồng tuyển chọn (PGS.TS. Lê Hùng Sơn Chủ tịch, PGS.TS. Hoàng Minh Thảo Phản biện 1, PGS.TS. An Như Hải Phản biện 2).
                        - Chủ nhiệm đề tài: TS. Nguyễn Huy Oanh (Khoa Kinh tế).
                        - Thời gian thực hiện: 12 tháng. Kinh phí duyệt: 45.000.000 VNĐ (nguồn Khoa Kinh tế).
                        - Tiến độ: Đã hoàn thành khảo sát 180 công nhân và cán bộ kỹ thuật tại Công ty may Hồ Gươm; đang tổng hợp báo cáo giữa kỳ và hoàn thiện bản thảo MS-2025-021.
                        """)
                .linkedManuscriptId(ms7.getId())
                .build();
        addChecklist(prj7, new String[][]{
                {"c1", "1. Đơn đăng ký & QĐ 648/QĐ-ĐHTV giao nhiệm vụ", "DAT", "Đã ký ngày 08/08/2025 (45 triệu VNĐ)."},
                {"c2", "2. Thuyết minh đề cương chi tiết", "DAT", "Hội đồng QĐ 597 thông qua."},
                {"c3", "3. Lý lịch khoa học có xác nhận", "DAT", "Đủ xác nhận Khoa Kinh tế."},
                {"c4", "4. Dự toán kinh phí chi tiết (45 triệu)", "DAT", "Đúng định mức chi tiêu nội bộ."},
                {"c5", "5. Biên bản HĐ tuyển chọn QĐ 597", "DAT", "Đủ 07 thành viên ký biên bản."},
                {"c6", "6. Cam kết không trùng lặp/đạo văn", "DAT", "Đủ bản cam kết liêm chính."},
                {"c7", "7. Báo cáo tiến độ định kỳ 6 tháng", "CAN_LAM_RO", "Đang bổ sung phụ lục bảng hỏi Công ty may Hồ Gươm."}
        });
        projectRepository.save(prj7);

        ResearchProjectEntity prj8 = ResearchProjectEntity.builder()
                .code("ĐHTV-03/2025")
                .title("Phát triển nông nghiệp công nghệ cao trong bối cảnh hội nhập quốc tế tại Thành phố Hà Nội")
                .principalInvestigator("TS. Nguyễn Huy Oanh")
                .ownerUsername("oanh.nh")
                .unit("Khoa Kinh tế")
                .field("Kinh tế Nông nghiệp & Hội nhập quốc tế")
                .stage(Qd402Stage.GIAO_NHIEM_VU)
                .startDate(LocalDate.of(2025, 8, 8))
                .deadlineDate(LocalDate.of(2026, 8, 8))
                .budgetMillions(BigDecimal.valueOf(42))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Báo cáo chính sách phát triển nông nghiệp công nghệ cao Hà Nội", "01 Bài báo khoa học")))
                .abstractText("Đề tài được giao theo QĐ số 648/QĐ-ĐHTV ngày 08/08/2025, thời gian thực hiện 12 tháng, kinh phí 42 triệu đồng (nguồn Khoa Kinh tế).")
                .keywordsJson(JsonListUtil.toJson(List.of("Nông nghiệp công nghệ cao", "Hà Nội", "Hội nhập quốc tế", "QĐ 648/QĐ-ĐHTV")))
                .rawDossierText("""
                        HỒ SƠ ĐỀ TÀI KH&CN CẤP TRƯỜNG ĐHTV-03/2025
                        - Quyết định giao nhiệm vụ: QĐ 648/QĐ-ĐHTV ngày 08/08/2025.
                        - Chủ nhiệm: TS. Nguyễn Huy Oanh - Khoa Kinh tế. Thời gian: 12 tháng. Kinh phí: 42.000.000 VNĐ.
                        - Hợp đồng triển khai đã ký, chuẩn bị kế hoạch khảo sát 05 hợp tác xã nông nghiệp công nghệ cao tại Đông Anh, Gia Lâm và Mê Linh (Hà Nội).
                        """)
                .build();
        addAllPassedChecklist(prj8);
        projectRepository.save(prj8);

        ResearchProjectEntity prj9 = ResearchProjectEntity.builder()
                .code("ĐHTV-NCM-01/2025")
                .title("Xây dựng nhóm nghiên cứu mạnh về Trí tuệ nhân tạo ứng dụng và Chuyển đổi số giáo dục đại học")
                .principalInvestigator("PGS.TS. Lê Hùng Sơn")
                .ownerUsername("son.nq")
                .unit("Khoa Công nghệ Thông tin")
                .field("Trí tuệ nhân tạo & Chuyển đổi số")
                .stage(Qd402Stage.XET_DUYET)
                .startDate(today.minusDays(45))
                .deadlineDate(today.plusDays(320))
                .budgetMillions(BigDecimal.valueOf(85))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Hồ sơ công nhận Nhóm nghiên cứu mạnh theo QĐ 430", "02 Bài báo quốc tế WoS/Scopus", "01 Sản phẩm phần mềm AI")))
                .abstractText("Xây dựng nhóm nghiên cứu mạnh theo QĐ số 430/QĐ-ĐHTV ngày 22/07/2024 về tổ chức và hoạt động nhóm Nghiên cứu tiềm năng, nhóm Nghiên cứu mạnh Trường ĐH Trưng Vương.")
                .keywordsJson(JsonListUtil.toJson(List.of("Nhóm nghiên cứu mạnh", "QĐ 430/QĐ-ĐHTV", "AI ứng dụng", "Chuyển đổi số")))
                .rawDossierText("Hồ sơ đề xuất thành lập Nhóm Nghiên cứu mạnh căn cứ QĐ 430/QĐ-ĐHTV ngày 22/07/2024 và Nghị định 109/2022/NĐ-CP; quy tụ 06 tiến sĩ/PGS trong và ngoài trường.")
                .build();
        addChecklist(prj9, new String[][]{
                {"c1", "1. Đơn đăng ký thành lập nhóm NCM (QĐ 430)", "DAT", "Đủ chữ ký trưởng nhóm & thành viên."},
                {"c2", "2. Thuyết minh kế hoạch 3 năm nhóm NCM", "DAT", "Rõ chỉ tiêu công bố WoS/Scopus."},
                {"c3", "3. Lý lịch khoa học 06 thành viên chủ chốt", "DAT", "Đủ xác nhận đơn vị."},
                {"c4", "4. Dự toán kinh phí hỗ trợ 85 triệu VNĐ", "CAN_LAM_RO", "Cần đối chiếu định mức chi hoạt động nhóm NCM."},
                {"c5", "5. Biên bản họp Hội đồng khoa học Khoa CNTT", "DAT", "Hợp lệ."},
                {"c6", "6. Cam kết liêm chính & sở hữu trí tuệ", "DAT", "Đủ."},
                {"c7", "7. Minh chứng bài báo tiền đề 3 năm gần nhất", "DAT", "Đã đính kèm 04 bài báo Scopus."}
        });
        projectRepository.save(prj9);

        ResearchProjectEntity prj10 = ResearchProjectEntity.builder()
                .code("ĐHTV-SV-01/2025")
                .title("Nghiên cứu hành vi học tập số và liêm chính học thuật của sinh viên Trường ĐH Trưng Vương theo QĐ 548/QĐ-ĐHTV")
                .principalInvestigator("ThS. Nguyễn Thanh Nghị")
                .ownerUsername("nghi.nt")
                .unit("Khoa Luật")
                .field("Khoa học Giáo dục & NCKH Sinh viên")
                .stage(Qd402Stage.TIEP_NHAN)
                .startDate(today.minusDays(15))
                .deadlineDate(today.plusDays(165))
                .budgetMillions(BigDecimal.valueOf(15))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Đề tài NCKH sinh viên dự thi cấp Bộ", "01 Bài báo MS-2026-023")))
                .abstractText("Triển khai theo QĐ số 548/QĐ-ĐHTV ngày 26/09/2024 ban hành Quy định về hoạt động nghiên cứu khoa học của học viên, sinh viên Trường ĐH Trưng Vương.")
                .keywordsJson(JsonListUtil.toJson(List.of("NCKH sinh viên", "QĐ 548/QĐ-ĐHTV", "Học tập số", "Liêm chính")))
                .rawDossierText("Hồ sơ đề tài NCKH học viên, sinh viên có giảng viên hướng dẫn theo QĐ 548/QĐ-ĐHTV (36 trang quy định, căn cứ Luật SHTT 2022 và NĐ 109/2022/NĐ-CP).")
                .build();
        addChecklist(prj10, new String[][]{
                {"c1", "1. Đơn đăng ký đề tài NCKH SV (QĐ 548)", "DAT", "Có chữ ký nhóm sinh viên và GVHD."},
                {"c2", "2. Thuyết minh đề cương nghiên cứu", "DAT", "Khảo sát 350 sinh viên các khóa."},
                {"c3", "3. Xác nhận giảng viên hướng dẫn", "DAT", "Khoa Luật đã xác nhận."},
                {"c4", "4. Dự toán hỗ trợ 15 triệu VNĐ", "DAT", "Phù hợp khung kinh phí NCKH SV."},
                {"c5", "5. Biên bản xét duyệt cấp Khoa", "CAN_LAM_RO", "Chờ đóng dấu bổ sung."},
                {"c6", "6. Cam kết không đạo văn & tuân thủ AI", "DAT", "Đủ."},
                {"c7", "7. Đề cương khảo sát & phiếu hỏi", "DAT", "Đính kèm phụ lục."}
        });
        projectRepository.save(prj10);

        ResearchProjectEntity prj11 = ResearchProjectEntity.builder()
                .code("ĐHTV-AI-2026-01")
                .title("Ứng dụng trí tuệ nhân tạo hỗ trợ kiểm tra thể thức văn bản và chức năng nhiệm vụ đơn vị theo QĐ 329 & QĐ 754")
                .principalInvestigator("TS. Nguyễn Khắc Thiện")
                .ownerUsername("son.nq")
                .unit("Phòng KH,CN&ĐMST")
                .field("Trí tuệ nhân tạo & Quản trị hành chính")
                .stage(Qd402Stage.GIAO_NHIEM_VU)
                .startDate(today.minusDays(30))
                .deadlineDate(today.plusDays(240))
                .budgetMillions(BigDecimal.valueOf(50))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Hệ thống trợ lý AI kiểm tra quy chế QĐ 329", "01 Sản phẩm dự thi Cuộc thi AI QĐ 754")))
                .abstractText("Kết nối quy định chức năng, nhiệm vụ, quyền hạn các đơn vị (QĐ 329/QĐ-ĐHTV) với Thể lệ Cuộc thi Ứng dụng trí tuệ nhân tạo (AI) năm 2026 (QĐ 754/QĐ-ĐHTV ngày 05/10/2026).")
                .keywordsJson(JsonListUtil.toJson(List.of("QĐ 329/QĐ-ĐHTV", "QĐ 754/QĐ-ĐHTV", "Cuộc thi AI", "Quản trị số")))
                .rawDossierText("Đề tài xây dựng kho tri thức số hóa chức năng nhiệm vụ các đơn vị thuộc Trường ĐH Trưng Vương theo QĐ 329/QĐ-ĐHTV và bộ tiêu chí đánh giá ứng dụng AI theo QĐ 754/QĐ-ĐHTV.")
                .build();
        addAllPassedChecklist(prj11);
        projectRepository.save(prj11);

        ResearchProjectEntity prj12 = ResearchProjectEntity.builder()
                .code("ĐHTV-402-07/2025")
                .title("Chuẩn hóa quy trình tuyển chọn, thẩm định và nghiệm thu đề tài KH&CN cấp trường theo QĐ 402 & QĐ 597")
                .principalInvestigator("PGS.TS. Hoàng Minh Thảo")
                .ownerUsername("son.nq")
                .unit("Phòng KH,CN&ĐMST")
                .field("Quản lý Khoa học & Công nghệ")
                .stage(Qd402Stage.NGHIEM_THU)
                .startDate(today.minusDays(340))
                .deadlineDate(today.plusDays(15))
                .budgetMillions(BigDecimal.valueOf(48))
                .expectedOutputsJson(JsonListUtil.toJson(List.of("01 Bộ biểu mẫu số hóa quy trình QĐ 402", "01 Sổ tay hướng dẫn Hội đồng QĐ 597")))
                .abstractText("Số hóa toàn bộ 07 giai đoạn quản lý đề tài theo QĐ 402/QĐ-ĐHTV (04/07/2024) và quy trình hoạt động Hội đồng tuyển chọn theo QĐ 597/QĐ-ĐHTV (28/07/2025).")
                .keywordsJson(JsonListUtil.toJson(List.of("QĐ 402/QĐ-ĐHTV", "QĐ 597/QĐ-ĐHTV", "Quy trình 7 giai đoạn", "Nghiệm thu")))
                .rawDossierText("Đề tài ĐHTV-402-07/2025 đã hoàn thành thử nghiệm số hóa 7 giai đoạn QĐ 402 và tích hợp quy đổi giờ chuẩn QĐ 287 (định mức 120h/năm), sẵn sàng nghiệm thu cấp Trường.")
                .build();
        addAllPassedChecklist(prj12);
        projectRepository.save(prj12);

        log.info("Seeded 12 TVU projects & 8 manuscripts (sample ms1 id={})", ms1.getId());
    }

    private void seedOutputs() {
        if (outputRepository.count() > 0) {
            return;
        }
        outputRepository.saveAll(List.of(
                ResearchOutputEntity.builder()
                        .lecturerName("TS. Vũ Quốc Bảo")
                        .lecturerCode("GV-TCNH-014")
                        .ownerUsername("son.nq")
                        .unit("Khoa Tài chính - Ngân hàng")
                        .title("Mô hình dự báo rủi ro tín dụng doanh nghiệp nhỏ và vừa bằng học máy")
                        .category(Qd287Category.TVU_JOURNAL)
                        .baseHours(Qd287Category.TVU_JOURNAL.getBaseHours())
                        .totalAuthors(1)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.TVU_JOURNAL, 1, AuthorRole.LEAD))
                        .publicationYear(2026)
                        .evidenceCode("DOI: 10.64223/tvu-j.2026.04.012")
                        .hemisSheet(HemisSheet.BBKH)
                        .sourceOrigin("Liên thông Tạp chí (Chiều 2)")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("TS. Vũ Quốc Bảo")
                        .lecturerCode("GV-TCNH-014")
                        .ownerUsername("son.nq")
                        .unit("Khoa Tài chính - Ngân hàng")
                        .title("Đề tài TVU-2026-06: Mô hình dự báo rủi ro tín dụng doanh nghiệp SME")
                        .category(Qd287Category.UNIVERSITY_PROJECT)
                        .baseHours(Qd287Category.UNIVERSITY_PROJECT.getBaseHours())
                        .totalAuthors(3)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.UNIVERSITY_PROJECT, 3, AuthorRole.LEAD))
                        .publicationYear(2026)
                        .evidenceCode("QĐ-NT-402/2026-06")
                        .hemisSheet(HemisSheet.NV)
                        .sourceOrigin("Đề tài QĐ 402")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("TS. Trần Thị Lan Anh")
                        .lecturerCode("GV-KT-008")
                        .ownerUsername("son.nq")
                        .unit("Khoa Kinh tế - QTKD")
                        .title("Digital Traceability Adoption in Northern Vietnam Agro-Supply Chains")
                        .category(Qd287Category.WOS_SCOPUS)
                        .baseHours(Qd287Category.WOS_SCOPUS.getBaseHours())
                        .totalAuthors(3)
                        .authorRole(AuthorRole.CORRESPONDING)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.WOS_SCOPUS, 3, AuthorRole.CORRESPONDING))
                        .publicationYear(2026)
                        .evidenceCode("DOI: 10.1016/j.agsy.2026.103982")
                        .hemisSheet(HemisSheet.BBKH)
                        .sourceOrigin("Nhập trực tiếp")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("PGS.TS. Phạm Văn Hùng")
                        .lecturerCode("GV-QT-002")
                        .ownerUsername("son.nq")
                        .unit("Viện Nghiên cứu Quản trị")
                        .title("Đề tài TVU-2026-04: Đánh giá năng lực tự chủ tài chính các trường ĐH ngoài công lập")
                        .category(Qd287Category.UNIVERSITY_PROJECT)
                        .baseHours(Qd287Category.UNIVERSITY_PROJECT.getBaseHours())
                        .totalAuthors(2)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.UNIVERSITY_PROJECT, 2, AuthorRole.LEAD))
                        .publicationYear(2026)
                        .evidenceCode("BB-NT-2511/2026")
                        .hemisSheet(HemisSheet.NV)
                        .sourceOrigin("Đề tài QĐ 402")
                        .status(OutputStatus.CHO_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("TS. Nguyễn Huy Oanh")
                        .lecturerCode("GV-BGH-001")
                        .ownerUsername("oanh.nh")
                        .unit("Khoa Kinh tế")
                        .title("Đề tài ĐHTV-02/2025: Chất lượng lao động ngành dệt may tại Công ty may Hồ Gươm (QĐ 648/QĐ-ĐHTV)")
                        .category(Qd287Category.UNIVERSITY_PROJECT)
                        .baseHours(Qd287Category.UNIVERSITY_PROJECT.getBaseHours())
                        .totalAuthors(2)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.UNIVERSITY_PROJECT, 2, AuthorRole.LEAD))
                        .publicationYear(2025)
                        .evidenceCode("QĐ-648/QĐ-ĐHTV (08/08/2025)")
                        .hemisSheet(HemisSheet.NV)
                        .sourceOrigin("Quyết định 648/QĐ-ĐHTV")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("TS. Nguyễn Huy Oanh")
                        .lecturerCode("GV-BGH-001")
                        .ownerUsername("oanh.nh")
                        .unit("Khoa Kinh tế")
                        .title("Đề tài ĐHTV-03/2025: Phát triển nông nghiệp công nghệ cao tại Thành phố Hà Nội (QĐ 648/QĐ-ĐHTV)")
                        .category(Qd287Category.UNIVERSITY_PROJECT)
                        .baseHours(Qd287Category.UNIVERSITY_PROJECT.getBaseHours())
                        .totalAuthors(3)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.UNIVERSITY_PROJECT, 3, AuthorRole.LEAD))
                        .publicationYear(2025)
                        .evidenceCode("QĐ-648/QĐ-ĐHTV (ĐHTV-03/2025)")
                        .hemisSheet(HemisSheet.NV)
                        .sourceOrigin("Quyết định 648/QĐ-ĐHTV")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("PGS.TS. Lê Hùng Sơn")
                        .lecturerCode("GV-BGH-002")
                        .ownerUsername("son.nq")
                        .unit("Ban Giám hiệu")
                        .title("Tổ chức và hoạt động Nhóm nghiên cứu mạnh định hướng ứng dụng theo QĐ 430/QĐ-ĐHTV")
                        .category(Qd287Category.HDGSNN)
                        .baseHours(Qd287Category.HDGSNN.getBaseHours())
                        .totalAuthors(2)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.HDGSNN, 2, AuthorRole.LEAD))
                        .publicationYear(2025)
                        .evidenceCode("QĐ-430/QĐ-ĐHTV · Tạp chí HĐGSNN 0.75đ")
                        .hemisSheet(HemisSheet.BBKH)
                        .sourceOrigin("Nhóm NCM QĐ 430")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("PGS.TS. Hoàng Minh Thảo")
                        .lecturerCode("GV-HDKH-001")
                        .ownerUsername("son.nq")
                        .unit("Hội đồng Khoa học & Đào tạo")
                        .title("Chuẩn hóa quy trình tuyển chọn và nghiệm thu đề tài KH&CN cấp trường theo QĐ 402 & QĐ 597")
                        .category(Qd287Category.TVU_JOURNAL)
                        .baseHours(Qd287Category.TVU_JOURNAL.getBaseHours())
                        .totalAuthors(1)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.TVU_JOURNAL, 1, AuthorRole.LEAD))
                        .publicationYear(2025)
                        .evidenceCode("QĐ-597/QĐ-ĐHTV · Tạp chí KH ĐHTV")
                        .hemisSheet(HemisSheet.BBKH)
                        .sourceOrigin("Hội đồng tuyển chọn QĐ 597")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("TS. Nguyễn Khắc Thiện")
                        .lecturerCode("GV-KHCN-002")
                        .ownerUsername("son.nq")
                        .unit("Phòng KH,CN&ĐMST")
                        .title("Bộ tiêu chí đánh giá sản phẩm Cuộc thi Ứng dụng trí tuệ nhân tạo (AI) theo QĐ 754/QĐ-ĐHTV")
                        .category(Qd287Category.TECHNICAL_INITIATIVE)
                        .baseHours(Qd287Category.TECHNICAL_INITIATIVE.getBaseHours())
                        .totalAuthors(2)
                        .authorRole(AuthorRole.LEAD)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.TECHNICAL_INITIATIVE, 2, AuthorRole.LEAD))
                        .publicationYear(2026)
                        .evidenceCode("QĐ-754/QĐ-ĐHTV (05/10/2026)")
                        .hemisSheet(HemisSheet.NV)
                        .sourceOrigin("Cuộc thi AI QĐ 754")
                        .status(OutputStatus.CHO_THAM_DINH)
                        .build(),
                ResearchOutputEntity.builder()
                        .lecturerName("ThS. Nguyễn Thanh Nghị")
                        .lecturerCode("GV-LUAT-005")
                        .ownerUsername("nghi.nt")
                        .unit("Khoa Luật")
                        .title("Hướng dẫn sinh viên nghiên cứu khoa học gắn với liêm chính học thuật theo QĐ 548/QĐ-ĐHTV")
                        .category(Qd287Category.TVU_JOURNAL)
                        .baseHours(Qd287Category.TVU_JOURNAL.getBaseHours())
                        .totalAuthors(2)
                        .authorRole(AuthorRole.CORRESPONDING)
                        .convertedHours(Qd287CalculatorUtil.calculateHours(Qd287Category.TVU_JOURNAL, 2, AuthorRole.CORRESPONDING))
                        .publicationYear(2026)
                        .evidenceCode("QĐ-548/QĐ-ĐHTV (26/09/2024)")
                        .hemisSheet(HemisSheet.BBKH)
                        .sourceOrigin("NCKH Sinh viên QĐ 548")
                        .status(OutputStatus.DA_THAM_DINH)
                        .build()
        ));
    }

    private void seedAuditLogs() {
        if (auditLogRepository.count() > 0) {
            return;
        }
        auditLogRepository.saveAll(List.of(
                AuditLogEntity.builder()
                        .occurredAt(Instant.now().minusSeconds(86400))
                        .module("Tạp chí 12 bước")
                        .recordCode("MS-2026-009")
                        .aiProposalSummary("Đề xuất đồng bộ mã DOI 10.64223/tvu-j.2026.04.012 về Đề tài TVU-2026-06 và tạo dòng HEMIS BBKH.")
                        .humanAction("Đã xác nhận đồng bộ 2 chiều và lưu trữ hồ sơ")
                        .actorUsername("mai.dtt")
                        .actorLabel("ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)")
                        .requestId("seed-001")
                        .build(),
                AuditLogEntity.builder()
                        .occurredAt(Instant.now().minusSeconds(43200))
                        .module("Đề tài QĐ 402")
                        .recordCode("TVU-2026-04")
                        .aiProposalSummary("Kiểm tra đủ 7/7 thành phần hồ sơ nghiệm thu, đề xuất đủ điều kiện chuyển metadata sang Tạp chí.")
                        .humanAction("Phê duyệt chuyển sang giai đoạn Nghiệm thu")
                        .actorUsername("son.nq")
                        .actorLabel("PGS. TS Ngô Quang Sơn (Quản lý NCKH)")
                        .requestId("seed-002")
                        .build()
        ));
    }

    private void addAllPassedChecklist(ResearchProjectEntity project) {
        addChecklist(project, new String[][]{
                {"c1", "1. Đơn đăng ký & QĐ giao nhiệm vụ", "DAT", "Đầy đủ."},
                {"c2", "2. Thuyết minh / Báo cáo tổng kết", "DAT", "Hợp lệ."},
                {"c3", "3. Lý lịch khoa học có xác nhận", "DAT", "Đủ."},
                {"c4", "4. Dự toán / Quyết toán kinh phí", "DAT", "Đủ."},
                {"c5", "5. Biên bản họp đơn vị / Hội đồng", "DAT", "Đủ."},
                {"c6", "6. Cam kết liêm chính & Công bố", "DAT", "Đủ."},
                {"c7", "7. Minh chứng & Lưu trữ sản phẩm", "DAT", "Đủ."}
        });
    }

    private void addChecklist(ResearchProjectEntity project, String[][] rows) {
        for (int i = 0; i < rows.length; i++) {
            project.addChecklistItem(ProjectChecklistItemEntity.builder()
                    .itemCode(rows[i][0])
                    .label(rows[i][1])
                    .status(ChecklistStatus.valueOf(rows[i][2]))
                    .note(rows[i][3])
                    .sortOrder(i + 1)
                    .build());
        }
    }
}
