import type { ProductCategoryQD287, ResearchOutputRecord } from '../types/academic';

export const QD287_BASE_HOURS: Record<ProductCategoryQD287, number> = {
  'Bài báo quốc tế (WoS/Scopus)': 600,
  'Bài báo Tạp chí HĐGSNN (>= 0.75đ)': 300,
  'Bài báo Tạp chí KH ĐH Trưng Vương': 180,
  'Đề tài KH&CN cấp Trường (Nghiệm thu)': 240,
  'Sách chuyên khảo / Giáo trình': 450,
  'Sáng kiến cải tiến kỹ thuật / Quản lý': 150,
};

/**
 * Quy đổi giờ NCKH theo QĐ 287:
 * - Nếu 1 tác giả: hưởng 100% định mức giờ chuẩn.
 * - Nếu >= 2 tác giả: Tác giả chính / Chủ nhiệm hoặc Tác giả liên hệ được hưởng 1/3 định mức ưu tiên,
 *   2/3 còn lại chia đều cho tất cả tác giả (làm tròn 1 chữ số thập phân).
 */
export function calculateQD287Hours(
  category: ProductCategoryQD287,
  totalAuthors: number,
  role: ResearchOutputRecord['role'],
  customBaseHours?: number,
): number {
  const base = customBaseHours ?? QD287_BASE_HOURS[category] ?? 180;
  const n = Math.max(1, Math.floor(totalAuthors));
  if (n === 1) {
    return base;
  }
  const sharedPool = (base * 2) / 3;
  const perAuthorShared = sharedPool / n;
  const leadBonus = role === 'Đồng tác giả' ? 0 : base / 3;
  return Math.round((leadBonus + perAuthorShared) * 10) / 10;
}
