import { useState } from 'react';
import { FileDown, Search } from 'lucide-react';
import type { ActiveNavSection, SimulatedAccount, UserRoleKey } from '../types/academic';
import type { OverviewCardExport, RoleMatrixRowExport } from '../utils/exportGuideDocx';

interface UserGuideViewProps {
  activeAccount: SimulatedAccount;
  onNavigate: (section: ActiveNavSection) => void;
}

type GuideCategory = 'ALL' | 'MATRIX' | 'ROLES' | 'QD402' | 'JOURNAL' | 'SYNC' | 'QD287' | 'SAFETY';

interface GuideSection {
  id: string;
  category: Exclude<GuideCategory, 'ALL' | 'MATRIX'>;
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

const OVERVIEW_CARDS: Array<OverviewCardExport & { nav: ActiveNavSection }> = [
  {
    nav: 'qd402',
    title: 'Đề tài KH&CN',
    desc: 'Quản lý đề tài 7 giai đoạn, gia hạn, danh mục kiểm tra hồ sơ và trợ lý AI rà soát thuyết minh.',
  },
  {
    nav: 'journal',
    title: 'Xuất bản Tạp chí',
    desc: 'Quy trình 12 bước, kiểm tra xung đột lợi ích, vòng phản biện kín và trợ lý AI sơ loại bản thảo.',
  },
  {
    nav: 'qd287_hemis',
    title: 'Quy đổi giờ NCKH & xuất HEMIS',
    desc: 'Quy đổi giờ chuẩn định mức năm, đối soát minh chứng và xuất dữ liệu chuẩn HEMIS.',
  },
  {
    nav: 'dashboard',
    title: 'Điều hành & Cảnh báo',
    desc: 'Theo dõi rủi ro quá hạn, duyệt gia hạn và tổng hợp báo cáo điều hành AI.',
  },
];

const ROLE_MATRIX_ROWS: Array<RoleMatrixRowExport & { roleKey: UserRoleKey }> = [
  {
    roleKey: 'research_manager',
    roleLabel: '1. Quản lý KH&CN',
    scope: '(Trưởng phòng KH,CN&ĐMST)',
    qd402:
      'Xem nghiệp vụ quản lý đề tài, dữ liệu liên thông hai chiều & báo cáo liên quan; phê duyệt/chốt đầu việc thuộc thẩm quyền lãnh đạo phòng (không sửa trực tiếp thao tác chi tiết hằng ngày)',
    journal:
      'Xem trạng thái đề tài liên kết & dữ liệu liên thông hai chiều (không sửa nghiệp vụ tạp chí)',
    qd287: 'Xem quy đổi giờ & báo cáo liên quan; phê duyệt/chốt thẩm định thuộc thẩm quyền',
    exec: 'Xem tổng quan điều hành, cảnh báo tiến độ & báo cáo điều hành liên quan',
  },
  {
    roleKey: 'journal_manager',
    roleLabel: '2. Quản lý Tạp chí',
    scope: '(Tổng Biên tập Tạp chí Khoa học)',
    qd402: 'Xem tiến độ đề tài liên kết & dữ liệu liên thông hai chiều (không sửa nghiệp vụ đề tài)',
    journal:
      'Xem nghiệp vụ xuất bản 12 bước, dữ liệu liên thông hai chiều & báo cáo liên quan; phê duyệt/chốt đầu việc thuộc thẩm quyền (không sửa trực tiếp thao tác chi tiết hằng ngày)',
    qd287: 'Xem dữ liệu công bố liên quan sau đồng bộ hai chiều',
    exec: 'Xem cảnh báo tiến độ xuất bản/phản biện & báo cáo liên quan',
  },
  {
    roleKey: 'research_specialist',
    roleLabel: '3. Chuyên viên Phòng KH,CN&ĐMST',
    scope: '',
    qd402:
      'Thấy, thao tác & chỉnh sửa trực tiếp toàn bộ nghiệp vụ quản lý đề tài 7 giai đoạn và liên thông hai chiều',
    journal: 'Xem tiến độ đề tài liên kết & nội dung liên thông hai chiều',
    qd287:
      'Thấy, thao tác & chỉnh sửa trực tiếp quy đổi giờ NCKH, đối soát minh chứng & xuất dữ liệu HEMIS',
    exec: 'Xem tổng quan, theo dõi cảnh báo & chạy tổng hợp báo cáo liên quan',
  },
  {
    roleKey: 'journal_specialist',
    roleLabel: '4. Chuyên viên Tạp chí Khoa học',
    scope: '',
    qd402: 'Xem tiến độ đề tài liên kết & nội dung liên thông hai chiều',
    journal:
      'Thấy, thao tác & chỉnh sửa trực tiếp quy trình xuất bản 12 bước, danh mục chuyên gia & liên thông hai chiều',
    qd287: 'Xem dữ liệu bài báo khoa học sau đồng bộ liên thông hai chiều',
    exec: 'Theo dõi cảnh báo phản biện/xuất bản & báo cáo liên quan',
  },
  {
    roleKey: 'executive_board',
    roleLabel: '5. Ban Giám hiệu',
    scope: '',
    qd402: 'Xem tổng quan & tiến độ đề tài phục vụ giám sát, chỉ đạo',
    journal: 'Xem tổng quan tiến độ xuất bản & chỉ số liên quan',
    qd287: 'Xem tổng hợp giờ chuẩn & báo cáo phục vụ chỉ đạo',
    exec: 'Xem toàn diện dashboard điều hành, cảnh báo quá hạn & báo cáo điều hành AI (không can thiệp sửa dữ liệu chi tiết)',
  },
  {
    roleKey: 'pi',
    roleLabel: '6. Chủ nhiệm đề tài',
    scope: '',
    qd402:
      'Chỉ thấy & thao tác trên hồ sơ đề tài của chính mình (đăng ký, cập nhật thuyết minh, đề nghị gia hạn, rà soát AI hồ sơ cá nhân)',
    journal:
      'Chỉ xem trạng thái tiến độ/liên thông của bản thảo liên quan đến cá nhân; nhận phản biện ẩn danh & gửi giải trình chỉnh sửa khi được yêu cầu',
    qd287:
      'Chỉ kê khai/cập nhật/xóa sản phẩm chưa thẩm định & theo dõi tiến độ định mức giờ chuẩn cá nhân',
    exec: 'Không truy cập tổng quan điều hành và báo cáo điều hành của toàn trường/hai phòng',
  },
  {
    roleKey: 'system_admin',
    roleLabel: '7. Quản trị hệ thống',
    scope: '',
    qd402:
      'Giám sát kỹ thuật dữ liệu & nhật ký truy vết (không can thiệp chỉnh sửa chuyên môn đề tài)',
    journal:
      'Giám sát kỹ thuật dữ liệu & nhật ký truy vết (không can thiệp quy trình biên tập - phản biện)',
    qd287: 'Giám sát kỹ thuật dữ liệu & nhật ký thẩm định (không tự ý sửa giờ chuẩn)',
    exec: 'Quản lý tài khoản, cấp/đổi vai trò, khóa tài khoản, thu hồi phiên đăng nhập tức thì & tra cứu nhật ký hệ thống',
  },
];

const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'roles-intro',
    category: 'ROLES',
    number: '1',
    title: 'Phân quyền 7 vai trò & tìm nhanh toàn hệ thống (Ctrl+K)',
    summary:
      'Mọi thao tác được kiểm soát theo đúng vai trò nghiệp vụ và phạm vi dữ liệu; nhấn tổ hợp phím Ctrl+K bất kỳ lúc nào để mở nhanh đề tài, bản thảo, giảng viên hoặc phân hệ.',
    steps: [
      {
        stepTitle: 'Quản lý KH&CN (Trưởng phòng KH,CN&ĐMST)',
        detail:
          'Xem nghiệp vụ quản lý đề tài KH&CN, quy đổi giờ NCKH, dữ liệu liên thông hai chiều và báo cáo liên quan; phê duyệt hoặc chốt các đầu việc thuộc thẩm quyền lãnh đạo phòng (không sửa trực tiếp thao tác chi tiết hằng ngày).',
      },
      {
        stepTitle: 'Quản lý Tạp chí (Tổng Biên tập Tạp chí Khoa học)',
        detail:
          'Xem nghiệp vụ xuất bản tạp chí 12 bước, dữ liệu liên thông hai chiều và báo cáo liên quan; phê duyệt hoặc chốt các đầu việc biên tập - xuất bản thuộc thẩm quyền (không sửa trực tiếp thao tác chi tiết hằng ngày).',
      },
      {
        stepTitle: 'Chuyên viên Phòng KH,CN&ĐMST',
        detail:
          'Thấy và thao tác, chỉnh sửa trực tiếp nghiệp vụ quản lý đề tài của Phòng KH,CN&ĐMST, các nội dung liên thông hai chiều và quy đổi giờ, báo cáo liên quan.',
      },
      {
        stepTitle: 'Chuyên viên Tạp chí Khoa học',
        detail:
          'Thấy và thao tác, chỉnh sửa trực tiếp nghiệp vụ xuất bản của Tạp chí Khoa học, các nội dung liên thông hai chiều và báo cáo liên quan.',
      },
      {
        stepTitle: 'Ban Giám hiệu',
        detail:
          'Xem tổng quan điều hành, cảnh báo tiến độ, báo cáo điều hành và giám sát toàn hệ thống (thiên về theo dõi, chỉ đạo, không trực tiếp sửa dữ liệu nghiệp vụ chi tiết của từng đơn vị).',
      },
      {
        stepTitle: 'Chủ nhiệm đề tài',
        detail:
          'Chỉ thấy và thao tác trong phạm vi hồ sơ đề tài, bản thảo và sản phẩm của chính mình; ở phần theo dõi tiến độ hoặc liên thông, chỉ xem được trạng thái tiến độ liên quan đến hồ sơ của mình (không xem toàn bộ dữ liệu nội bộ hay báo cáo điều hành của hai phòng).',
      },
      {
        stepTitle: 'Quản trị hệ thống',
        detail:
          'Quản lý tài khoản người dùng, cấp mới, gán hoặc điều chỉnh vai trò, khóa tài khoản, thu hồi phiên đăng nhập tức thì và theo dõi nhật ký vận hành - thẩm định toàn hệ thống (không can thiệp chỉnh sửa nội dung chuyên môn của các đơn vị).',
      },
    ],
  },
  {
    id: 'qd402-guide',
    category: 'QD402',
    number: '2',
    title: 'Quản lý Đề tài KH&CN 7 giai đoạn (theo QĐ 402)',
    summary:
      'Hồ sơ chi tiết chia 4 thẻ rõ ràng: Tổng quan & Xử lý, Thuyết minh & Đính kèm, Trợ lý AI và Lịch sử hồ sơ.',
    targetNav: 'qd402',
    targetLabel: 'Mở Đề tài KH&CN',
    steps: [
      {
        stepTitle: 'Bước 1 - Đăng ký / Tiếp nhận hồ sơ',
        detail:
          'Nhấn "Đăng ký đề tài mới" (hoặc "Tiếp nhận hồ sơ mới") để nhập tên đề tài, chủ nhiệm, kinh phí, ngày bắt đầu, hạn hoàn thành và thuyết minh ban đầu.',
      },
      {
        stepTitle: 'Bước 2 - Kiểm tra 7 thành phần, xin gia hạn & rà soát AI',
        detail:
          'Tại thẻ "Tổng quan & Xử lý", cán bộ đánh dấu từng mục danh mục kiểm tra và lưu ghi chú minh chứng trực tiếp. Chủ nhiệm hoặc cán bộ có thể gửi "Xin gia hạn" để lãnh đạo/đơn vị có thẩm quyền xem xét phê duyệt. Mở thẻ "Thuyết minh & Đính kèm" để trích xuất .docx/.pdf và chuyển sang thẻ "Trợ lý AI" để chạy rà soát thuyết minh.',
      },
      {
        stepTitle: 'Bước 3 - Cổng điều kiện Nghiệm thu & Lưu trữ',
        detail:
          'Khi duyệt chuyển sang "Nghiệm thu", hệ thống kiểm tra không còn mục 1-6 nào chưa đạt, ghi nhận xếp loại Hội đồng (Xuất sắc / Khá / Đạt) kèm số quyết định và tự động khởi tạo bản ghi giờ NCKH (chờ thẩm định). Giai đoạn "Lưu trữ" yêu cầu đủ 7/7 thành phần đạt.',
      },
    ],
    notes: [
      '7 thành phần hồ sơ theo QĐ 402 gồm: (1) Đơn đăng ký, (2) Thuyết minh đề cương, (3) Lý lịch khoa học có xác nhận, (4) Dự toán kinh phí chi tiết, (5) Biên bản họp đơn vị, (6) Cam kết không trùng lặp/đạo văn, (7) Minh chứng sản phẩm tiền đề.',
    ],
  },
  {
    id: 'journal-guide',
    category: 'JOURNAL',
    number: '3',
    title: 'Xuất bản Tạp chí (12 bước)',
    summary:
      'Tách biệt Danh sách bản thảo với Danh mục chuyên gia, bảo mật phản biện kín hai chiều theo từng vòng.',
    targetNav: 'journal',
    targetLabel: 'Mở Xuất bản Tạp chí',
    steps: [
      {
        stepTitle: 'Bước 1 - Sơ loại, ghi nhận tỷ lệ trùng lặp & rà soát AI',
        detail:
          'Ghi nhận tỷ lệ trùng lặp (%) ngay tại thẻ "Quy trình & Xuất bản" (cảnh báo khi tỷ lệ trùng lặp cao). Chuyển sang thẻ "Bản thảo & Trợ lý AI" để trích xuất file Word/PDF và chạy AI sơ loại cấu trúc bài viết.',
      },
      {
        stepTitle: 'Bước 2 - Mời / Gỡ chuyên gia phản biện & lập phiếu tổng hợp ẩn danh',
        detail:
          'Tại thẻ "Phản biện & Chỉnh sửa", hệ thống tự động cảnh báo xung đột lợi ích cùng đơn vị hoặc trùng tác giả. Tòa soạn có thể gỡ phân công khi cần và lưu "Phiếu tổng hợp phản biện ẩn danh" (hệ thống tự che tên chuyên gia thành [Phản biện ẩn danh] trước khi hiển thị cho tác giả).',
      },
      {
        stepTitle: 'Bước 3 - Tác giả chỉnh sửa & duyệt đăng',
        detail:
          'Khi bản thảo ở bước chỉnh sửa, tác giả xem ý kiến phản biện ẩn danh, nhập "Giải trình chỉnh sửa" và gửi lại để bản thảo chuyển tiếp sang bước thẩm định sau sửa. Khi xuất bản, từ chối hoặc rút bài, hệ thống tự giải phóng số lượng đang phản biện của chuyên gia.',
      },
    ],
  },
  {
    id: 'two-way-sync',
    category: 'SYNC',
    number: '4',
    title: 'Liên thông dữ liệu hai chiều (Đề tài ↔ Tạp chí ↔ Quy đổi giờ NCKH)',
    summary:
      'Loại bỏ nhập liệu lặp lại giữa Phòng KH,CN&ĐMST và Tạp chí Khoa học, tự động khép kín hồ sơ công bố.',
    targetNav: 'qd402',
    targetLabel: 'Mở Đề tài KH&CN',
    steps: [
      {
        stepTitle: 'Chiều 1 (Đề tài Nghiệm thu → Bản thảo Tạp chí)',
        detail:
          'Từ giai đoạn Nghiệm thu trở lên, bộ phận quản lý đề tài nhấn "Chuyển sang Tạp chí (Chiều 1)" để khởi tạo bản thảo Bước 1 kèm thông tin mô tả (metadata) đề tài và kiểm tra chống trùng lặp.',
      },
      {
        stepTitle: 'Chiều 2 (Cấp DOI → Hồ sơ Đề tài & Bảng quy đổi giờ NCKH)',
        detail:
          'Tòa soạn kiểm tra mã DOI và nhấn "Cấp DOI & Đồng bộ Chiều 2". Hệ thống cập nhật DOI, đánh dấu đạt mục 7 (Minh chứng sản phẩm) của đề tài liên kết, chuyển đề tài sang Lưu trữ và tạo bản ghi bài báo khoa học ở trạng thái Chờ thẩm định.',
      },
    ],
  },
  {
    id: 'qd287-hemis',
    category: 'QD287',
    number: '5',
    title: 'Quy đổi giờ NCKH (theo QĐ 287) & xuất dữ liệu HEMIS',
    summary:
      'Tính giờ tự động theo quy định giờ chuẩn, theo dõi định mức năm và xuất dữ liệu chỉ gồm các bản ghi đã thẩm định.',
    targetNav: 'qd287_hemis',
    targetLabel: 'Mở Quy đổi giờ NCKH & xuất HEMIS',
    steps: [
      {
        stepTitle: 'Bước 1 - Kê khai, chỉnh sửa và theo dõi định mức giờ chuẩn/năm',
        detail:
          'Nhấn "Kê khai sản phẩm" để mở bảng trượt nhập thông tin và xem trước giờ quy đổi. Giảng viên có thể chỉnh sửa hoặc xóa các sản phẩm chưa được thẩm định. Bảng tổng hợp chỉ cộng giờ các sản phẩm ở trạng thái Đã thẩm định.',
      },
      {
        stepTitle: 'Bước 2 - Thẩm định đạt / Yêu cầu bổ sung minh chứng',
        detail:
          'Bộ phận thẩm định có thể chọn "Duyệt" hoặc "Bổ sung" (kèm lý do cụ thể). Khi giảng viên chỉnh sửa và lưu lại sản phẩm đang ở trạng thái "Yêu cầu bổ sung", hệ thống tự đưa về danh sách "Chờ thẩm định".',
      },
      {
        stepTitle: 'Bước 3 - Lọc theo năm & xuất dữ liệu chuẩn HEMIS + đối soát AI',
        detail:
          'Chọn tab Bài báo khoa học hoặc Nhiệm vụ KH&CN và năm cần xuất rồi nhấn "Xuất CSV" (file mã hóa chuẩn mở tốt trên bảng tính, chỉ bao gồm bản ghi Đã thẩm định). Sử dụng chức năng "Đối soát bằng AI" ở cuối trang để kiểm tra chéo thiếu sót minh chứng.',
      },
    ],
  },
  {
    id: 'safety-faq',
    category: 'SAFETY',
    number: '6',
    title: 'Nguyên tắc an toàn AI & bảo mật tài khoản',
    summary:
      'AI chỉ đóng vai trò trợ lý dự thảo - mọi quyết định chuyên môn đều do con người kiểm tra, phê duyệt và lưu lịch sử truy vết.',
    targetNav: 'ai_governance',
    targetLabel: 'Mở Trợ lý AI',
    steps: [
      {
        stepTitle: '3 nguyên tắc an toàn AI cốt lõi',
        detail:
          '(1) AI hỗ trợ, con người phê duyệt - AI không tự ý chuyển giai đoạn hay sửa giờ chuẩn; (2) Tự động che thông tin nhạy cảm (CCCD, email, số điện thoại) trước khi phân tích; (3) Không tự bịa dữ liệu - thông tin thiếu phải ghi rõ "Không tìm thấy trong hồ sơ".',
      },
      {
        stepTitle: 'Quản lý tài khoản & thu hồi phiên đăng nhập',
        detail:
          'Vai trò Quản trị hệ thống thực hiện cấp tài khoản, đổi vai trò hoặc khóa tài khoản tại mục Quản trị hệ thống; khi đổi quyền hoặc khóa tài khoản, mọi phiên đăng nhập cũ sẽ bị thu hồi ngay lập tức.',
      },
    ],
  },
];

