import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileDown,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Scale,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { ActiveNavSection, SimulatedAccount, UserRoleKey } from '../types/academic';
import type { RoleMatrixRowExport } from '../utils/exportGuideDocx';

interface UserGuideViewProps {
  activeAccount: SimulatedAccount;
  onNavigate: (section: ActiveNavSection) => void;
}

type GuideCategory =
  | 'ALL'
  | 'ROLES'
  | 'QD402'
  | 'JOURNAL'
  | 'SYNC'
  | 'QD287'
  | 'SAFETY';

interface GuideSection {
  id: string;
  category: Exclude<GuideCategory, 'ALL'>;
  number: string;
  title: string;
  summary: string;
  targetNav?: ActiveNavSection;
  targetLabel?: string;
  steps: Array<{
    stepTitle: string;
    detail: string;
  }>;
  notes?: string[];
}

const ROLE_MATRIX_ROWS: Array<RoleMatrixRowExport & { roleKey: UserRoleKey }> = [
  {
    roleKey: 'pi',
    roleLabel: 'Chủ nhiệm đề tài (PI)',
    scope: 'Giảng viên / Nghiên cứu viên các Khoa, Viện',
    qd402: 'Đăng ký, sửa thuyết minh & Tự rà soát AI (chỉ hồ sơ cá nhân)',
    journal: 'Nộp bài, chỉnh sửa bản thảo & Tự sơ loại AI',
    qd287: 'Khai báo sản phẩm NCKH cá nhân',
    exec: 'Không truy cập',
  },
  {
    roleKey: 'research_manager',
    roleLabel: 'Quản lý NCKH',
    scope: 'Phòng KHCN-ĐMST',
    qd402: 'Toàn quyền duyệt 07 giai đoạn, checklist, xuất TMP-04 & Chiều 1',
    journal: 'Xem phối hợp toàn trường',
    qd287: 'Thẩm định đạt QĐ 287 & Xuất CSV HEMIS',
    exec: 'Xem & Chạy Báo cáo Điều hành AI',
  },
  {
    roleKey: 'journal_manager',
    roleLabel: 'Quản lý Tạp chí',
    scope: 'Tòa soạn Tạp chí Khoa học ĐHTV',
    qd402: 'Xem tiến độ đề tài liên kết',
    journal: 'Toàn quyền 12 bước, kiểm tra COI, phân công phản biện & Chiều 2',
    qd287: 'Xem dữ liệu sau khi đồng bộ DOI',
    exec: 'Theo dõi cảnh báo phản biện',
  },
  {
    roleKey: 'executive_board',
    roleLabel: 'Ban Giám hiệu',
    scope: 'Lãnh đạo Trường & Quản trị hệ thống',
    qd402: 'Giám sát tổng thể & Nhật ký phê duyệt',
    journal: 'Giám sát tổng thể 12 bước',
    qd287: 'Xem tổng hợp giờ chuẩn & Xuất CSV HEMIS',
    exec: 'Toàn quyền Báo cáo Điều hành AI, MCP & Audit Log',
  },
];

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'roles-intro',
    category: 'ROLES',
    number: '01',
    title: 'Hệ thống Xác thực JWT & Phân quyền Server-Side (04 Vai trò)',
    summary:
      'Mọi yêu cầu API đều xác thực qua JWT HS256 và kiểm soát phân quyền @PreAuthorize trên máy chủ Spring Boot (có cô lập dữ liệu Chủ nhiệm đề tài chống IDOR).',
    steps: [
      {
        stepTitle: 'Chủ nhiệm đề tài (PI)',
        detail:
          'Xem danh sách đề tài và bản thảo của cá nhân, đăng ký đề tài mới, cập nhật thuyết minh khi có yêu cầu bổ sung (TMP-04), chạy AI tự kiểm tra hồ sơ trước khi nộp và khai báo giờ NCKH chờ thẩm định. Không thể xem hồ sơ của chủ nhiệm khác hoặc tự duyệt giai đoạn.',
      },
      {
        stepTitle: 'Quản lý NCKH (Phòng KHCN-ĐMST)',
        detail:
          'Tiếp nhận hồ sơ đề tài, chạy AI rà soát 07 thành phần hồ sơ QĐ 402 (Prompt 2.1), cập nhật từng mục checklist, xuất thông báo Mẫu TMP-04 (.docx), phê duyệt chuyển 07 giai đoạn, kích hoạt Liên thông Chiều 1 sang Tạp chí, thẩm định giờ NCKH QĐ 287 và xuất CSV HEMIS.',
      },
      {
        stepTitle: 'Quản lý Tạp chí (Tòa soạn Tạp chí Khoa học)',
        detail:
          'Điều phối quy trình xuất bản 12 bước, chạy AI sơ loại thể thức & tóm tắt 150 từ (Prompt 2.2), kiểm tra Xung đột lợi ích (COI) trước khi mời chuyên gia phản biện, tra cứu DOI qua Crossref, cấp mã DOI ở Bước 12 và kích hoạt Liên thông Chiều 2 về Đề tài & Kho NCKH.',
      },
      {
        stepTitle: 'Ban Giám hiệu',
        detail:
          'Theo dõi toàn cảnh 07 giai đoạn QĐ 402 và 12 bước Tòa soạn theo thời gian thực, giám sát cảnh báo quá hạn/ngưng trệ phản biện >14 ngày, chạy Trợ lý AI Điều hành (Prompt 2.4), kiểm tra các công cụ MCP và rà soát Nhật ký Phê duyệt Con người.',
      },
    ],
  },
  {
    id: 'qd402-guide',
    category: 'QD402',
    number: '02',
    title: 'Phân hệ 1: Quản lý Đề tài KH&CN 07 Giai đoạn (QĐ 402)',
    summary:
      'Rà soát tính hợp lệ của hồ sơ thuyết minh theo 07 thành phần bắt buộc, phát hiện mâu thuẫn Mục tiêu – Nội dung – Sản phẩm và xuất Thông báo yêu cầu bổ sung Mẫu TMP-04 (.docx).',
    targetNav: 'qd402',
    targetLabel: 'Mở Phân hệ 1 (QĐ 402)',
    steps: [
      {
        stepTitle: 'Bước 1 — Tìm kiếm, lọc giai đoạn hoặc tiếp nhận hồ sơ mới',
        detail:
          'Sử dụng bộ lọc 07 giai đoạn (Tiếp nhận → Xét duyệt → Giao nhiệm vụ → Theo dõi tiến độ → Nghiệm thu → Hoàn thiện → Lưu trữ). Nhấn "Đăng ký đề tài mới" / "Tiếp nhận hồ sơ mới" để khởi tạo hồ sơ đề tài.',
      },
      {
        stepTitle: 'Bước 2 — Nạp nội dung Thuyết minh và Rà soát bằng AI (Prompt 2.1)',
        detail:
          'Chọn đề tài cần thẩm định, kiểm tra bảng 07 thành phần bắt buộc, dán nội dung thuyết minh hoặc tải tệp .docx / .pdf / .txt / .md rồi nhấn "Rà soát Hồ sơ bằng AI (Prompt 2.1)". Hệ thống trả về báo cáo 3 phần (kèm dự thảo TMP-04), tab JSON Schema và tạo AI Proposal chờ người dùng xác nhận.',
      },
      {
        stepTitle: 'Bước 3 — Cán bộ Quản lý KH&CN ra quyết định (Human-in-the-loop)',
        detail:
          'AI không tự ý thay đổi trạng thái hồ sơ. Cán bộ xác nhận Proposal hoặc tự cập nhật checklist, xuất file Mẫu TMP-04 (.docx), yêu cầu bổ sung hoặc phê duyệt chuyển giai đoạn tiếp theo. Mọi thao tác đều được ghi vào Nhật ký Phê duyệt và đồng bộ realtime (SSE).',
      },
    ],
    notes: [
      '07 thành phần hồ sơ QĐ 402 gồm: (1) Đơn đăng ký, (2) Thuyết minh đề cương, (3) Lý lịch khoa học có xác nhận, (4) Dự toán kinh phí chi tiết, (5) Biên bản họp đơn vị, (6) Cam kết không trùng lặp/đạo văn, (7) Minh chứng sản phẩm tiền đề.',
    ],
  },
  {
    id: 'journal-guide',
    category: 'JOURNAL',
    number: '03',
    title: 'Phân hệ 2: Tòa soạn Tạp chí Khoa học (12 Bước Xuất bản)',
    summary:
      'Quản lý bản thảo từ lúc tiếp nhận đến khi cấp mã DOI, hỗ trợ sơ loại cấu trúc Việt/Anh, tóm tắt 150 từ và đối chiếu CSDL Chuyên gia kèm cảnh báo xung đột lợi ích (COI).',
    targetNav: 'journal',
    targetLabel: 'Mở Phân hệ 2 (Tạp chí)',
    steps: [
      {
        stepTitle: 'Bước 1 — Theo dõi hàng đợi và cảnh báo ngưng trệ > 14 ngày',
        detail:
          'Lọc bản thảo theo nhóm bước (Bước 1–4: Sơ loại & BTV; Bước 5–9: Phản biện kín; Bước 10–12: Duyệt đăng & DOI). Các bài ở Bước 6 quá 14 ngày chưa có kết quả phản biện sẽ tự động gắn cảnh báo đỏ.',
      },
      {
        stepTitle: 'Bước 2 — Sơ loại Bản thảo & Gợi ý Phản biện AI (Prompt 2.2)',
        detail:
          'Chọn bản thảo, nạp tệp .docx / .pdf hoặc nội dung bài báo rồi nhấn "Sơ loại & Gợi ý Phản biện AI (Prompt 2.2)". AI kiểm tra đủ 8 mục cấu trúc bài báo, viết tóm tắt 150 từ và gợi ý chuyên ngành hẹp + từ khóa.',
      },
      {
        stepTitle: 'Bước 3 — Kiểm tra Xung đột lợi ích (COI) & Mời phản biện',
        detail:
          'Hệ thống tự động đối chiếu đơn vị công tác giữa tác giả và chuyên gia phản biện để cảnh báo nếu cùng khoa/đơn vị (bắt buộc xác nhận ngoại lệ có lý do nếu vẫn mời). Quản lý Tạp chí điều phối chuyển bước tuần tự theo quy trình 12 bước.',
      },
    ],
  },
  {
    id: 'two-way-sync',
    category: 'SYNC',
    number: '04',
    title: 'Cơ chế Liên thông Dữ liệu 2 Chiều (Đề tài ↔ Tạp chí)',
    summary:
      'Loại bỏ nhập liệu thủ công lặp lại giữa Phòng KHCN-ĐMST và Tòa soạn Tạp chí, tự động khép kín vòng đời đề tài tới Kho NCKH và dữ liệu HEMIS.',
    targetNav: 'qd402',
    targetLabel: 'Mở Phân hệ Đề tài QĐ 402',
    steps: [
      {
        stepTitle: 'Chiều 1 (Đề tài Nghiệm thu → Bản thảo Tạp chí)',
        detail:
          'Quản lý NCKH mở đề tài đã đạt giai đoạn Nghiệm thu trở lên và nhấn "Chuyển Metadata sang Tạp chí (Chiều 1)". Hệ thống trích xuất mã đề tài, tiêu đề, tác giả, tóm tắt và từ khóa tạo bản thảo mới ở Bước 1 bên Tòa soạn (có khóa chống trùng lặp).',
      },
      {
        stepTitle: 'Chiều 2 (Xuất bản Bước 12 & Cấp DOI → Đề tài QĐ 402 & HEMIS)',
        detail:
          'Quản lý Tạp chí mở bản thảo đã duyệt đăng có liên kết đề tài, nhập mã DOI (có thể xác minh trực tiếp qua Crossref), Tập/Số, Năm xuất bản và nhấn "Cấp DOI & Đồng bộ Chiều 2". Hệ thống cập nhật DOI về hồ sơ đề tài (chuyển Lưu trữ) và tạo bản ghi tương ứng tại Sheet BBKH của HEMIS.',
      },
    ],
  },
  {
    id: 'qd287-hemis',
    category: 'QD287',
    number: '05',
    title: 'Quy đổi Giờ NCKH (QĐ 287) & Chuẩn hóa Xuất Dữ liệu HEMIS',
    summary:
      'Tính toán tự động tỷ lệ giờ chuẩn theo vai trò tác giả, hỗ trợ thẩm định bằng AI (Prompt 2.3) và xuất tệp CSV UTF-8 BOM cho Sheet NV & Sheet BBKH Bộ GD&ĐT.',
    targetNav: 'qd287_hemis',
    targetLabel: 'Mở Quy đổi QĐ 287 & HEMIS',
    steps: [
      {
        stepTitle: 'Bước 1 — Công cụ tính & khai báo sản phẩm KH&CN',
        detail:
          'Chọn loại sản phẩm theo QĐ 287 (Bài báo WoS/Scopus 600h, HĐGSNN 300h, Tạp chí ĐH Trưng Vương 180h, Đề tài cấp Trường 240h, Sách 450h, Sáng kiến 150h), nhập tổng số tác giả và vai trò. Nếu ≥ 2 tác giả, Tác giả chính/Liên hệ hưởng 1/3 định mức ưu tiên và 2/3 còn lại chia đều cho toàn bộ tác giả.',
      },
      {
        stepTitle: 'Bước 2 — Thẩm định & Xuất CSV chuẩn HEMIS',
        detail:
          'Quản lý NCKH xác nhận "Xác nhận đạt" cho các dòng chờ thẩm định. Chuyển tab giữa "Sheet BBKH" và "Sheet NV", sau đó nhấn "Xuất CSV" (gắn BOM UTF-8 để mở bằng Microsoft Excel không lỗi font tiếng Việt).',
      },
      {
        stepTitle: 'Bước 3 — Kiểm tra chéo danh mục thô bằng AI (Prompt 2.3)',
        detail:
          'Nhấn "Nạp dữ liệu hiện tại từ bảng" hoặc dán danh sách công bố thô của giảng viên rồi chạy Prompt 2.3 để AI phát hiện minh chứng còn thiếu và chuẩn hóa bảng quy đổi.',
      },
    ],
  },
  {
    id: 'safety-faq',
    category: 'SAFETY',
    number: '06',
    title: 'Nguyên tắc An toàn AI, Bảo mật & Xử lý Sự cố',
    summary:
      'Đảm bảo nguyên tắc AI hỗ trợ — Con người quyết định, tự động che dữ liệu nhạy cảm (PII) trước khi gửi mô hình ngôn ngữ và lưu nhật ký truy vết đầy đủ.',
    targetNav: 'ai_governance',
    targetLabel: 'Mở Kiểm soát AI & MCP',
    steps: [
      {
        stepTitle: '03 Nguyên tắc An toàn AI cốt lõi',
        detail:
          '(1) AI hỗ trợ, con người quyết định — mọi kết quả AI đều là Đề xuất chờ xác nhận; (2) Che PII tự động (CCCD, email, số điện thoại) trước khi gửi nhà cung cấp LLM; (3) Không tự tạo dữ liệu (No Hallucination) — thiếu thông tin bắt buộc báo "Không tìm thấy trong hồ sơ".',
      },
      {
        stepTitle: 'Đổi mật khẩu định kỳ & Bảo vệ tài khoản',
        detail:
          'Sử dụng nút "Đổi mật khẩu" ở góc dưới thanh điều hướng để thay đổi mật khẩu cá nhân (tối thiểu 10 ký tự). Hệ thống giới hạn tần suất đăng nhập theo IP để chống dò mật khẩu tự động.',
      },
      {
        stepTitle: 'Xử lý khi dịch vụ AI quá tải hoặc tạm gián đoạn',
        detail:
          'Khi nhà cung cấp LLM trả về lỗi giới hạn tần suất (429) hoặc timeout, hệ thống tự thử lại theo cấu hình và hiển thị thông báo rõ ràng. Kiểm tra trạng thái AI Engine tại thanh tiêu đề trên cùng hoặc liên hệ Quản trị hệ thống để kiểm tra biến môi trường máy chủ.',
      },
    ],
  },
];

