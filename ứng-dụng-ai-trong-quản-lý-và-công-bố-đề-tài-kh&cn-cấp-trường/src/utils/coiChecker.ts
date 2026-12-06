import type { JournalManuscript, ReviewerProfile } from '../types/academic';

export interface CoiCheckResult {
  level: 'HARD' | 'HIGH' | 'MED' | 'NONE';
  text: string | null;
}

export function normalizeAcademicName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(/^(?:(?:pgs|gs|ts|ths|ks|cn|bs|gv|ncs)\.?\s*)+/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function checkConflictOfInterest(
  ms: Pick<JournalManuscript, 'authors' | 'affiliation'>,
  rev: Pick<ReviewerProfile, 'name' | 'unit' | 'isInternalTVU'>,
): CoiCheckResult {
  const revNorm = normalizeAcademicName(rev.name);
  const authorNorms = (ms.authors || '')
    .split(/[,;]|\s+và\s+|\s+&\s+/i)
    .map(normalizeAcademicName)
    .filter(Boolean);

  if (revNorm && authorNorms.includes(revNorm)) {
    return { level: 'HARD', text: 'Chặn cứng (COI): Trùng tác giả bản thảo' };
  }

  const msAffil = (ms.affiliation || '').toLowerCase();
  const revUnit = (rev.unit || '').trim().toLowerCase();
  const isTvuAuthor = msAffil.includes('trưng vương') || /\btvu\b/.test(msAffil);

  if (rev.isInternalTVU && isTvuAuthor && revUnit.length > 0 && msAffil.includes(revUnit)) {
    return { level: 'HIGH', text: `Xung đột lợi ích tiềm ẩn: Cùng đơn vị (${rev.unit})` };
  }
  if (rev.isInternalTVU && isTvuAuthor) {
    return { level: 'MED', text: 'Lưu ý: Cùng trường ĐH Trưng Vương' };
  }
  return { level: 'NONE', text: null };
}

export function isReviewerAlreadyAssigned(
  assignedReviewers: string[],
  rev: Pick<ReviewerProfile, 'name' | 'affiliation'>,
): boolean {
  const exactLabel = `${rev.name} (${rev.affiliation})`.toLowerCase();
  const exactName = rev.name.trim().toLowerCase();
  const namePrefix = `${exactName} (`;
  return assignedReviewers.some((entry) => {
    const lower = entry.trim().toLowerCase();
    return lower === exactLabel || lower === exactName || lower.startsWith(namePrefix);
  });
}