const CATEGORY_TABS: Array<{ id: GuideCategory; label: string }> = [
  { id: 'ALL', label: 'Tất cả chuyên mục' },
  { id: 'MATRIX', label: 'Ma trận phân quyền' },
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
        overviewCards: OVERVIEW_CARDS,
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
      <div className="flex flex-wrap items-end justify-between gap-4" data-enter="">
        <div className="max-w-3xl">
          <div className="text-[12px] font-medium uppercase tracking-[0.04em] text-[var(--muted)] mb-1">
            Trường Đại học Trưng Vương · Phòng Khoa học, Công nghệ và Đổi mới sáng tạo &amp; Tạp chí
            Khoa học
          </div>
          <h1 className="font-editorial text-[24px] sm:text-[28px] leading-snug text-[var(--ink)]">
            Hướng dẫn thao tác quản lý đề tài, xuất bản tạp chí, liên thông dữ liệu hai chiều và quy
            đổi giờ NCKH
          </h1>
          <p className="text-[15px] text-[var(--muted)] mt-1 leading-relaxed">
            Quy trình quản lý đề tài KH&amp;CN (theo QĐ 402), xuất bản tạp chí 12 bước, liên thông
            dữ liệu hai chiều, quy đổi giờ NCKH (theo QĐ 287) và xuất dữ liệu HEMIS tại Trường Đại
            học Trưng Vương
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

        {categoryFilter !== 'MATRIX' && (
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
        )}
      </div>

      {/* key remounts content so the entrance fade replays on every tab switch */}
      <div key={categoryFilter} data-enter="" className="space-y-8">
      {categoryFilter === 'ALL' && (
      <section className="space-y-3">
        <h2 className="font-editorial text-[21px] text-[var(--ink)]">
          Tổng quan 4 phân hệ &amp; điều hành trọng tâm
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {OVERVIEW_CARDS.map((card) => {
            const allowed = activeAccount.allowedNavs.includes(card.nav);
            return (
              <button
                key={card.nav}
                type="button"
                disabled={!allowed}
                onClick={() => allowed && onNavigate(card.nav)}
                className={`text-left p-5 ledger-sheet flex flex-col justify-between gap-4 ${
                  allowed ? 'card-lift cursor-pointer' : 'opacity-45 cursor-not-allowed'
                }`}
              >
                <div>
                  <div className="font-editorial text-[20px] text-[var(--ink)]">{card.title}</div>
                  <p className="text-[15px] text-[var(--ink)] mt-2 leading-relaxed">{card.desc}</p>
                </div>
                <div className="text-[13px] font-medium text-[var(--action)]">
                  {allowed ? 'Mở phân hệ →' : 'Ngoài phạm vi vai trò'}
                </div>
              </button>
            );
          })}
        </div>
      </section>
      )}

      {categoryFilter === 'MATRIX' && (
      <section className="ledger-sheet overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] bg-[var(--g-main)]/55 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-editorial text-[21px] text-[var(--ink)]">
            Ma trận phân quyền 7 vai trò nghiệp vụ &amp; hệ thống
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
                <th className="py-3 px-4 font-medium">Vai trò</th>
                <th className="py-3 px-3 font-medium">Đề tài KH&amp;CN</th>
                <th className="py-3 px-3 font-medium">Xuất bản Tạp chí</th>
                <th className="py-3 px-3 font-medium">Giờ NCKH &amp; HEMIS</th>
                <th className="py-3 px-3 font-medium">Điều hành &amp; Quản trị</th>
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
                      isCurrent
                        ? 'bg-[var(--brand-50)] shadow-[inset_3px_0_0_var(--brand-500)]'
                        : 'hover:bg-[var(--g-main)]/50'
                    }
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[var(--ink)]">{row.roleLabel}</div>
                      {row.scope && (
                        <div className="text-[13px] text-[var(--muted)]">{row.scope}</div>
                      )}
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
                        <span className="text-[var(--muted)]">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      )}

      {categoryFilter !== 'MATRIX' && (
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
                <div className="px-6 py-5 border-b border-[var(--line)] bg-[var(--g-main)]/55 flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-3xl">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-[14px] text-[var(--muted)]">
                        {sec.number}.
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
                  {sec.steps.map((step, idx) => {
                    const hasExplicitPrefix =
                      step.stepTitle.startsWith('Bước ') || step.stepTitle.startsWith('Chiều ');
                    return (
                      <div
                        key={step.stepTitle}
                        className="flex items-start gap-3.5 pb-4 last:pb-0 border-b last:border-b-0 border-[var(--line)]"
                      >
                        {!hasExplicitPrefix && (
                          <span className="font-mono text-[13px] text-[var(--muted)] pt-0.5 shrink-0">
                            {idx + 1}.
                          </span>
                        )}
                        <div className="space-y-1 min-w-0 max-w-3xl">
                          <div className="text-[15px] font-medium text-[var(--ink)]">
                            {step.stepTitle}
                          </div>
                          <p className="text-[16px] text-[var(--ink)] leading-[1.65]">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                    );
                  })}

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
      )}
      </div>
    </div>
  );
}