const CATEGORY_TABS: Array<{ id: GuideCategory; label: string }> = [
  { id: 'ALL', label: 'Tất cả chuyên mục' },
  { id: 'ROLES', label: '04 Vai trò tài khoản' },
  { id: 'QD402', label: 'Đề tài QĐ 402' },
  { id: 'JOURNAL', label: 'Tạp chí 12 bước' },
  { id: 'SYNC', label: 'Liên thông 2 chiều' },
  { id: 'QD287', label: 'QĐ 287 & HEMIS' },
  { id: 'SAFETY', label: 'An toàn AI & Bảo mật' },
];

export function UserGuideView({
  activeAccount,
  onNavigate,
}: UserGuideViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<GuideCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    setExportError(null);
    try {
      const { exportUserGuideToDocx } = await import('../utils/exportGuideDocx');
      await exportUserGuideToDocx({
        sections: GUIDE_SECTIONS,
        roleMatrix: ROLE_MATRIX_ROWS,
      });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Không thể xuất file .docx.',
      );
    } finally {
      setIsExportingDocx(false);
    }
  };

  const filteredSections = GUIDE_SECTIONS.filter((sec) => {
    const matchCat = categoryFilter === 'ALL' || sec.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchText =
      !q ||
      sec.title.toLowerCase().includes(q) ||
      sec.summary.toLowerCase().includes(q) ||
      sec.steps.some(
        (s) =>
          s.stepTitle.toLowerCase().includes(q) ||
          s.detail.toLowerCase().includes(q),
      );
    return matchCat && matchText;
  });

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E3A8A]">
              <HelpCircle className="w-4 h-4" />
              <span>Tài liệu Hướng dẫn Vận hành Chính thức</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 mt-1">
              Hướng dẫn Sử dụng — TVU ResearchHub (Quản lý &amp; Công bố Đề tài KH&amp;CN)
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
              Tài liệu hướng dẫn quy trình Quản lý Đề tài KH&amp;CN (QĐ 402), Tòa soạn Tạp chí 12 bước, Liên thông dữ liệu 2 chiều, Quy đổi giờ NCKH (QĐ 287), Xuất dữ liệu HEMIS và Phân quyền 04 vai trò tại Trường Đại học Trưng Vương.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
            <button
              type="button"
              onClick={handleExportDocx}
              disabled={isExportingDocx}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1E3A8A] bg-white border border-[#1E3A8A]/40 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isExportingDocx ? 'Đang tạo file .docx...' : 'Xuất tài liệu (.docx)'}</span>
            </button>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm hướng dẫn (VD: TMP-04, DOI, HEMIS, QĐ 287)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {exportError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
            {exportError}
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === tab.id
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#1E3A8A]" />
            <h3 className="text-sm font-semibold text-slate-900">
              Ma trận Phân quyền RBAC 04 Vai trò Nghiệp vụ
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Vai trò hiện tại: <strong className="text-slate-900">{activeAccount.roleLabel}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Vai trò nghiệp vụ</th>
                <th className="py-2.5 px-3">Đề tài QĐ 402</th>
                <th className="py-2.5 px-3">Tạp chí 12 bước</th>
                <th className="py-2.5 px-3">QĐ 287 &amp; HEMIS</th>
                <th className="py-2.5 px-3">Điều hành BGH</th>
                <th className="py-2.5 px-4 text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ROLE_MATRIX_ROWS.map((row) => {
                const isCurrent = row.roleKey === activeAccount.role;
                return (
                  <tr key={row.roleKey} className={isCurrent ? 'bg-[#1E3A8A]/[0.04]' : 'hover:bg-slate-50/60'}>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{row.roleLabel}</div>
                      <div className="text-slate-500">{row.scope}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-700">{row.qd402}</td>
                    <td className="py-3 px-3 text-slate-700">{row.journal}</td>
                    <td className="py-3 px-3 text-slate-700">{row.qd287}</td>
                    <td className="py-3 px-3 text-slate-700">{row.exec}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Phiên hiện tại
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            nav: 'qd402' as const,
            icon: FolderKanban,
            title: 'Phân hệ 1 · QĐ 402',
            desc: 'Quản lý đề tài 07 giai đoạn, checklist & rà soát AI Prompt 2.1.',
            allowed: activeAccount.allowedNavs.includes('qd402'),
          },
          {
            nav: 'journal' as const,
            icon: BookOpen,
            title: 'Phân hệ 2 · Tạp chí',
            desc: 'Quy trình 12 bước, kiểm tra COI & sơ loại AI Prompt 2.2.',
            allowed: activeAccount.allowedNavs.includes('journal'),
          },
          {
            nav: 'qd287_hemis' as const,
            icon: Scale,
            title: 'QĐ 287 & HEMIS',
            desc: 'Quy đổi giờ chuẩn nhiều tác giả & xuất CSV Sheet NV/BBKH.',
            allowed: activeAccount.allowedNavs.includes('qd287_hemis'),
          },
          {
            nav: 'dashboard' as const,
            icon: LayoutDashboard,
            title: 'Điều hành BGH',
            desc: 'Theo dõi rủi ro quá hạn & tổng hợp điều hành Prompt 2.4.',
            allowed: activeAccount.allowedNavs.includes('dashboard'),
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.nav}
              type="button"
              disabled={!card.allowed}
              onClick={() => card.allowed && onNavigate(card.nav)}
              className={`text-left p-4 bg-white border border-slate-200 rounded-xl transition-colors ${
                card.allowed
                  ? 'hover:border-[#1E3A8A]/50 hover:bg-slate-50/60'
                  : 'opacity-50 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4 text-[#1E3A8A]" />
                {card.allowed ? (
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <span className="text-[11px] text-slate-400">Ngoài phạm vi quyền</span>
                )}
              </div>
              <div className="text-sm font-semibold text-slate-900 mt-2.5">{card.title}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {filteredSections.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Không tìm thấy mục hướng dẫn khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filteredSections.map((sec) => {
            const canJump = sec.targetNav
              ? activeAccount.allowedNavs.includes(sec.targetNav)
              : false;
            return (
              <article
                key={sec.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#1E3A8A] bg-[#1E3A8A]/10 px-2 py-0.5 rounded">
                        {sec.number}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{sec.title}</h3>
                    </div>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed max-w-3xl">
                      {sec.summary}
                    </p>
                  </div>

                  {sec.targetNav && sec.targetLabel && canJump && (
                    <button
                      type="button"
                      onClick={() => onNavigate(sec.targetNav!)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E3A8A] bg-white border border-[#1E3A8A]/30 rounded-lg hover:bg-slate-50 shrink-0"
                    >
                      <span>{sec.targetLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="p-5 space-y-3.5">
                  {sec.steps.map((step, idx) => (
                    <div
                      key={step.stepTitle}
                      className="flex items-start gap-3 pb-3.5 last:pb-0 border-b last:border-b-0 border-slate-100"
                    >
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          {step.stepTitle}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{step.detail}</p>
                      </div>
                    </div>
                  ))}

                  {sec.notes && sec.notes.length > 0 && (
                    <div className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Lưu ý nghiệp vụ</span>
                      </div>
                      {sec.notes.map((n) => (
                        <p key={n} className="text-xs text-slate-600 leading-relaxed">
                          {n}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
