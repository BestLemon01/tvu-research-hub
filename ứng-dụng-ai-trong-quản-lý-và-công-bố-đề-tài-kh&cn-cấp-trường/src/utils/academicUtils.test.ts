import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateQD287Hours } from './qd287Calculator.ts';
import { checkConflictOfInterest, isReviewerAlreadyAssigned } from './coiChecker.ts';

test('calculateQD287Hours: single author gets 100% base hours', () => {
  assert.equal(
    calculateQD287Hours('Bài báo quốc tế (WoS/Scopus)', 1, 'Tác giả chính / Chủ nhiệm'),
    600,
  );
  assert.equal(
    calculateQD287Hours('Bài báo Tạp chí KH ĐH Trưng Vương', 1, 'Đồng tác giả'),
    180,
  );
});

test('calculateQD287Hours: multi-author splits 1/3 lead bonus + 2/3 shared pool', () => {
  // 180 base, 3 authors: shared = 120/3 = 40; lead = 60 + 40 = 100; co-author = 40
  assert.equal(
    calculateQD287Hours('Bài báo Tạp chí KH ĐH Trưng Vương', 3, 'Tác giả chính / Chủ nhiệm'),
    100,
  );
  assert.equal(
    calculateQD287Hours('Bài báo Tạp chí KH ĐH Trưng Vương', 3, 'Tác giả liên hệ'),
    100,
  );
  assert.equal(
    calculateQD287Hours('Bài báo Tạp chí KH ĐH Trưng Vương', 3, 'Đồng tác giả'),
    40,
  );
});

test('checkConflictOfInterest: handles & author delimiter, TVU abbreviation, and empty unit safely', () => {
  const hard = checkConflictOfInterest(
    { authors: 'TS. Trần Văn A & ThS. Nguyễn Thị B', affiliation: 'Khoa Luật, TVU' },
    { name: 'Nguyễn Thị B', unit: 'Khoa Luật', isInternalTVU: true },
  );
  assert.equal(hard.level, 'HARD');

  const highTvu = checkConflictOfInterest(
    { authors: 'ThS. Hoàng Thị Mai', affiliation: 'Khoa CNTT, TVU' },
    { name: 'TS. Phạm Văn X', unit: 'Khoa CNTT', isInternalTVU: true },
  );
  assert.equal(highTvu.level, 'HIGH');

  const emptyUnitNoFalseHigh = checkConflictOfInterest(
    { authors: 'ThS. Hoàng Thị Mai', affiliation: 'Khoa CNTT, Trường ĐH Trưng Vương' },
    { name: 'TS. Phạm Văn X', unit: '', isInternalTVU: true },
  );
  assert.equal(emptyUnitNoFalseHigh.level, 'MED');
});

test('isReviewerAlreadyAssigned: does not collide on prefix names', () => {
  const assigned = ['TS. Nguyễn Văn An (Đại học Kinh tế Quốc dân)'];
  assert.equal(
    isReviewerAlreadyAssigned(assigned, { name: 'TS. Nguyễn Văn A', affiliation: 'Học viện Tài chính' }),
    false,
  );
  assert.equal(
    isReviewerAlreadyAssigned(assigned, { name: 'TS. Nguyễn Văn An', affiliation: 'Đại học Kinh tế Quốc dân' }),
    true,
  );
});
