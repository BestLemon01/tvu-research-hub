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

export interface OverviewCardExport {
  title: string;
  desc: string;
}

function makeTableCell(
  text: string,
  options?: { isHeader?: boolean; subText?: string; boldText?: boolean; fill?: string },
): TableCell {
  const isHeader = Boolean(options?.isHeader);
  const hasSubText = Boolean(options?.subText && options.subText.trim().length > 0);
  const children: Paragraph[] = [
    new Paragraph({
      spacing: { before: 60, after: hasSubText ? 20 : 60 },
      children: [
        new TextRun({
          text,
          bold: isHeader || hasSubText || Boolean(options?.boldText),
          size: 20,
          color: isHeader ? 'FFFFFF' : '0F172A',
          font: 'Times New Roman',
        }),
      ],
    }),
  ];

  if (hasSubText && options?.subText) {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: options.subText,
            size: 19,
            color: '334155',
            font: 'Times New Roman',
          }),
        ],
      }),
    );
  }

  return new TableCell({
    shading: isHeader
      ? { type: ShadingType.CLEAR, color: 'auto', fill: '1E3A8A' }
      : options?.fill
        ? { type: ShadingType.CLEAR, color: 'auto', fill: options.fill }
        : undefined,
    margins: {
      top: 80,
      bottom: 80,
      left: 110,
      right: 110,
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
  overviewCards: OverviewCardExport[];
}): Promise<void> {
  const { sections, roleMatrix, overviewCards } = params;

  const docChildren: Array<Paragraph | Table> = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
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
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: 'PHÒNG KHOA HỌC, CÔNG NGHỆ VÀ ĐỔI MỚI SÁNG TẠO & TẠP CHÍ KHOA HỌC',
          bold: true,
          size: 21,
          color: '334155',
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: 'HƯỚNG DẪN THAO TÁC QUẢN LÝ ĐỀ TÀI, XUẤT BẢN TẠP CHÍ, LIÊN THÔNG DỮ LIỆU HAI CHIỀU VÀ QUY ĐỔI GIỜ NCKH',
          bold: true,
          size: 28,
          color: '0F172A',
          font: 'Times New Roman',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 280 },
      children: [
        new TextRun({
          text: 'Quy trình quản lý đề tài KH&CN (theo QĐ 402), xuất bản tạp chí 12 bước, liên thông dữ liệu hai chiều, quy đổi giờ NCKH (theo QĐ 287) và xuất dữ liệu HEMIS tại Trường Đại học Trưng Vương',
          italics: true,
          size: 21,
          color: '475569',
          font: 'Times New Roman',
        }),
      ],
    }),
  ];

  if (overviewCards.length >= 4) {
    docChildren.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 120, after: 120 },
        children: [
          new TextRun({
            text: 'TỔNG QUAN 4 PHÂN HỆ & ĐIỀU HÀNH TRỌNG TÂM',
            bold: true,
            size: 24,
            color: '1E3A8A',
            font: 'Times New Roman',
          }),
        ],
      }),
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              makeTableCell(overviewCards[0].title, { subText: overviewCards[0].desc }),
              makeTableCell(overviewCards[1].title, { subText: overviewCards[1].desc }),
            ],
          }),
          new TableRow({
            children: [
              makeTableCell(overviewCards[2].title, { subText: overviewCards[2].desc }),
              makeTableCell(overviewCards[3].title, { subText: overviewCards[3].desc }),
            ],
          }),
        ],
      }),
    );
  }

  docChildren.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 260, after: 120 },
      children: [
        new TextRun({
          text: 'MA TRẬN PHÂN QUYỀN 7 VAI TRÒ NGHIỆP VỤ & HỆ THỐNG',
          bold: true,
          size: 24,
          color: '1E3A8A',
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
            makeTableCell('Vai trò', { isHeader: true }),
            makeTableCell('Đề tài KH&CN', { isHeader: true }),
            makeTableCell('Xuất bản Tạp chí', { isHeader: true }),
            makeTableCell('Giờ NCKH & HEMIS', { isHeader: true }),
            makeTableCell('Điều hành & Quản trị', { isHeader: true }),
          ],
        }),
        ...roleMatrix.map(
          (row) =>
            new TableRow({
              children: [
                makeTableCell(row.roleLabel, { subText: row.scope, boldText: true }),
                makeTableCell(row.qd402),
                makeTableCell(row.journal),
                makeTableCell(row.qd287),
                makeTableCell(row.exec),
              ],
            }),
        ),
      ],
    }),
  );

  sections.forEach((sec) => {
    docChildren.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 240, after: 80 },
        children: [
          new TextRun({
            text: `${sec.number}. ${sec.title.toUpperCase()}`,
            bold: true,
            size: 23,
            color: '1E3A8A',
            font: 'Times New Roman',
          }),
        ],
      }),
      new Paragraph({
        spacing: { after: 100 },
        children: [
          new TextRun({
            text: sec.summary,
            italics: true,
            size: 21,
            color: '334155',
            font: 'Times New Roman',
          }),
        ],
      }),
    );

    sec.steps.forEach((st, idx) => {
      const hasExplicitPrefix =
        st.stepTitle.startsWith('Bước ') || st.stepTitle.startsWith('Chiều ');
      const prefix = hasExplicitPrefix ? `${st.stepTitle}: ` : `${idx + 1}. ${st.stepTitle}: `;
      docChildren.push(
        new Paragraph({
          spacing: { before: 60, after: 80 },
          children: [
            new TextRun({
              text: prefix,
              bold: true,
              size: 21,
              color: '0F172A',
              font: 'Times New Roman',
            }),
            new TextRun({
              text: st.detail,
              size: 21,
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
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({
                    shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
                    margins: { top: 80, bottom: 80, left: 120, right: 120 },
                    borders: {
                      top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                      left: { style: BorderStyle.SINGLE, size: 12, color: '1E3A8A' },
                      right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
                    },
                    children: [
                      new Paragraph({
                        spacing: { before: 40, after: 40 },
                        children: [
                          new TextRun({
                            text: 'Lưu ý nghiệp vụ: ',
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
                    ],
                  }),
                ],
              }),
            ],
          }),
        );
      });
    }
  });

  const doc = new Document({
    creator: 'Trường Đại học Trưng Vương',
    title: 'Hướng dẫn thao tác quản lý đề tài, xuất bản tạp chí, liên thông dữ liệu hai chiều và quy đổi giờ NCKH',
    description:
      'Quy trình quản lý đề tài KH&CN (theo QĐ 402), xuất bản tạp chí 12 bước, liên thông dữ liệu hai chiều, quy đổi giờ NCKH (theo QĐ 287) và xuất dữ liệu HEMIS tại Trường Đại học Trưng Vương.',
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
