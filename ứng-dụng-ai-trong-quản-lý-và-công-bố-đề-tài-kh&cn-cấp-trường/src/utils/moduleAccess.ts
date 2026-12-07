import type { UserRoleKey } from '../types/academic';

/**
 * Mirror of backend ModuleAccess: Phòng KH,CN&ĐMST (đề tài + QĐ 287) and Tạp chí Khoa học never read each other's
 * records; Ban Giám hiệu reads all; Quản trị hệ thống reads only accounts and the audit trail.
 */
export type BusinessModule = 'PROJECT' | 'JOURNAL' | 'QD287' | 'ADMIN' | 'OTHER';

export function classifyModuleLabel(label: string | undefined): BusinessModule {
  const v = (label ?? '').toLowerCase();
  if (v.includes('402')) return 'PROJECT';
  if (v.includes('287')) return 'QD287';
  if (v.includes('tạp chí') || v.includes('journal')) return 'JOURNAL';
  if (v.includes('quản trị')) return 'ADMIN';
  return 'OTHER';
}

export function canReadModuleTrail(role: UserRoleKey, module: BusinessModule): boolean {
  switch (role) {
    case 'executive_board':
    case 'system_admin':
      return true;
    case 'research_specialist':
    case 'research_manager':
      return module === 'PROJECT' || module === 'QD287';
    case 'journal_specialist':
    case 'journal_manager':
      return module === 'JOURNAL';
    default:
      return false;
  }
}

export function canReadProposal(role: UserRoleKey, targetModule: string): boolean {
  if (role === 'system_admin') return false;
  const module: BusinessModule =
    targetModule === 'QD402' ? 'PROJECT' : targetModule === 'JOURNAL' ? 'JOURNAL' : 'OTHER';
  return canReadModuleTrail(role, module);
}

export function canReadAiTask(role: UserRoleKey, taskType: string): boolean {
  const t = taskType.toLowerCase();
  if (t.includes('exec')) return role === 'executive_board' || role === 'system_admin';
  return canReadModuleTrail(role, classifyModuleLabel(t.includes('journal') ? 'journal' : t));
}
