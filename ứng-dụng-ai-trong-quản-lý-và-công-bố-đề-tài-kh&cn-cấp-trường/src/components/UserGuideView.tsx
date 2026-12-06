import { useState } from 'react';
import { FileDown, Search } from 'lucide-react';
import type { ActiveNavSection, SimulatedAccount, UserRoleKey } from '../types/academic';
import type { RoleMatrixRowExport } from '../utils/exportGuideDocx';

interface UserGuideViewProps {
  activeAccount: SimulatedAccount;
  onNavigate: (section: ActiveNavSection) => void;
}

type GuideCategory = 'ALL' | 'ROLES' | 'QD402' | 'JOURNAL' | 'SYNC' | 'QD287' | 'SAFETY';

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
    qd402: 'Đăng ký, chỉnh sửa thuyết minh, xin gia hạn & tự rà soát AI (chỉ hồ sơ cá nhân)',
    journal: 'Nộp bài, nhận ý kiến phản biện ẩn danh & gửi giải trình chỉnh sửa ở Bước 8',
    qd287: 'Kê khai, sửa/xóa sản phẩm chưa thẩm định & theo dõi định mức 120h/năm',
    exec: 'Không truy cập',
  },
  {
    roleKey: 'research_manager',
    roleLabel: 'Quản lý NCKH',
    scope: 'Phòng KHCN-ĐMST',
    qd402: 'Duyệt 07 giai đoạn, checklist, duyệt gia hạn, nghiệm thu, xuất TMP-04 & Chiều 1',
    journal: 'Xem phối hợp toàn trường',
    qd287: 'Thẩm định đạt / yêu cầu bổ sung QĐ 287 & Xuất CSV HEMIS',
    exec: 'Xem tổng quan & chạy Báo cáo Điều hành AI',
  },
  {
    roleKey: 'journal_manager',
    roleLabel: 'Quản lý Tạp chí',
    scope: 'Xuất bản Tạp chí ĐHTV',
    qd402: 'Xem tiến độ đề tài liên kết',
    journal: 'Điều phối 12 bước, kiểm tra COI, quản lý Danh mục chuyên gia, tổng hợp phản biện & Chiều 2',
    qd287: 'Xem dữ liệu sau khi đồng bộ DOI',
    exec: 'Theo dõi cảnh báo phản biện quá hạn',
  },
  {
    roleKey: 'executive_board',
    roleLabel: 'Ban Giám hiệu',
    scope: 'Lãnh đạo Trường & Quản trị hệ thống',
    qd402: 'Giám sát tổng thể, duyệt đề xuất AI & xem lịch sử xử lý',
    journal: 'Giám sát tổng thể 12 bước & danh mục chuyên gia',
    qd287: 'Xem tổng hợp giờ chuẩn toàn trường & Xuất CSV HEMIS',
    exec: 'Toàn quyền Báo cáo Điều hành AI, Quản trị tài khoản & Nhật ký thẩm định',
  },
];

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'roles-intro',
    category: 'ROLES',
    number: '01',
    title: 'Phân quyền 04 vai trò & tìm nhanh toàn hệ thống (Ctrl+K)',
    summary:
      'Mọi thao tác được kiểm soát theo đúng vai trò nghiệp vụ và phạm vi dữ liệu; nhấn Ctrl+K bất kỳ lúc nào để mở nhanh đề tài, bản thảo, giảng viên hoặc phân hệ.',
    steps: [
      {
        stepTitle: 'Chủ nhiệm đề tài (PI)',
        detail:
          'Chỉ nhìn thấy và thao tác trên hồ sơ đề tài, bản thảo và sản phẩm NCKH của chính mình. Có thể nộp đề nghị gia hạn, gửi giải trình chỉnh sửa phản biện ở Bước 8 và bổ sung minh chứng QĐ 287 khi được yêu cầu.',
      },
      {
        stepTitle: 'Quản lý NCKH (Phòng KHCN-ĐMST)',
        detail:
          'Thẩm định 07 thành phần QĐ 402 (cập nhật trạng thái và ghi chú minh chứng trực tiếp), phê duyệt/từ chối gia hạn, ghi nhận xếp loại Hội đồng Nghiệm thu, kích hoạt Liên thông Chiều 1 và thẩm định giờ NCKH QĐ 287.',
      },
      {
        stepTitle: 'Quản lý Tạp chí (Xuất bản Tạp chí)',
        detail:
          'Quản lý riêng Hàng đợi Bản thảo và Danh mục Chuyên gia, ghi nhận tỷ lệ trùng lặp Bước 3, mời hoặc gỡ phản biện có kiểm tra COI, lập phiếu tổng hợp phản biện ẩn danh theo vòng (R1/R2) và cấp DOI Chiều 2.',
      },
      {
        stepTitle: 'Ban Giám hiệu & Quản trị',
        detail:
          'Giám sát cảnh báo quá hạn, đề nghị gia hạn chờ duyệt, chạy Báo cáo Điều hành AI, quản lý tài khoản (thu hồi phiên đăng nhập ngay khi đổi quyền/khóa) và tra cứu Nhật ký thẩm định.',
      },
    ],
  },
  {
    id: 'qd402-guide',
    category: 'QD402',
    number: '02',
    title: 'Phân hệ 1: Quản lý đề tài KH&CN 07 giai đoạn (QĐ 402)',
    summary:
      'Hồ sơ chi tiết chia 4 thẻ rõ ràng: Tổng quan & Xử lý, Thuyết minh & Đính kèm, Trợ lý AI và Lịch sử hồ sơ.',
    targetNav: 'qd402',
    targetLabel: 'Mở Phân hệ 1 (QĐ 402)',
    steps: [
      {
        stepTitle: 'Bước 1 — Đăng ký / Tiếp nhận hồ sơ qua bảng trượt',
        detail:
          'Nhấn "Đăng ký đề tài mới" (hoặc "Tiếp nhận hồ sơ mới") để nhập tên đề tài, chủ nhiệm, kinh phí, ngày bắt đầu, hạn hoàn thành và thuyết minh ban đầu.',
      },
      {
        stepTitle: 'Bước 2 — Kiểm tra 07 thành phần, xin gia hạn & rà soát AI',
        detail:
          'Tại thẻ "Tổng quan & Xử lý", cán bộ đánh dấu từng mục checklist và lưu ghi chú minh chứng trực tiếp. Chủ nhiệm hoặc cán bộ có thể gửi "Xin gia hạn" để Phòng KHCN-ĐMST phê duyệt. Mở thẻ "Thuyết minh & Đính kèm" để trích xuất .docx/.pdf (tối đa 120.000 ký tự) và chuyển sang thẻ "Trợ lý AI" để chạy Prompt 2.1.',
      },
      {
        stepTitle: 'Bước 3 — Cổng điều kiện Nghiệm thu & Lưu trữ',
        detail:
          'Khi duyệt chuyển sang "Nghiệm thu", hệ thống kiểm tra không còn mục 1–6 nào Chưa đạt, ghi nhận xếp loại Hội đồng (Xuất sắc / Khá / Đạt) + Số Quyết định và tự động tạo bản ghi 240h tại Sheet NV QĐ 287 (chờ thẩm định). Giai đoạn "Lưu trữ" yêu cầu đủ 7/7 thành phần Đạt.',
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
    title: 'Phân hệ 2: Xuất bản Tạp chí (12 bước xuất bản)',
    summary:
      'Tách biệt Hàng đợi Bản thảo với Danh mục Chuyên gia, bảo mật phản biện kín hai chiều theo từng vòng R1/R2.',
    targetNav: 'journal',
    targetLabel: 'Mở Phân hệ 2 (Tạp chí)',
    steps: [
      {
        stepTitle: 'Bước 1 — Sơ loại, ghi nhận tỷ lệ trùng lặp & chạy AI (Prompt 2.2)',
        detail:
          'Ghi nhận tỷ lệ trùng lặp (%) ngay tại thẻ "Quy trình & Xuất bản" (cảnh báo khi ≥ 20%). Chuyển sang thẻ "Bản thảo & Trợ lý AI" để trích xuất file Word/PDF và chạy AI sơ loại cấu trúc Việt/Anh.',
      },
      {
        stepTitle: 'Bước 2 — Mời / Gỡ chuyên gia phản biện & lập phiếu tổng hợp ẩn danh',
        detail:
          'Tại thẻ "Phản biện & Chỉnh sửa", hệ thống tự động cảnh báo xung đột lợi ích (COI) cùng đơn vị hoặc trùng tác giả. Tòa soạn có thể gỡ phân công khi cần và lưu "Phiếu tổng hợp phản biện ẩn danh" (hệ thống tự che tên chuyên gia thành [Phản biện ẩn danh] trước khi hiển thị cho tác giả).',
      },
      {
        stepTitle: 'Bước 3 — Tác giả chỉnh sửa ở Bước 8 & duyệt đăng',
        detail:
          'Khi bản thảo ở Bước 8, tác giả xem ý kiến phản biện ẩn danh, nhập "Giải trình chỉnh sửa" và gửi lại để bản thảo tự chuyển sang Bước 9 (Thẩm định sau sửa). Khi xuất bản ở Bước 12, từ chối hoặc rút bài, hệ thống tự giải phóng số lượng đang phản biện của chuyên gia.',
      },
    ],
  },
  {
    id: 'two-way-sync',
    category: 'SYNC',
    number: '04',
    title: 'Liên thông dữ liệu 2 chiều (Đề tài ↔ Tạp chí ↔ QĐ 287)',
    summary:
      'Loại bỏ nhập liệu lặp lại giữa Phòng KHCN-ĐMST và Tòa soạn Tạp chí, tự động khép kín hồ sơ công bố.',
    targetNav: 'qd402',
    targetLabel: 'Mở Phân hệ Đề tài QĐ 402',
    steps: [
      {
        stepTitle: 'Chiều 1 (Đề tài Nghiệm thu → Bản thảo Tạp chí)',
        detail:
          'Từ giai đoạn Nghiệm thu trở lên, Phòng KHCN-ĐMST nhấn "Chuyển sang Tạp chí (Chiều 1)" để khởi tạo bản thảo Bước 1 kèm metadata đề tài (có chống trùng lặp).',
      },
      {
        stepTitle: 'Chiều 2 (Cấp DOI Bước 12 → Đề tài QĐ 402 & Sheet BBKH)',
        detail:
          'Tòa soạn kiểm tra DOI qua Crossref và nhấn "Cấp DOI & Đồng bộ Chiều 2". Hệ thống cập nhật DOI, đánh dấu Đạt mục 7 (Minh chứng sản phẩm) của đề tài liên kết, chuyển đề tài sang Lưu trữ và tạo bản ghi Sheet BBKH ở trạng thái Chờ thẩm định.',
      },
    ],
  },
  {
    id: 'qd287-hemis',
    category: 'QD287',
    number: '05',
    title: 'Quy đổi giờ NCKH (QĐ 287) & xuất dữ liệu HEMIS',
    summary:
      'Tính giờ tự động theo công thức QĐ 287 (1/3 ưu tiên + 2/3 chia đều), theo dõi định mức 120 giờ/năm và xuất CSV chỉ gồm các dòng đã thẩm định.',
    targetNav: 'qd287_hemis',
    targetLabel: 'Mở Quy đổi giờ NCKH & xuất HEMIS',
    steps: [
      {
        stepTitle: 'Bước 1 — Kê khai, chỉnh sửa và theo dõi định mức 120 giờ/năm',
        detail:
          'Nhấn "Kê khai sản phẩm" để mở bảng trượt nhập thông tin và xem trước giờ quy đổi. Giảng viên có thể chỉnh sửa hoặc xóa các sản phẩm chưa được thẩm định. Bảng tổng hợp chỉ cộng giờ các sản phẩm ở trạng thái Đã thẩm định.',
      },
      {
        stepTitle: 'Bước 2 — Thẩm định đạt / Yêu cầu bổ sung minh chứng',
        detail:
          'Phòng KHCN-ĐMST có thể chọn "Duyệt" hoặc "Bổ sung" (kèm lý do cụ thể). Khi giảng viên chỉnh sửa và lưu lại sản phẩm đang ở trạng thái "Yêu cầu bổ sung", hệ thống tự đưa về hàng đợi "Chờ thẩm định".',
      },
      {
        stepTitle: 'Bước 3 — Lọc theo năm & xuất CSV chuẩn HEMIS + đối soát AI',
        detail:
          'Chọn Sheet BBKH hoặc Sheet NV và năm cần xuất rồi nhấn "Xuất CSV" (file UTF-8 BOM mở chuẩn trên Excel, chỉ bao gồm bản ghi Đã thẩm định). Sử dụng mục Đối soát AI (Prompt 2.3) ở cuối trang để kiểm tra chéo thiếu sót minh chứng.',
      },
    ],
  },
  {
    id: 'safety-faq',
    category: 'SAFETY',
    number: '06',
    title: 'Nguyên tắc an toàn AI & bảo mật tài khoản',
    summary:
      'AI chỉ đóng vai trò trợ lý dự thảo — mọi quyết định chuyên môn đều do con người phê duyệt và lưu lịch sử truy vết.',
    targetNav: 'ai_governance',
    targetLabel: 'Mở Trợ lý AI',
    steps: [
      {
        stepTitle: '03 nguyên tắc an toàn AI cốt lõi',
        detail:
          '(1) AI hỗ trợ, con người phê duyệt — AI không tự ý chuyển giai đoạn hay sửa giờ chuẩn; (2) Tự động che thông tin nhạy cảm (CCCD, email, số điện thoại) trước khi phân tích; (3) Không tự bịa dữ liệu — thông tin thiếu phải ghi rõ "Không tìm thấy trong hồ sơ".',
      },
      {
        stepTitle: 'Đổi mật khẩu định kỳ & thu hồi phiên đăng nhập',
        detail:
          'Nhấn "Đổi mật khẩu" ở góc dưới thanh điều hướng để cập nhật mật khẩu cá nhân (tối thiểu 8 ký tự). Khi đổi mật khẩu hoặc quản trị viên khóa/đổi vai trò tài khoản, mọi phiên đăng nhập cũ sẽ bị thu hồi ngay lập tức.',
      },
    ],
  },
];

const CATEGORY_TABS: Array<{ id: GuideCategory; label: string }> = [
  { id: 'ALL', label: 'Tất cả chuyên mục' },
  { id: 'ROLES', label: 'Vai trò & phím tắt' },
  { id: 'QD402', label: 'Đề tài KH&CN' },
  { id: 'JOURNAL', label: 'Xuất bản Tạp chí' },
  { id: 'SYNC', label: 'Liên thông hai chiều' },
  { id: 'QD287', label: 'Giờ NCKH & HEMIS' },
  { id: 'SAFETY', label: 'An toàn & Bảo mật AI' },
];

export function UserGuideView({ activeAccount, onNavigate }: UserGuideViewProps) {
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
      setExportError(err instanceof Error ? err.message : 'Không thể xuất file .docx.');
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
        (s) => s.stepTitle.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q),
      );
    return matchCat && matchText;
  });

  return (
    <div className="space-y-8">
      {/* Header — ONE primary button */}
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div className="max-w-3xl">
          <h1 className="font-editorial text-[24px] sm:text-[28px] leading-snug text-[var(--ink)]">
            Hướng dẫn thao tác quản lý đề tài, biên tập tạp chí, liên thông dữ liệu hai chiều và quy đổi giờ NCKH
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1 leading-relaxed">
            Quy trình quản lý đề tài KH&amp;CN (theo QĐ 402/QĐ-ĐHTV), xuất bản tạp chí 12 bước, liên
            thông dữ liệu hai chiều, quy đổi giờ NCKH (theo QĐ 287/QĐ-ĐHTV) và xuất dữ liệu HEMIS
            tại Trường Đại học Trưng Vương
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportDocx}
          disabled={isExportingDocx}
          className="btn-primary shrink-0"
        >
          <FileDown className="w-4 h-4" />
          <span>{isExportingDocx ? 'Đang tạo tệp .docx...' : 'Xuất tài liệu (.docx)'}</span>
        </button>
      </div>

      {exportError && <div className="callout-ledger callout-ledger--danger">{exportError}</div>}

      {/* Underline Category Tabs + Search */}
      <div className="space-y-3">
        <div className="border-b border-[var(--line)] flex items-center gap-6 overflow-x-auto">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategoryFilter(tab.id)}
              className={`tab-underline ${
                categoryFilter === tab.id ? 'tab-underline--active' : ''
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative max-w-sm">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm hướng dẫn (TMP-04, gia hạn, DOI, HEMIS)..."
            className="field-input pl-9"
          />
        </div>
      </div>

      {/* Role Matrix */}
      <section className="ledger-sheet overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[#F4F3EF]/55 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-[21px] text-[var(--ink)]">
            Ma trận phân quyền 4 vai trò nghiệp vụ
          </h2>
          <span className="text-[13px] text-[var(--muted)]">
            Vai trò hiện tại:{' '}
            <span className="font-medium text-[var(--ink)]">{activeAccount.roleLabel}</span>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] text-[13px] font-medium text-[var(--muted)]">
                <th className="py-3 px-4 font-medium">Vai trò nghiệp vụ</th>
                <th className="py-3 px-3 font-medium">Đề tài KH&amp;CN</th>
                <th className="py-3 px-3 font-medium">Xuất bản Tạp chí</th>
                <th className="py-3 px-3 font-medium">Quy đổi giờ &amp; HEMIS</th>
                <th className="py-3 px-3 font-medium">Điều hành &amp; Cảnh báo</th>
                <th className="py-3 px-4 font-medium text-right">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[14px]">
              {ROLE_MATRIX_ROWS.map((row) => {
                const isCurrent = row.roleKey === activeAccount.role;
                return (
                  <tr
                    key={row.roleKey}
                    className={
                      isCurrent ? 'bg-[#1B44B8]/[0.03]' : 'hover:bg-[var(--g-main)]/50'
                    }
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--ink)]">{row.roleLabel}</div>
                      <div className="text-[13px] text-[var(--muted)]">{row.scope}</div>
                    </td>
                    <td className="py-3.5 px-3 text-[var(--ink)]">{row.qd402}</td>
                    <td className="py-3.5 px-3 text-[var(--ink)]">{row.journal}</td>
                    <td className="py-3.5 px-3 text-[var(--ink)]">{row.qd287}</td>
                    <td className="py-3.5 px-3 text-[var(--ink)]">{row.exec}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--action)]">
                          <span className="status-dot status-dot--action" aria-hidden="true" />
                          Phiên hiện tại
                        </span>
                      ) : (
                        <span className="text-[var(--muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick-Jump Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            nav: 'qd402' as const,
            title: 'Phân hệ 1 · QĐ 402',
            desc: 'Quản lý đề tài 07 giai đoạn, gia hạn, checklist và AI Prompt 2.1.',
            allowed: activeAccount.allowedNavs.includes('qd402'),
          },
          {
            nav: 'journal' as const,
            title: 'Phân hệ 2 · Tạp chí',
            desc: 'Quy trình 12 bước, kiểm tra COI, vòng phản biện R1/R2 và AI Prompt 2.2.',
            allowed: activeAccount.allowedNavs.includes('journal'),
          },
          {
            nav: 'qd287_hemis' as const,
            title: 'Quy đổi giờ & HEMIS',
            desc: 'Quy đổi giờ chuẩn định mức 120h/năm và xuất CSV Sheet NV/BBKH.',
            allowed: activeAccount.allowedNavs.includes('qd287_hemis'),
          },
          {
            nav: 'dashboard' as const,
            title: 'Điều hành & Cảnh báo',
            desc: 'Theo dõi rủi ro quá hạn, duyệt gia hạn và tổng hợp AI Prompt 2.4.',
            allowed: activeAccount.allowedNavs.includes('dashboard'),
          },
        ].map((card) => (
          <button
            key={card.nav}
            type="button"
            disabled={!card.allowed}
            onClick={() => card.allowed && onNavigate(card.nav)}
            className={`text-left p-5 ledger-sheet flex flex-col justify-between gap-4 ${
              card.allowed ? 'card-lift cursor-pointer' : 'opacity-45 cursor-not-allowed'
            }`}
          >
            <div>
              <div className="font-editorial text-[20px] text-[var(--ink)]">{card.title}</div>
              <p className="text-[15px] text-[var(--ink)] mt-2 leading-relaxed">{card.desc}</p>
            </div>
            <div className="text-[13px] font-medium text-[var(--action)]">
              {card.allowed ? 'Mở phân hệ →' : 'Ngoài phạm vi vai trò'}
            </div>
          </button>
        ))}
      </div>

      {/* Guide Articles */}
      <div className="space-y-5">
        {filteredSections.length === 0 ? (
          <div className="ledger-sheet p-8 text-center text-[15px] text-[var(--muted)]">
            Không tìm thấy mục hướng dẫn khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          filteredSections.map((sec) => {
            const canJump = sec.targetNav
              ? activeAccount.allowedNavs.includes(sec.targetNav)
              : false;
            return (
              <article key={sec.id} className="ledger-sheet overflow-hidden">
                <div className="px-6 py-5 border-b border-[var(--line)] bg-[#F4F3EF]/55 flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="flex items-baseline gap-3">
                      <span className="font-mono text-[13px] text-[var(--muted)]">
                        {sec.number}
                      </span>
                      <h3 className="font-editorial text-[22px] text-[var(--ink)]">{sec.title}</h3>
                    </div>
                    <p className="text-[15px] text-[var(--muted)] mt-1.5 leading-relaxed">
                      {sec.summary}
                    </p>
                  </div>

                  {sec.targetNav && sec.targetLabel && canJump && (
                    <button
                      type="button"
                      onClick={() => onNavigate(sec.targetNav!)}
                      className="btn-secondary btn-sm shrink-0"
                    >
                      <span>{sec.targetLabel} →</span>
                    </button>
                  )}
                </div>

                <div className="p-6 space-y-4">
                  {sec.steps.map((step, idx) => (
                    <div
                      key={step.stepTitle}
                      className="flex items-start gap-4 pb-4 last:pb-0 border-b last:border-b-0 border-[var(--line)]"
                    >
                      <span className="font-mono text-[13px] text-[var(--muted)] pt-0.5 shrink-0">
                        0{idx + 1}
                      </span>
                      <div className="space-y-1 min-w-0 max-w-3xl">
                        <div className="text-[15px] font-medium text-[var(--ink)]">
                          {step.stepTitle}
                        </div>
                        <p className="text-[16px] text-[var(--ink)] leading-[1.65]">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  ))}

                  {sec.notes && sec.notes.length > 0 && (
                    <div className="callout-ledger mt-3 space-y-1.5">
                      <div className="text-[13px] font-medium text-[var(--ink)]">
                        Lưu ý nghiệp vụ
                      </div>
                      {sec.notes.map((n) => (
                        <p key={n} className="text-[15px] text-[var(--ink)] leading-relaxed">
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
