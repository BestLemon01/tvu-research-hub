import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import type { ResearchProject } from '../types/academic';

export async function exportTmp04Docx(project: ResearchProject, officerNote?: string): Promise<void> {
  const missingItems = project.checklist.filter((c) => c.status !== 'Đạt');
  const today = new Date().toLocaleDateString('vi-VN');

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'TRƯỜNG ĐẠI HỌC TRƯNG VƯƠNG', bold: true, size: 24 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({ text: 'PHÒNG KHOA HỌC, CÔNG NGHỆ VÀ ĐỔI MỚI SÁNG TẠO', bold: true, size: 22 }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { before: 120, after: 120 },
            children: [
              new TextRun({ text: 'PHIẾU YÊU CẦU BỔ SUNG HỒ SƠ ĐỀ TÀI KH&CN (MẪU TMP-04)', bold: true, size: 26 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            spacing: { after: 240 },
            children: [new TextRun({ text: `Ngày lập: ${today}`, italics: true, size: 22 })],
          }),
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'Mã đề tài: ', bold: true, size: 22 }),
              new TextRun({ text: project.code, size: 22 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'Tên đề tài: ', bold: true, size: 22 }),
              new TextRun({ text: project.title, size: 22 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: 'Chủ nhiệm đề tài: ', bold: true, size: 22 }),
              new TextRun({ text: `${project.principalInvestigator} (${project.unit})`, size: 22 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 200 },
            children: [
              new TextRun({ text: 'Giai đoạn hiện tại: ', bold: true, size: 22 }),
              new TextRun({ text: `${project.stage} — Hạn mốc: ${project.deadlineDate}`, size: 22 }),
            ],
          }),
          new Paragraph({
            spacing: { before: 120, after: 100 },
            children: [
              new TextRun({ text: '1. Các thành phần hồ sơ QĐ 402 cần bổ sung / làm rõ:', bold: true, size: 22 }),
            ],
          }),
          ...(missingItems.length > 0
            ? missingItems.map(
                (item, idx) =>
                  new Paragraph({
                    spacing: { after: 80 },
                    children: [
                      new TextRun({
                        text: `${idx + 1}. ${item.label} [${item.status}]: ${item.note || 'Cần bổ sung minh chứng theo QĐ 402.'}`,
                        size: 22,
                      }),
                    ],
                  }),
              )
            : [
                new Paragraph({
                  spacing: { after: 80 },
                  children: [new TextRun({ text: 'Hiện 07 thành phần hồ sơ đã đánh dấu Đạt; xem ghi chú bổ sung bên dưới.', size: 22 })],
                }),
              ]),
          new Paragraph({
            spacing: { before: 160, after: 100 },
            children: [
              new TextRun({ text: '2. Ý kiến thẩm định của Cán bộ Quản lý NCKH:', bold: true, size: 22 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 260 },
            children: [
              new TextRun({
                text:
                  officerNote?.trim() ||
                  project.humanApprovalNote ||
                  'Đề nghị Chủ nhiệm đề tài hoàn thiện các nội dung còn thiếu và cập nhật lại thuyết minh trên hệ thống TVU ResearchHub.',
                size: 22,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: 'ĐẠI DIỆN PHÒNG KH,CN&ĐMST', bold: true, size: 22 })],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TMP04_${project.code}.docx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
