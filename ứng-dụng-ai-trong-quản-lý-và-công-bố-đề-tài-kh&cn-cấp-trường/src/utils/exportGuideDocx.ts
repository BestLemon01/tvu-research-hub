import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

export interface GuideSectionExport {
  id: string;
  number: string;
  title: string;
  summary: string;
  steps: Array<{
    stepTitle: string;
    detail: string;
  }>;
  notes?: string[];
}

export interface RoleMatrixRowExport {
  roleLabel: string;
  scope: string;
  qd402: string;
  journal: string;
  qd287: string;
  exec: string;
}

function makeTableCell(
  text: string,
  options?: { isHeader?: boolean; subText?: string },
): TableCell {
  const isHeader = Boolean(options?.isHeader);
  const children: Paragraph[] = [
    new Paragraph({
      spacing: { before: 60, after: options?.subText ? 20 : 60 },
      children: [
        new TextRun({
          text,
          bold: isHeader || Boolean(options?.subText),
          size: 20,
          color: isHeader ? 'FFFFFF' : '0F172A',
          font: 'Times New Roman',
        }),
      ],
    }),
  ];

  if (options?.subText) {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: options.subText,
            size: 18,
            color: '475569',
            font: 'Times New Roman',
          }),
        ],
      }),
    );
  }

  return new TableCell({
    shading: isHeader
      ? { type: ShadingType.CLEAR, color: 'auto', fill: '1E3A8A' }
      : undefined,
    margins: {
      top: 80,
      bottom: 80,
      left: 100,
      right: 100,
    },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    },
    children,
  });
}

export async function exportUserGuideToDocx(params: {
  sections: GuideSectionExport[];
  roleMatrix: RoleMatrixRowExport[];
}): Promise<void> {
  const { sections, roleMatrix } = params;

  const today = new Date();
  const formattedDate = `${String(today.getDate()).padStart(2, '0')}/${String(
    today.getMonth() + 1,
  ).padStart(2, '0')}/${today.getFullYear()}`;

  const docChildren: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'TRƯỜNG ĐẠI HỌC TRƯNG VƯƠNG',
          bold: true,
          size: 24,
          color: '1E3A8A',
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'TÀI LIỆU HƯỚNG DẪN VẬN HÀNH HỆ THỐNG',
          bold: true,
          size: 32,
          color: '0F172A',
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: 'TVU ResearchHub - Quản lý & Công bố Đề tài KH&CN Cấp trường',
          bold: true,
          size: 26,
          color: '1E3A8A',
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 320 },
      children: [
        new TextRun({
          text: `Phiên bản vận hành chính thức · Ngày xuất tài liệu: ${formattedDate}`,
          italics: true,
          size: 21,
          color: '475569',
          font: 'Times New Roman',
        }),
      ],
    }),

    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 160, after: 120 },
      children: [
        new TextRun({
          text: 'PHẦN I. MA TRẬN PHÂN QUYỀN 6 VAI TRÒ NGHIỆP VỤ',
          bold: true,
          size: 26,
          color: '1E3A8A',
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: 'Hệ thống áp dụng xác thực JWT HS256 và phân quyền kiểm soát truy cập trên máy chủ cho 6 nhóm vai trò nghiệp vụ (Quản trị hệ thống quản lý tài khoản riêng):',
          size: 22,
          font: 'Times New Roman',
        }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            makeTableCell('Vai trò nghiệp vụ', { isHeader: true }),
            makeTableCell('Đề tài KH&CN', { isHeader: true }),
            makeTableCell('Xuất bản Tạp chí', { isHeader: true }),
            makeTableCell('Quy đổi giờ & HEMIS', { isHeader: true }),
            makeTableCell('Điều hành & Cảnh báo', { isHeader: true }),
          ],
        }),
        ...roleMatrix.map(
          (row) =>
            new TableRow({
              children: [
                makeTableCell(row.roleLabel, { subText: row.scope }),
                makeTableCell(row.qd402),
                makeTableCell(row.journal),
                makeTableCell(row.qd287),
                makeTableCell(row.exec),
              ],
            }),
        ),
      ],
    }),

    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 320, after: 120 },
      children: [
        new TextRun({
          text: 'PHẦN II. HƯỚNG DẪN CHI TIẾT CÁC PHÂN HỆ NGHIỆP VỤ',
          bold: true,
          size: 26,
          color: '1E3A8A',
          font: 'Times New Roman',
        }),
      ],
    }),
  ];

  sections.forEach((sec) => {
    docChildren.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 80 },
        children: [
          new TextRun({
            text: `${sec.number}. ${sec.title}`,
            bold: true,
            size: 24,
            color: '0F172A',
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: sec.summary,
            italics: true,
            size: 22,
            color: '334155',
            font: 'Times New Roman',
          }),
        ],
      }),
    );

    sec.steps.forEach((st, idx) => {
      docChildren.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: `${sec.number}.${idx + 1}. ${st.stepTitle}`,
              bold: true,
              size: 22,
              color: '1E3A8A',
              font: 'Times New Roman',
            }),
          ],
        }),
        new Paragraph({
          spacing: { after: 100 },
          indent: { left: 240 },
          children: [
            new TextRun({
              text: st.detail,
              size: 22,
              color: '1E293B',
              font: 'Times New Roman',
            }),
          ],
        }),
      );
    });

    if (sec.notes && sec.notes.length > 0) {
      sec.notes.forEach((note) => {
        docChildren.push(
          new Paragraph({
            spacing: { before: 60, after: 120 },
            indent: { left: 240 },
            children: [
              new TextRun({
                text: 'Lưu ý: ',
                bold: true,
                size: 21,
                color: '1E3A8A',
                font: 'Times New Roman',
              }),
              new TextRun({
                text: note,
                size: 21,
                color: '334155',
                font: 'Times New Roman',
              }),
            ],
          }),
        );
      });
    }
  });

  const doc = new Document({
    creator: 'Trường Đại học Trưng Vương',
    title: 'Hướng dẫn vận hành - TVU ResearchHub',
    description:
      'Tài liệu hướng dẫn vận hành hệ thống Quản lý & Công bố Đề tài KH&CN tại Trường Đại học Trưng Vương.',
    sections: [
      {
        properties: {},
        children: docChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Huong-dan-van-hanh-TVU-ResearchHub.docx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
