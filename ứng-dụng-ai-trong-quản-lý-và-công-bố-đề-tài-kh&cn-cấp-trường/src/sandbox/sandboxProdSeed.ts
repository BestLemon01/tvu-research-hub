import type {
  AiProposalRecord,
  AiRunRecord,
  HumanDecisionLog,
  JournalManuscript,
  ResearchOutputRecord,
  ResearchProject,
  ReviewerProfile,
} from '../types/academic';

export interface SandboxProdSeed {
  reviewers: ReviewerProfile[];
  projects: ResearchProject[];
  manuscripts: JournalManuscript[];
  outputs: ResearchOutputRecord[];
  auditLogs: HumanDecisionLog[];
  aiRuns: AiRunRecord[];
  aiProposals: AiProposalRecord[];
}

const RAW_SEED: SandboxProdSeed = {
  "reviewers": [
    {
      "id": "7",
      "name": "PGS.TS. Lê Văn Hưng",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Đại học Kinh tế Quốc dân",
      "isInternalTVU": false,
      "unit": "Viện Kế toán - Kiểm toán",
      "narrowSpecialties": [
        "Kiểm soát nội bộ COSO",
        "Kiểm toán doanh nghiệp SME",
        "Quản trị rủi ro tài chính"
      ],
      "keywords": [
        "COSO",
        "Kiểm soát nội bộ",
        "SME",
        "Kiểm toán"
      ],
      "activeReviews": 2
    },
    {
      "id": "8",
      "name": "TS. Nguyễn Thu Thủy",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Học viện Tài chính",
      "isInternalTVU": false,
      "unit": "Khoa Kế toán",
      "narrowSpecialties": [
        "Kế toán quản trị doanh nghiệp sản xuất",
        "Kiểm soát chi phí & tồn kho"
      ],
      "keywords": [
        "Kế toán quản trị",
        "Thông tư 133",
        "Chi phí"
      ],
      "activeReviews": 2
    },
    {
      "id": "9",
      "name": "TS. Trần Thị Lan Anh",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Trường Đại học Trưng Vương",
      "isInternalTVU": true,
      "unit": "Khoa Kinh tế - QTKD",
      "narrowSpecialties": [
        "Quản trị chuỗi cung ứng",
        "Chuyển đổi số doanh nghiệp vừa và nhỏ"
      ],
      "keywords": [
        "Chuỗi cung ứng",
        "Chuyển đổi số",
        "SME"
      ],
      "activeReviews": 1
    },
    {
      "id": "10",
      "name": "PGS.TS. Nguyễn Hữu Quang",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Trường Đại học Luật Hà Nội",
      "isInternalTVU": false,
      "unit": "Khoa Pháp luật Kinh tế",
      "narrowSpecialties": [
        "Luật Kinh tế & Thương mại",
        "Pháp lý chuyển đổi số & AI"
      ],
      "keywords": [
        "Luật Kinh tế",
        "Án lệ",
        "AI pháp lý"
      ],
      "activeReviews": 2
    },
    {
      "id": "11",
      "name": "TS. Phạm Minh Đức",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Đại học Bách khoa Hà Nội",
      "isInternalTVU": false,
      "unit": "Trường CNTT & Truyền thông",
      "narrowSpecialties": [
        "Hệ thống nhúng & IoT nông nghiệp",
        "Thị giác máy tính ứng dụng"
      ],
      "keywords": [
        "ESP32",
        "IoT",
        "Thị giác máy tính"
      ],
      "activeReviews": 1
    },
    {
      "id": "12",
      "name": "TS. Nguyễn Thị Lan Phương",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Trường Đại học Ngoại ngữ - ĐHQGHN",
      "isInternalTVU": false,
      "unit": "Khoa Sau đại học",
      "narrowSpecialties": [
        "Tiếng Anh chuyên ngành (ESP)",
        "Thiết kế học liệu số SCORM"
      ],
      "keywords": [
        "ESP",
        "Học liệu số",
        "SCORM"
      ],
      "activeReviews": 1
    },
    {
      "id": "13",
      "name": "PGS.TS. Lê Hùng Sang",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Trường Đại học Trưng Vương",
      "isInternalTVU": true,
      "unit": "Ban Giám hiệu",
      "narrowSpecialties": [
        "Quản trị chiến lược đại học",
        "Chủ tịch HĐ tuyển chọn đề tài NCKH (QĐ 597)"
      ],
      "keywords": [
        "QĐ 597",
        "Quản trị đại học",
        "Nhóm NCM"
      ],
      "activeReviews": 1
    },
    {
      "id": "14",
      "name": "PGS.TS. Hoàng Minh Thảo",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Trường Đại học Trưng Vương",
      "isInternalTVU": true,
      "unit": "Hội đồng Khoa học & Đào tạo",
      "narrowSpecialties": [
        "Phản biện 1 HĐ tuyển chọn QĐ 597",
        "Quản lý khoa học & công nghệ"
      ],
      "keywords": [
        "QĐ 402",
        "QĐ 597",
        "Thẩm định đề tài"
      ],
      "activeReviews": 2
    },
    {
      "id": "15",
      "name": "PGS.TS. An Như Hải",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Trường Đại học Trưng Vương",
      "isInternalTVU": true,
      "unit": "Viện Đào tạo sau Đại học",
      "narrowSpecialties": [
        "Phản biện 2 HĐ tuyển chọn QĐ 597",
        "Đào tạo sau đại học & phương pháp nghiên cứu"
      ],
      "keywords": [
        "Sau đại học",
        "QĐ 597",
        "Phương pháp nghiên cứu"
      ],
      "activeReviews": 1
    },
    {
      "id": "16",
      "name": "TS. Nguyễn Tuấn Anh",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Trường Đại học Công nghệ Giao thông vận tải",
      "isInternalTVU": false,
      "unit": "Khoa Công nghệ",
      "narrowSpecialties": [
        "Ủy viên ngoài trường HĐ QĐ 597",
        "Ứng dụng công nghệ số & trí tuệ nhân tạo"
      ],
      "keywords": [
        "AI ứng dụng",
        "Chuyển đổi số",
        "QĐ 597"
      ],
      "activeReviews": 2
    },
    {
      "id": "17",
      "name": "TS. Hà Văn Tuấn",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Học viện Chính trị Quốc gia Hồ Chí Minh",
      "isInternalTVU": false,
      "unit": "Viện Kinh tế Chính trị",
      "narrowSpecialties": [
        "Ủy viên ngoài trường HĐ QĐ 597",
        "Kinh tế hội nhập & nông nghiệp công nghệ cao"
      ],
      "keywords": [
        "Hội nhập kinh tế",
        "Nông nghiệp CNC",
        "Dệt may"
      ],
      "activeReviews": 1
    },
    {
      "id": "18",
      "name": "TS. Nguyễn Thiện Nhân",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Trường Đại học Trưng Vương",
      "isInternalTVU": true,
      "unit": "Phòng KH,CN&ĐMST",
      "narrowSpecialties": [
        "Thư ký HĐ tuyển chọn QĐ 597",
        "Quản lý đề tài KH&CN & Cuộc thi AI QĐ 754"
      ],
      "keywords": [
        "QĐ 597",
        "QĐ 754",
        "KHCN-ĐMST"
      ],
      "activeReviews": 1
    },
    {
      "id": "19",
      "name": "PGS.TS. Hoàng Xuân Bình",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Học viện Ngân hàng",
      "isInternalTVU": false,
      "unit": "Khoa Tài chính",
      "narrowSpecialties": [
        "Tài chính định lượng & rủi ro tín dụng",
        "Ngân hàng số"
      ],
      "keywords": [
        "Rủi ro tín dụng",
        "XGBoost",
        "Fintech"
      ],
      "activeReviews": 1
    },
    {
      "id": "20",
      "name": "TS. Phạm Quốc Việt",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Trường Đại học Y Hà Nội",
      "isInternalTVU": false,
      "unit": "Khoa Điều dưỡng - Hộ sinh",
      "narrowSpecialties": [
        "Đào tạo lâm sàng điều dưỡng",
        "Chăm sóc sức khỏe cộng đồng"
      ],
      "keywords": [
        "Điều dưỡng",
        "Y tế số",
        "Lâm sàng"
      ],
      "activeReviews": 1
    },
    {
      "id": "21",
      "name": "PGS.TS. Đặng Minh Châu",
      "academicTitle": "Phó Giáo sư, Tiến sĩ",
      "affiliation": "Đại học Quốc gia Hà Nội",
      "isInternalTVU": false,
      "unit": "Trường Đại học Giáo dục",
      "narrowSpecialties": [
        "Đảm bảo chất lượng giáo dục đại học",
        "Liêm chính học thuật & AI"
      ],
      "keywords": [
        "Liêm chính học thuật",
        "Kiểm định chất lượng",
        "AI giáo dục"
      ],
      "activeReviews": 2
    },
    {
      "id": "22",
      "name": "TS. Vũ Thị Hồng Nhung",
      "academicTitle": "Tiến sĩ",
      "affiliation": "Trường Đại học Thương mại",
      "isInternalTVU": false,
      "unit": "Khoa Thương mại điện tử",
      "narrowSpecialties": [
        "Thương mại điện tử & Logistics số",
        "Kinh tế tuần hoàn"
      ],
      "keywords": [
        "Thương mại điện tử",
        "Logistics",
        "Kinh tế xanh"
      ],
      "activeReviews": 0
    }
  ],
  "projects": [
    {
      "id": "36",
      "code": "TVU-2025-10",
      "title": "Phát triển bộ công cụ tự đánh giá chất lượng chương trình đào tạo theo thông tư mới của Bộ GD&ĐT",
      "principalInvestigator": "PGS.TS. Lê Hùng Sang",
      "unit": "Ban Giám hiệu",
      "field": "Đảm bảo chất lượng giáo dục",
      "stage": "Lưu trữ",
      "startDate": "2025-04-05",
      "deadlineDate": "2026-09-02",
      "daysUntilDeadline": -95,
      "budgetMillions": 50.0,
      "expectedOutputs": [
        "01 Bộ tiêu chí tự đánh giá số hóa",
        "01 Sách chuyên khảo nội bộ"
      ],
      "abstract": "Số hóa minh chứng kiểm định 11 tiêu chuẩn và 50 tiêu chí chất lượng chương trình đào tạo đại học.",
      "keywords": [
        "Kiểm định chất lượng",
        "CTĐT",
        "Minh chứng số"
      ],
      "rawDossierText": "Đã bàn giao toàn bộ hồ sơ lưu trữ cho Phòng Đảm bảo chất lượng và Thư viện Trường ĐH Trưng Vương.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "bgh",
      "publishedDoi": "10.64223/tvu-j.2025.02.011",
      "publishedCitation": "Lê Hùng Sang (2025), Tạp chí KH ĐH Trưng Vương, Tập 11, Số 02.",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2025-10"
    },
    {
      "id": "35",
      "code": "TVU-2025-09",
      "title": "Hoàn thiện pháp luật về hợp đồng điện tử và chứng cứ điện tử theo Luật Giao dịch điện tử năm 2023",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Luật Dân sự & Kinh tế số",
      "stage": "Lưu trữ",
      "startDate": "2025-05-25",
      "deadlineDate": "2026-10-12",
      "daysUntilDeadline": -55,
      "budgetMillions": 44.0,
      "expectedOutputs": [
        "01 Báo cáo tổng kết lưu trữ",
        "01 Bài báo DOI 10.64223/tvu-j.2026.01.004"
      ],
      "abstract": "Nghiên cứu giá trị pháp lý của chữ ký số và nhật ký giao dịch điện tử trong giải quyết tranh chấp dân sự.",
      "keywords": [
        "Hợp đồng điện tử",
        "Chữ ký số",
        "Luật 2023"
      ],
      "rawDossierText": "Đề tài TVU-2025-09 của ThS. Nguyễn Thanh Nghị đã nghiệm thu Xuất sắc, hoàn thành xuất bản MS-2026-004 và lưu trữ.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi",
      "linkedManuscriptId": "20",
      "publishedDoi": "10.64223/tvu-j.2026.01.004",
      "publishedCitation": "Nguyễn Thanh Nghị, Nguyễn Hữu Quang (2026), Tạp chí KH ĐH Trưng Vương, Tập 12, Số 01.",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2025-09"
    },
    {
      "id": "34",
      "code": "TVU-2025-08",
      "title": "Chuyển đổi số quy trình quản lý đề tài KH&CN và quy đổi giờ chuẩn NCKH theo QĐ 402 & QĐ 287",
      "principalInvestigator": "PGS.TS. Ngô Quang Sơn",
      "unit": "Phòng KH,CN&ĐMST",
      "field": "Quản lý Khoa học & Công nghệ",
      "stage": "Lưu trữ",
      "startDate": "2025-04-25",
      "deadlineDate": "2026-09-17",
      "daysUntilDeadline": -80,
      "budgetMillions": 58.0,
      "expectedOutputs": [
        "01 Kiến trúc hệ thống TVU ResearchHub",
        "01 Bài báo DOI 10.64223/tvu-j.2025.03.008"
      ],
      "abstract": "Chuẩn hóa liên thông dữ liệu 2 chiều giữa quản lý đề tài QĐ 402, Tạp chí 12 bước và xuất báo cáo HEMIS.",
      "keywords": [
        "QĐ 402",
        "QĐ 287",
        "HEMIS",
        "Liên thông 2 chiều"
      ],
      "rawDossierText": "Đề tài đã hoàn tất lưu trữ toàn văn, bài báo công bố số Tập 11, Số 03 và đồng bộ sang sổ giờ chuẩn QĐ 287.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.khcn",
      "linkedManuscriptId": "19",
      "publishedDoi": "10.64223/tvu-j.2025.03.008",
      "publishedCitation": "Ngô Quang Sơn, Nguyễn Thiện Nhân (2025), Tạp chí KH ĐH Trưng Vương, Tập 11, Số 03.",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2025-08"
    },
    {
      "id": "33",
      "code": "TVU-2026-06",
      "title": "Mô hình dự báo rủi ro tín dụng doanh nghiệp nhỏ và vừa bằng học máy",
      "principalInvestigator": "TS. Vũ Quốc Bảo",
      "unit": "Khoa Tài chính - Ngân hàng",
      "field": "Tài chính định lượng & Học máy",
      "stage": "Lưu trữ",
      "startDate": "2025-06-14",
      "deadlineDate": "2026-11-01",
      "daysUntilDeadline": -35,
      "budgetMillions": 52.0,
      "expectedOutputs": [
        "01 Mô hình XGBoost",
        "01 Bài báo DOI 10.64223/tvu-j.2026.04.012"
      ],
      "abstract": "Ứng dụng XGBoost và SHAP trên 420 doanh nghiệp vừa và nhỏ đạt AUC 0,89.",
      "keywords": [
        "Rủi ro tín dụng",
        "SME",
        "XGBoost"
      ],
      "rawDossierText": "Hồ sơ lưu trữ TVU-2026-06 đã nhận đồng bộ DOI 10.64223/tvu-j.2026.04.012 từ MS-2026-009.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "bao.vq",
      "linkedManuscriptId": "18",
      "publishedDoi": "10.64223/tvu-j.2026.04.012",
      "publishedCitation": "Vũ Quốc Bảo (2026), Tạp chí KH ĐH Trưng Vương, Tập 12, Số 04.",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2026-06"
    },
    {
      "id": "32",
      "code": "TVU-2026-23",
      "title": "Xây dựng kho học liệu mở môn Nguyên lý Kế toán gắn với chuẩn mực kế toán Việt Nam và IFRS",
      "principalInvestigator": "TS. Vũ Quốc Bảo",
      "unit": "Khoa Tài chính - Ngân hàng",
      "field": "Kế toán & IFRS",
      "stage": "Hoàn thiện",
      "startDate": "2025-10-27",
      "deadlineDate": "2027-01-03",
      "daysUntilDeadline": 28,
      "budgetMillions": 44.0,
      "expectedOutputs": [
        "01 Giáo trình điện tử song ngữ VAS-IFRS",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Đối chiếu 12 chuẩn mực kế toán cốt lõi giữa VAS và IFRS kèm bài tập thực hành lập báo cáo tài chính.",
      "keywords": [
        "IFRS",
        "VAS",
        "Học liệu mở"
      ],
      "rawDossierText": "Đã nghiệm thu cấp Trường, đang hoàn thiện đóng quyển báo cáo tổng kết và nộp lưu chiểu Thư viện.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "bao.vq",
      "acceptanceGrade": "Khá",
      "councilDecisionCode": "QĐ-NT-402/2026-23"
    },
    {
      "id": "31",
      "code": "TVU-2026-10",
      "title": "Nghiên cứu cơ chế giải quyết tranh chấp thương mại điện tử xuyên biên giới (ODR) cho doanh nghiệp Việt Nam",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Luật Thương mại điện tử",
      "stage": "Hoàn thiện",
      "startDate": "2025-10-22",
      "deadlineDate": "2026-12-31",
      "daysUntilDeadline": 25,
      "budgetMillions": 46.0,
      "expectedOutputs": [
        "01 Sổ tay hướng dẫn ODR",
        "01 Bài báo MS-2026-030"
      ],
      "abstract": "Đề xuất mô hình trọng tài trực tuyến chi phí thấp cho doanh nghiệp vừa và nhỏ tham gia xuất khẩu qua sàn thương mại điện tử.",
      "keywords": [
        "ODR",
        "Thương mại điện tử",
        "Trọng tài trực tuyến"
      ],
      "rawDossierText": "Đề tài TVU-2026-10 đã liên thông MS-2026-030 (Bước 11 Dàn trang), chờ xuất bản & cấp DOI.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi",
      "linkedManuscriptId": "17",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2026-10"
    },
    {
      "id": "30",
      "code": "TVU-2026-05",
      "title": "Phát triển học liệu số tương tác cho học phần Tiếng Anh chuyên ngành Điều dưỡng",
      "principalInvestigator": "ThS. Đỗ Thu Hà",
      "unit": "Khoa Điều dưỡng",
      "field": "Phương pháp giảng dạy & Y tế",
      "stage": "Hoàn thiện",
      "startDate": "2025-10-12",
      "deadlineDate": "2026-12-24",
      "daysUntilDeadline": 18,
      "budgetMillions": 42.0,
      "expectedOutputs": [
        "01 Bộ học liệu số SCORM",
        "01 Bài báo MS-2026-014"
      ],
      "abstract": "Thiết kế 12 bài học SCORM song ngữ Anh - Việt cho Điều dưỡng.",
      "keywords": [
        "Tiếng Anh chuyên ngành",
        "Điều dưỡng",
        "SCORM"
      ],
      "rawDossierText": "Đề tài TVU-2026-05 đã liên thông bản thảo MS-2026-014, đang chờ cấp DOI Bước 12 để hoàn thiện lưu trữ.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c2",
          "label": "2. Báo cáo tổng kết đề tài",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c4",
          "label": "4. Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản nghiệm thu",
          "status": "Đạt",
          "note": "Đạt loại Xuất sắc."
        },
        {
          "id": "c6",
          "label": "6. Minh chứng công bố bài báo",
          "status": "Cần làm rõ",
          "note": "Chờ mã DOI từ MS-2026-014."
        },
        {
          "id": "c7",
          "label": "7. Bàn giao sản phẩm lưu trữ",
          "status": "Đạt",
          "note": "Đã nộp gói SCORM."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "ha.dt",
      "linkedManuscriptId": "16",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2026-05"
    },
    {
      "id": "29",
      "code": "TVU-2026-22",
      "title": "Nghiên cứu tối ưu hóa quy trình đánh giá thực hành lâm sàng OSCE cho sinh viên Điều dưỡng năm cuối",
      "principalInvestigator": "ThS. Đỗ Thu Hà",
      "unit": "Khoa Điều dưỡng",
      "field": "Khoa học Sức khỏe & Đánh giá giáo dục",
      "stage": "Nghiệm thu",
      "startDate": "2026-01-10",
      "deadlineDate": "2026-12-28",
      "daysUntilDeadline": 22,
      "budgetMillions": 40.0,
      "expectedOutputs": [
        "01 Bộ bảng kiểm 12 trạm OSCE",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Chuẩn hóa độ tin cậy giữa các giám khảo trong kỳ thi tốt nghiệp thực hành lâm sàng bằng bảng kiểm số.",
      "keywords": [
        "OSCE",
        "Điều dưỡng",
        "Bảng kiểm số"
      ],
      "rawDossierText": "Hội đồng nghiệm thu đánh giá loại Tốt (89/100 điểm), đã đủ điều kiện liên thông Tạp chí.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "ha.dt",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2026-22"
    },
    {
      "id": "28",
      "code": "TVU-2026-21",
      "title": "Phân tích rủi ro pháp lý trong hoạt động cho vay ngang hàng (P2P Lending) và kiến nghị cơ chế thử nghiệm Sandbox",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Luật Tài chính - Ngân hàng",
      "stage": "Nghiệm thu",
      "startDate": "2025-12-21",
      "deadlineDate": "2026-12-26",
      "daysUntilDeadline": 20,
      "budgetMillions": 45.0,
      "expectedOutputs": [
        "01 Báo cáo kiến nghị chính sách Sandbox",
        "01 Bài báo khoa học"
      ],
      "abstract": "Đề xuất bộ tiêu chí bảo vệ người tiêu dùng tài chính số và giới hạn rủi ro tín dụng trong mô hình P2P Lending.",
      "keywords": [
        "P2P Lending",
        "Fintech Sandbox",
        "Luật Tài chính"
      ],
      "rawDossierText": "Đề tài TVU-2026-21 của ThS. Nguyễn Thanh Nghị đã nghiệm thu đạt loại Khá (86,5/100), sẵn sàng chuyển metadata sang Tạp chí.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi",
      "acceptanceGrade": "Khá",
      "councilDecisionCode": "QĐ-NT-402/2026-21"
    },
    {
      "id": "27",
      "code": "ĐHTV-402-07/2025",
      "title": "Chuẩn hóa quy trình tuyển chọn, thẩm định và nghiệm thu đề tài KH&CN cấp trường theo QĐ 402 & QĐ 597",
      "principalInvestigator": "PGS.TS. Hoàng Minh Thảo",
      "unit": "Phòng KH,CN&ĐMST",
      "field": "Quản lý Khoa học & Công nghệ",
      "stage": "Nghiệm thu",
      "startDate": "2025-12-31",
      "deadlineDate": "2026-12-21",
      "daysUntilDeadline": 15,
      "budgetMillions": 48.0,
      "expectedOutputs": [
        "01 Bộ biểu mẫu số hóa quy trình QĐ 402",
        "01 Sổ tay hướng dẫn Hội đồng QĐ 597"
      ],
      "abstract": "Số hóa toàn bộ 07 giai đoạn quản lý đề tài theo QĐ 402/QĐ-ĐHTV và quy trình Hội đồng tuyển chọn theo QĐ 597/QĐ-ĐHTV.",
      "keywords": [
        "QĐ 402/QĐ-ĐHTV",
        "QĐ 597/QĐ-ĐHTV",
        "Nghiệm thu"
      ],
      "rawDossierText": "Đề tài ĐHTV-402-07/2025 đã hoàn thành thử nghiệm số hóa 7 giai đoạn và tích hợp quy đổi giờ chuẩn QĐ 287 (120h/năm).",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.khcn",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2025-07"
    },
    {
      "id": "26",
      "code": "TVU-2026-04",
      "title": "Đánh giá năng lực tự chủ tài chính của các trường đại học ngoài công lập giai đoạn 2021–2025",
      "principalInvestigator": "PGS.TS. Phạm Văn Hùng",
      "unit": "Viện Nghiên cứu Quản trị",
      "field": "Tài chính giáo dục & Quản trị đại học",
      "stage": "Nghiệm thu",
      "startDate": "2025-11-11",
      "deadlineDate": "2026-12-14",
      "daysUntilDeadline": 8,
      "budgetMillions": 65.0,
      "expectedOutputs": [
        "01 Báo cáo nghiệm thu Xuất sắc",
        "01 Bài báo Tạp chí Khoa học"
      ],
      "abstract": "Phân tích dữ liệu tài chính công khai của 18 trường đại học ngoài công lập bằng mô hình Panel Data.",
      "keywords": [
        "Tự chủ tài chính",
        "Panel Data",
        "Quản trị đại học"
      ],
      "rawDossierText": "Hồ sơ nghiệm thu TVU-2026-04 đạt loại Xuất sắc 91,5/100 điểm, sẵn sàng Liên thông Chiều 1 sang Tạp chí.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.khcn",
      "acceptanceGrade": "Xuất sắc",
      "councilDecisionCode": "QĐ-NT-402/2026-04"
    },
    {
      "id": "25",
      "code": "TVU-2026-20",
      "title": "Đánh giá mức độ sẵn sàng chuyển đổi số trong quản trị nhân sự của doanh nghiệp vừa và nhỏ tỉnh Vĩnh Phúc",
      "principalInvestigator": "TS. Trần Thị Lan Anh",
      "unit": "Khoa Kinh tế - QTKD",
      "field": "Quản trị Nhân lực số",
      "stage": "Theo dõi tiến độ",
      "startDate": "2026-05-25",
      "deadlineDate": "2027-01-20",
      "daysUntilDeadline": 45,
      "budgetMillions": 42.0,
      "expectedOutputs": [
        "01 Bộ chỉ số đo lường chuyển đổi số nhân sự",
        "01 Bài báo Tạp chí HĐGSNN"
      ],
      "abstract": "Khảo sát 90 doanh nghiệp tại Khu công nghiệp Bình Xuyên và Khai Quang về số hóa quy trình KPI và đào tạo nội bộ.",
      "keywords": [
        "HRM số",
        "Vĩnh Phúc",
        "SME"
      ],
      "rawDossierText": "Đã hoàn thành 65/90 phiếu khảo sát doanh nghiệp; tiến độ đúng kế hoạch.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "lananh.tt"
    },
    {
      "id": "24",
      "code": "TVU-2026-19",
      "title": "Ứng dụng phân tích dữ liệu lớn dự báo tỷ lệ bỏ học sớm và hỗ trợ cố vấn học tập tại Trường ĐH Trưng Vương",
      "principalInvestigator": "TS. Bùi Đức Thịnh",
      "unit": "Khoa Luật",
      "field": "Khoa học Dữ liệu Giáo dục",
      "stage": "Theo dõi tiến độ",
      "startDate": "2026-06-29",
      "deadlineDate": "2026-12-11",
      "daysUntilDeadline": 5,
      "budgetMillions": 54.0,
      "expectedOutputs": [
        "01 Dashboard cảnh báo học vụ sớm",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Xây dựng mô hình dự báo sớm rủi ro học vụ từ dữ liệu điểm danh và kết quả giữa kỳ ẩn danh.",
      "keywords": [
        "Learning Analytics",
        "Cảnh báo sớm",
        "Cố vấn học tập"
      ],
      "rawDossierText": "Đề tài TVU-2026-19 sắp đến hạn báo cáo giữa kỳ (còn 5 ngày), đã nộp đơn xin gia hạn 45 ngày để kiểm định thêm học kỳ II.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "PENDING",
      "extensionCount": 0,
      "ownerUsername": "thinh.bd",
      "extensionRequestedDate": "2027-01-25",
      "extensionReason": "Cần thu thập thêm dữ liệu kết quả thi kết thúc học phần kỳ II để tăng độ chính xác mô hình."
    },
    {
      "id": "23",
      "code": "TVU-2026-09",
      "title": "Hoàn thiện quy định pháp lý về quyền tác giả đối với sản phẩm trí tuệ có sự hỗ trợ của AI tạo sinh trong đại học",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Luật Sở hữu trí tuệ & AI",
      "stage": "Theo dõi tiến độ",
      "startDate": "2026-05-10",
      "deadlineDate": "2026-12-15",
      "daysUntilDeadline": 9,
      "budgetMillions": 46.0,
      "expectedOutputs": [
        "01 Dự thảo Quy chế SHTT & AI tại ĐHTV",
        "01 Bài báo MS-2026-029"
      ],
      "abstract": "Phân tích Luật SHTT 2022 và đề xuất bộ quy tắc minh bạch sử dụng AI trong nghiên cứu và luận văn.",
      "keywords": [
        "SHTT",
        "AI tạo sinh",
        "Luật SHTT"
      ],
      "rawDossierText": "Đề tài TVU-2026-09 của ThS. Nguyễn Thanh Nghị đã hoàn thành 85% khối lượng và gửi bản thảo MS-2026-029.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "REJECTED",
      "extensionCount": 1,
      "ownerUsername": "sandbox.pi",
      "linkedManuscriptId": "14",
      "extensionRequestedDate": "2027-02-14",
      "extensionReason": "Xin gia hạn thêm 2 tháng nhưng chưa kèm báo cáo khối lượng đã hoàn thành 70% theo QĐ 402."
    },
    {
      "id": "22",
      "code": "ĐHTV-02/2025",
      "title": "Chất lượng lao động ngành dệt may trong điều kiện hội nhập kinh tế quốc tế - Nghiên cứu trường hợp tại Công ty may Hồ Gươm",
      "principalInvestigator": "TS. Nguyễn Huy Oanh",
      "unit": "Khoa Kinh tế",
      "field": "Kinh tế & Quản trị nguồn nhân lực",
      "stage": "Theo dõi tiến độ",
      "startDate": "2026-06-09",
      "deadlineDate": "2027-03-01",
      "daysUntilDeadline": 85,
      "budgetMillions": 45.0,
      "expectedOutputs": [
        "01 Báo cáo tổng kết đề tài cấp Trường",
        "01 Bài báo khoa học (MS-2025-021)"
      ],
      "abstract": "Đề tài giao theo QĐ số 648/QĐ-ĐHTV ngày 08/08/2025, thời gian 12 tháng, kinh phí 45 triệu đồng từ nguồn Khoa Kinh tế.",
      "keywords": [
        "Chất lượng lao động",
        "Dệt may",
        "Công ty may Hồ Gươm",
        "QĐ 648"
      ],
      "rawDossierText": "HỒ SƠ ĐỀ TÀI ĐHTV-02/2025 (QĐ 648/QĐ-ĐHTV). Chủ nhiệm: TS. Nguyễn Huy Oanh. Đã khảo sát 180 công nhân tại Công ty may Hồ Gươm.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ 648/QĐ-ĐHTV giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đã ký ngày 08/08/2025 (45 triệu)."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh đề cương chi tiết",
          "status": "Đạt",
          "note": "Hội đồng QĐ 597 thông qua."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận Khoa Kinh tế."
        },
        {
          "id": "c4",
          "label": "4. Dự toán kinh phí chi tiết (45 triệu)",
          "status": "Đạt",
          "note": "Đúng định mức."
        },
        {
          "id": "c5",
          "label": "5. Biên bản HĐ tuyển chọn QĐ 597",
          "status": "Đạt",
          "note": "Đủ 07 thành viên ký."
        },
        {
          "id": "c6",
          "label": "6. Cam kết không trùng lặp/đạo văn",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c7",
          "label": "7. Báo cáo tiến độ định kỳ 6 tháng",
          "status": "Cần làm rõ",
          "note": "Đang bổ sung phụ lục bảng hỏi Công ty may Hồ Gươm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "PENDING",
      "extensionCount": 0,
      "ownerUsername": "bgh",
      "linkedManuscriptId": "8",
      "extensionRequestedDate": "2027-05-05",
      "extensionReason": "Đề nghị gia hạn 02 tháng để mở rộng phỏng vấn sâu cấp quản đốc dây chuyền may xuất khẩu EU."
    },
    {
      "id": "21",
      "code": "TVU-2026-03",
      "title": "Xây dựng hệ thống nhận diện bệnh lá cây chè bằng thị giác máy tính phục vụ đào tạo thực hành",
      "principalInvestigator": "ThS. Lê Hoàng Nam",
      "unit": "Khoa Công nghệ Thông tin",
      "field": "Trí tuệ nhân tạo & Nông nghiệp thông minh",
      "stage": "Theo dõi tiến độ",
      "startDate": "2026-03-11",
      "deadlineDate": "2026-11-30",
      "daysUntilDeadline": -6,
      "budgetMillions": 60.0,
      "expectedOutputs": [
        "01 Bộ dữ liệu 2.400 ảnh lá chè",
        "01 Phần mềm nhận diện web"
      ],
      "abstract": "Thu thập và gán nhãn 2.400 ảnh bệnh lá chè tại Phú Thọ.",
      "keywords": [
        "Thị giác máy tính",
        "Học sâu",
        "Nông nghiệp thông minh"
      ],
      "rawDossierText": "Báo cáo tiến độ TVU-2026-03 quá hạn 06 ngày, đã thu thập 2.100/2.400 mẫu ảnh; chủ nhiệm gửi đề nghị gia hạn 03 tháng.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký thực hiện đề tài",
          "status": "Đạt",
          "note": "Đã lưu hồ sơ gốc."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh đề cương chi tiết",
          "status": "Đạt",
          "note": "Đã phê duyệt."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c4",
          "label": "4. Dự toán kinh phí chi tiết",
          "status": "Đạt",
          "note": "Đã tạm ứng đợt 1."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đề xuất đơn vị",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết không trùng lặp/đạo văn",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c7",
          "label": "7. Báo cáo tiến độ định kỳ 6 tháng",
          "status": "Chưa đạt",
          "note": "Quá hạn nộp báo cáo 06 ngày."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "PENDING",
      "extensionCount": 0,
      "ownerUsername": "nam.lh",
      "linkedManuscriptId": "13",
      "extensionRequestedDate": "2027-03-06",
      "extensionReason": "Thời tiết mưa kéo dài tại Phú Thọ làm chậm tiến độ thu thập thêm 300 ảnh mẫu bệnh phồng lá chè thực địa."
    },
    {
      "id": "20",
      "code": "TVU-2026-18",
      "title": "Nâng cao năng lực tự học ngoại ngữ chuyên ngành cho sinh viên năm hai thông qua trợ lý hội thoại AI",
      "principalInvestigator": "ThS. Đỗ Thu Hà",
      "unit": "Khoa Điều dưỡng",
      "field": "Ngôn ngữ ứng dụng & Công nghệ giáo dục",
      "stage": "Giao nhiệm vụ",
      "startDate": "2026-11-16",
      "deadlineDate": "2027-09-02",
      "daysUntilDeadline": 270,
      "budgetMillions": 36.0,
      "expectedOutputs": [
        "01 Bộ kịch bản hội thoại AI",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Đánh giá hiệu quả luyện phát âm và phản xạ giao tiếp chuyên ngành với trợ lý giọng nói AI trên nhóm 160 sinh viên.",
      "keywords": [
        "Hội thoại AI",
        "Ngoại ngữ chuyên ngành"
      ],
      "rawDossierText": "Đã hoàn tất ký hợp đồng giao nhiệm vụ cấp Trường năm 2026.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "ha.dt"
    },
    {
      "id": "19",
      "code": "TVU-2026-17",
      "title": "Xây dựng học liệu tình huống pháp lý số phục vụ đào tạo cử nhân Luật theo phương pháp học tập dựa trên vấn đề",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Luật học & Đổi mới giảng dạy",
      "stage": "Giao nhiệm vụ",
      "startDate": "2026-11-11",
      "deadlineDate": "2027-08-23",
      "daysUntilDeadline": 260,
      "budgetMillions": 40.0,
      "expectedOutputs": [
        "01 Ngân hàng 60 tình huống pháp lý số",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Thiết kế kho tình huống pháp lý thực tế gắn với bản án đã có hiệu lực pháp luật cho 04 học phần cốt lõi.",
      "keywords": [
        "PBL",
        "Tình huống pháp lý",
        "Khoa Luật"
      ],
      "rawDossierText": "Đã ban hành Quyết định giao nhiệm vụ và ký Hợp đồng triển khai số 17/HĐ-KHCN; chuẩn bị tạm ứng kinh phí đợt 1.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "18",
      "code": "ĐHTV-AI-2026-01",
      "title": "Ứng dụng trí tuệ nhân tạo hỗ trợ kiểm tra thể thức văn bản và chức năng nhiệm vụ đơn vị theo QĐ 329 & QĐ 754",
      "principalInvestigator": "TS. Nguyễn Thiện Nhân",
      "unit": "Phòng KH,CN&ĐMST",
      "field": "Trí tuệ nhân tạo & Quản trị hành chính",
      "stage": "Giao nhiệm vụ",
      "startDate": "2026-11-06",
      "deadlineDate": "2027-08-03",
      "daysUntilDeadline": 240,
      "budgetMillions": 50.0,
      "expectedOutputs": [
        "01 Hệ thống trợ lý AI kiểm tra quy chế QĐ 329",
        "01 Sản phẩm dự thi Cuộc thi AI QĐ 754"
      ],
      "abstract": "Kết nối quy định chức năng, nhiệm vụ các đơn vị (QĐ 329/QĐ-ĐHTV) với Thể lệ Cuộc thi Ứng dụng AI 2026 (QĐ 754/QĐ-ĐHTV ngày 05/10/2026).",
      "keywords": [
        "QĐ 329/QĐ-ĐHTV",
        "QĐ 754/QĐ-ĐHTV",
        "Cuộc thi AI"
      ],
      "rawDossierText": "Đề tài xây dựng kho tri thức số hóa chức năng nhiệm vụ các đơn vị theo QĐ 329/QĐ-ĐHTV và tiêu chí Cuộc thi AI theo QĐ 754/QĐ-ĐHTV.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.khcn",
      "linkedManuscriptId": "12"
    },
    {
      "id": "17",
      "code": "ĐHTV-03/2025",
      "title": "Phát triển nông nghiệp công nghệ cao trong bối cảnh hội nhập quốc tế tại Thành phố Hà Nội",
      "principalInvestigator": "TS. Nguyễn Huy Oanh",
      "unit": "Khoa Kinh tế",
      "field": "Kinh tế Nông nghiệp & Hội nhập quốc tế",
      "stage": "Giao nhiệm vụ",
      "startDate": "2026-08-08",
      "deadlineDate": "2027-08-08",
      "daysUntilDeadline": 245,
      "budgetMillions": 42.0,
      "expectedOutputs": [
        "01 Báo cáo chính sách phát triển nông nghiệp CNC Hà Nội",
        "01 Bài báo khoa học"
      ],
      "abstract": "Đề tài giao theo QĐ số 648/QĐ-ĐHTV ngày 08/08/2025, thời gian thực hiện 12 tháng, kinh phí 42 triệu đồng (nguồn Khoa Kinh tế).",
      "keywords": [
        "Nông nghiệp CNC",
        "Hà Nội",
        "QĐ 648/QĐ-ĐHTV"
      ],
      "rawDossierText": "Quyết định giao nhiệm vụ số 648/QĐ-ĐHTV ngày 08/08/2025. Chủ nhiệm: TS. Nguyễn Huy Oanh - Khoa Kinh tế. Kinh phí: 42.000.000 VNĐ.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "bgh"
    },
    {
      "id": "16",
      "code": "TVU-2026-16",
      "title": "Đề xuất hệ thống gợi ý thời khóa biểu tự động bằng thuật toán di truyền cơ bản",
      "principalInvestigator": "ThS. Lê Hoàng Nam",
      "unit": "Khoa Công nghệ Thông tin",
      "field": "Tin học ứng dụng",
      "stage": "Xét duyệt",
      "startDate": "2026-09-07",
      "deadlineDate": "2027-01-05",
      "daysUntilDeadline": 30,
      "budgetMillions": 40.0,
      "expectedOutputs": [
        "01 Phần mềm xếp lịch"
      ],
      "abstract": "Hội đồng QĐ 597 đánh giá trùng lặp tính năng với phân hệ ERP hiện hữu của Nhà trường.",
      "keywords": [
        "Xếp lịch",
        "Thuật toán di truyền"
      ],
      "rawDossierText": "Biên bản Hội đồng tuyển chọn QĐ 597 chấm 62/100 điểm (không đạt mức tối thiểu 70 điểm).",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "REJECTED",
      "lifecycleStatusLabel": "Từ chối / Không đạt",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "nam.lh",
      "closureReason": "Hội đồng tuyển chọn QĐ 597 đánh giá trùng lặp với phần mềm đào tạo hiện hành (62/100 điểm < 70 điểm)."
    },
    {
      "id": "15",
      "code": "TVU-2026-15",
      "title": "Xây dựng bộ tiêu chuẩn chấm điểm tín dụng ESG cho doanh nghiệp sản xuất vừa và nhỏ",
      "principalInvestigator": "TS. Vũ Quốc Bảo",
      "unit": "Khoa Tài chính - Ngân hàng",
      "field": "Tài chính xanh & Quản trị rủi ro",
      "stage": "Xét duyệt",
      "startDate": "2026-10-12",
      "deadlineDate": "2026-12-24",
      "daysUntilDeadline": 18,
      "budgetMillions": 50.0,
      "expectedOutputs": [
        "01 Thang điểm tín dụng ESG",
        "01 Bài báo Tạp chí HĐGSNN"
      ],
      "abstract": "Tích hợp 18 tiêu chí môi trường - xã hội - quản trị vào mô hình xếp hạng tín dụng ngân hàng thương mại.",
      "keywords": [
        "Tín dụng xanh",
        "ESG",
        "Ngân hàng"
      ],
      "rawDossierText": "Hồ sơ TVU-2026-15 đã đủ 7/7 thành phần, đưa vào danh sách tuyển chọn đợt 2 năm 2026.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "bao.vq"
    },
    {
      "id": "14",
      "code": "TVU-2026-14",
      "title": "Đánh giá hiệu quả pháp lý của hợp đồng thông minh (Smart Contract) trong thương mại B2B tại Việt Nam",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Luật Thương mại & Công nghệ số",
      "stage": "Xét duyệt",
      "startDate": "2026-10-07",
      "deadlineDate": "2026-12-15",
      "daysUntilDeadline": 9,
      "budgetMillions": 44.0,
      "expectedOutputs": [
        "01 Báo cáo kiến nghị sửa đổi Luật",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Đối chiếu khung pháp lý Việt Nam với quy chuẩn UNCITRAL về hợp đồng tự động thực thi trên nền tảng số.",
      "keywords": [
        "Smart Contract",
        "Luật Thương mại",
        "UNCITRAL"
      ],
      "rawDossierText": "Hồ sơ TVU-2026-14 của ThS. Nguyễn Thanh Nghị đã qua vòng Tiếp nhận, đang chờ Hội đồng tuyển chọn QĐ 597 chấm điểm.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "13",
      "code": "ĐHTV-NCM-01/2025",
      "title": "Xây dựng nhóm nghiên cứu mạnh về Trí tuệ nhân tạo ứng dụng và Chuyển đổi số giáo dục đại học",
      "principalInvestigator": "PGS.TS. Lê Hùng Sang",
      "unit": "Khoa Công nghệ Thông tin",
      "field": "Trí tuệ nhân tạo & Chuyển đổi số",
      "stage": "Xét duyệt",
      "startDate": "2026-10-22",
      "deadlineDate": "2027-10-22",
      "daysUntilDeadline": 320,
      "budgetMillions": 85.0,
      "expectedOutputs": [
        "01 Hồ sơ công nhận Nhóm NCM theo QĐ 430",
        "02 Bài báo quốc tế WoS/Scopus",
        "01 Sản phẩm phần mềm AI"
      ],
      "abstract": "Xây dựng nhóm nghiên cứu mạnh theo QĐ số 430/QĐ-ĐHTV ngày 22/07/2024 về tổ chức và hoạt động nhóm Nghiên cứu tiềm năng, nhóm Nghiên cứu mạnh.",
      "keywords": [
        "Nhóm NCM",
        "QĐ 430/QĐ-ĐHTV",
        "AI ứng dụng"
      ],
      "rawDossierText": "Hồ sơ đề xuất thành lập Nhóm NCM căn cứ QĐ 430/QĐ-ĐHTV ngày 22/07/2024 và NĐ 109/2022/NĐ-CP; quy tụ 06 tiến sĩ/PGS trong và ngoài trường.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký thành lập nhóm NCM (QĐ 430)",
          "status": "Đạt",
          "note": "Đủ chữ ký trưởng nhóm & thành viên."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh kế hoạch 3 năm nhóm NCM",
          "status": "Đạt",
          "note": "Rõ chỉ tiêu công bố WoS/Scopus."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học 06 thành viên chủ chốt",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán kinh phí hỗ trợ 85 triệu VNĐ",
          "status": "Cần làm rõ",
          "note": "Đối chiếu định mức chi hoạt động nhóm NCM."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp Hội đồng khoa học Khoa CNTT",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & sở hữu trí tuệ",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng bài báo tiền đề 3 năm gần nhất",
          "status": "Đạt",
          "note": "Đính kèm 04 bài báo Scopus."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.khcn",
      "linkedManuscriptId": "15"
    },
    {
      "id": "12",
      "code": "TVU-2026-02",
      "title": "Nghiên cứu giải pháp chuyển đổi số quản trị chuỗi cung ứng nông sản sạch vùng trung du Bắc Bộ",
      "principalInvestigator": "TS. Trần Thị Lan Anh",
      "unit": "Khoa Kinh tế - QTKD",
      "field": "Quản trị Kinh doanh & Chuỗi cung ứng",
      "stage": "Xét duyệt",
      "startDate": "2026-09-22",
      "deadlineDate": "2026-12-12",
      "daysUntilDeadline": 6,
      "budgetMillions": 55.0,
      "expectedOutputs": [
        "01 Báo cáo khuyến nghị chính sách",
        "01 Bài báo Tạp chí HĐGSNN"
      ],
      "abstract": "Khảo sát 120 hợp tác xã nông nghiệp tại Vĩnh Phúc và Phú Thọ.",
      "keywords": [
        "Chuyển đổi số",
        "Chuỗi cung ứng",
        "Nông sản sạch"
      ],
      "rawDossierText": "Hồ sơ TVU-2026-02 đầy đủ 07/07 thành phần theo QĐ 402, trình Hội đồng tuyển chọn theo QĐ 597/QĐ-ĐHTV.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "lananh.tt",
      "linkedManuscriptId": "10"
    },
    {
      "id": "11",
      "code": "TVU-2026-13",
      "title": "Khảo sát mức độ ứng dụng phần mềm kế toán đám mây tại hộ kinh doanh cá thể tỉnh Vĩnh Phúc",
      "principalInvestigator": "TS. Vũ Quốc Bảo",
      "unit": "Khoa Tài chính - Ngân hàng",
      "field": "Kế toán & Chuyển đổi số",
      "stage": "Tiếp nhận",
      "startDate": "2026-10-27",
      "deadlineDate": "2027-04-05",
      "daysUntilDeadline": 120,
      "budgetMillions": 30.0,
      "expectedOutputs": [
        "01 Báo cáo thực trạng"
      ],
      "abstract": "Hồ sơ xin rút để gộp phạm vi khảo sát liên tỉnh cùng đề tài cấp Bộ.",
      "keywords": [
        "Kế toán đám mây",
        "Hộ kinh doanh"
      ],
      "rawDossierText": "Chủ nhiệm đề tài có đơn xin rút hồ sơ để mở rộng thành đề xuất cấp Bộ năm 2027.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký & QĐ giao nhiệm vụ",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký và dấu xác nhận."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh / Báo cáo tổng kết",
          "status": "Đạt",
          "note": "Đạt yêu cầu Hội đồng chuyên môn."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ xác nhận đơn vị."
        },
        {
          "id": "c4",
          "label": "4. Dự toán / Quyết toán kinh phí",
          "status": "Đạt",
          "note": "Đúng quy chế chi tiêu nội bộ."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đơn vị / Hội đồng",
          "status": "Đạt",
          "note": "Hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết liêm chính & Công bố",
          "status": "Đạt",
          "note": "Đủ bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng & Lưu trữ sản phẩm",
          "status": "Đạt",
          "note": "Đầy đủ phụ lục & sản phẩm."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "WITHDRAWN",
      "lifecycleStatusLabel": "Đã rút hồ sơ",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "bao.vq",
      "closureReason": "Chủ nhiệm đề nghị rút hồ sơ để nâng cấp quy mô đăng ký nhiệm vụ cấp Bộ."
    },
    {
      "id": "10",
      "code": "TVU-2026-12",
      "title": "Nghiên cứu các nhân tố ảnh hưởng đến ý định khởi nghiệp xanh của sinh viên khối ngành Kinh tế",
      "principalInvestigator": "TS. Trần Thị Lan Anh",
      "unit": "Khoa Kinh tế - QTKD",
      "field": "Kinh tế & Khởi nghiệp",
      "stage": "Tiếp nhận",
      "startDate": "2026-11-28",
      "deadlineDate": "2027-07-04",
      "daysUntilDeadline": 210,
      "budgetMillions": 35.0,
      "expectedOutputs": [
        "01 Báo cáo khảo sát 500 sinh viên",
        "01 Bài báo Tạp chí HĐGSNN"
      ],
      "abstract": "Kiểm định mô hình SEM mở rộng kết hợp nhận thức ESG và hỗ trợ hệ sinh thái khởi nghiệp đại học.",
      "keywords": [
        "Khởi nghiệp xanh",
        "ESG",
        "SEM"
      ],
      "rawDossierText": "Hồ sơ đề xuất năm 2026 của Khoa Kinh tế - QTKD, đầy đủ đơn đăng ký và thuyết minh sơ bộ.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký thực hiện đề tài",
          "status": "Đạt",
          "note": "Đầy đủ."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh đề cương chi tiết",
          "status": "Đạt",
          "note": "Mô hình SEM rõ ràng."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c4",
          "label": "4. Dự toán kinh phí chi tiết",
          "status": "Đạt",
          "note": "Hợp lý (35 triệu)."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đề xuất đơn vị",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết không trùng lặp/đạo văn",
          "status": "Cần làm rõ",
          "note": "Chờ bổ sung chữ ký thành viên."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng sản phẩm tiền đề",
          "status": "Đạt",
          "note": "Đủ."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "lananh.tt"
    },
    {
      "id": "9",
      "code": "TVU-2026-11",
      "title": "Thiết kế bộ công cụ mô phỏng quy trình chăm sóc bệnh nhân đái tháo đường cho sinh viên Điều dưỡng",
      "principalInvestigator": "ThS. Đỗ Thu Hà",
      "unit": "Khoa Điều dưỡng",
      "field": "Điều dưỡng & Giáo dục y khoa",
      "stage": "Tiếp nhận",
      "startDate": "2026-11-24",
      "deadlineDate": "2027-06-14",
      "daysUntilDeadline": 190,
      "budgetMillions": 38.0,
      "expectedOutputs": [
        "01 Bộ kịch bản mô phỏng lâm sàng",
        "01 Bài báo Tạp chí KH ĐHTV"
      ],
      "abstract": "Ứng dụng ca bệnh ảo tương tác giúp nâng cao năng lực thực hành lâm sàng tiền bệnh viện cho sinh viên năm 3.",
      "keywords": [
        "Điều dưỡng",
        "Mô phỏng lâm sàng",
        "Đái tháo đường"
      ],
      "rawDossierText": "Hồ sơ mới tiếp nhận từ Khoa Điều dưỡng, đang rà soát dự toán thiết bị thực hành và xác nhận đạo đức nghiên cứu y sinh.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký thực hiện đề tài",
          "status": "Đạt",
          "note": "Đầy đủ."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh đề cương chi tiết",
          "status": "Đạt",
          "note": "Rõ phương pháp thực nghiệm."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c4",
          "label": "4. Dự toán kinh phí chi tiết",
          "status": "Cần làm rõ",
          "note": "Cần bổ sung báo giá mô hình thực hành."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đề xuất đơn vị",
          "status": "Đạt",
          "note": "Biên bản số 08/BB-KDD."
        },
        {
          "id": "c6",
          "label": "6. Cam kết đạo đức nghiên cứu",
          "status": "Chưa đạt",
          "note": "Chờ phiếu chấp thuận đạo đức y sinh."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng sản phẩm tiền đề",
          "status": "Đạt",
          "note": "Đã có 01 bài báo liên quan."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "ha.dt"
    },
    {
      "id": "8",
      "code": "ĐHTV-SV-01/2025",
      "title": "Nghiên cứu hành vi học tập số và liêm chính học thuật của sinh viên Trường ĐH Trưng Vương theo QĐ 548/QĐ-ĐHTV",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Khoa học Giáo dục & NCKH Sinh viên",
      "stage": "Tiếp nhận",
      "startDate": "2026-11-21",
      "deadlineDate": "2027-05-20",
      "daysUntilDeadline": 165,
      "budgetMillions": 15.0,
      "expectedOutputs": [
        "01 Đề tài NCKH sinh viên dự thi cấp Bộ",
        "01 Bài báo MS-2026-023"
      ],
      "abstract": "Triển khai theo QĐ số 548/QĐ-ĐHTV ngày 26/09/2024 ban hành Quy định về hoạt động NCKH của học viên, sinh viên Trường ĐH Trưng Vương.",
      "keywords": [
        "NCKH sinh viên",
        "QĐ 548/QĐ-ĐHTV",
        "Liêm chính"
      ],
      "rawDossierText": "Hồ sơ đề tài NCKH học viên, sinh viên có giảng viên hướng dẫn theo QĐ 548/QĐ-ĐHTV (36 trang quy định, căn cứ Luật SHTT 2022 và NĐ 109/2022/NĐ-CP).",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký đề tài NCKH SV (QĐ 548)",
          "status": "Đạt",
          "note": "Có chữ ký nhóm sinh viên và GVHD."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh đề cương nghiên cứu",
          "status": "Đạt",
          "note": "Khảo sát 350 sinh viên các khóa."
        },
        {
          "id": "c3",
          "label": "3. Xác nhận giảng viên hướng dẫn",
          "status": "Đạt",
          "note": "Khoa Luật đã xác nhận."
        },
        {
          "id": "c4",
          "label": "4. Dự toán hỗ trợ 15 triệu VNĐ",
          "status": "Đạt",
          "note": "Phù hợp khung kinh phí NCKH SV."
        },
        {
          "id": "c5",
          "label": "5. Biên bản xét duyệt cấp Khoa",
          "status": "Cần làm rõ",
          "note": "Chờ đóng dấu bổ sung."
        },
        {
          "id": "c6",
          "label": "6. Cam kết không đạo văn & tuân thủ AI",
          "status": "Đạt",
          "note": "Đủ."
        },
        {
          "id": "c7",
          "label": "7. Đề cương khảo sát & phiếu hỏi",
          "status": "Đạt",
          "note": "Đính kèm phụ lục."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi",
      "linkedManuscriptId": "6"
    },
    {
      "id": "7",
      "code": "TVU-2026-01",
      "title": "Ứng dụng mô hình ngôn ngữ lớn hỗ trợ phân tích văn bản pháp quy trong giảng dạy Luật Kinh tế tại Trường ĐH Trưng Vương",
      "principalInvestigator": "ThS. Nguyễn Thanh Nghị",
      "unit": "Khoa Luật",
      "field": "Pháp luật & Công nghệ giáo dục",
      "stage": "Tiếp nhận",
      "startDate": "2026-10-17",
      "deadlineDate": "2026-12-20",
      "daysUntilDeadline": 14,
      "budgetMillions": 48.0,
      "expectedOutputs": [
        "01 Trợ lý AI tra cứu án lệ",
        "01 Bài báo Tạp chí KH ĐH Trưng Vương"
      ],
      "abstract": "Đề tài xây dựng bộ dữ liệu văn bản pháp quy chuyên ngành Luật Kinh tế kết hợp RAG.",
      "keywords": [
        "Luật Kinh tế",
        "LLM",
        "RAG"
      ],
      "rawDossierText": "HỒ SƠ ĐĂNG KÝ ĐỀ TÀI KH&CN CẤP TRƯỜNG (QĐ 402)\n1. Đơn đăng ký: Đã ký. Chủ nhiệm: ThS. Nguyễn Thanh Nghị - Khoa Luật. Tổng kinh phí: 48.000.000 VNĐ.\n2. Thuyết minh: Mục tiêu ghi xuất bản 02 bài Scopus Q2; Sản phẩm dự kiến ghi 01 bài Tạp chí trường.\n3. Lý lịch khoa học: Chưa có xác nhận của Trưởng Khoa Luật.\n4. Dự toán kinh phí: Gộp chung 32.000.000 VNĐ chi thuê chuyên gia, chưa tách định mức.\n5. Biên bản họp Khoa Luật: Số 12/BB-KL.\n6. Văn bản cam kết không trùng lặp/đạo văn: Chưa đính kèm.\n7. Minh chứng sản phẩm tiền đề: Chưa bổ sung.",
      "checklist": [
        {
          "id": "c1",
          "label": "1. Đơn đăng ký thực hiện đề tài",
          "status": "Đạt",
          "note": "Đầy đủ chữ ký Chủ nhiệm."
        },
        {
          "id": "c2",
          "label": "2. Thuyết minh đề cương chi tiết",
          "status": "Cần làm rõ",
          "note": "Mâu thuẫn mục tiêu Scopus Q2 và sản phẩm Tạp chí trường."
        },
        {
          "id": "c3",
          "label": "3. Lý lịch khoa học có xác nhận",
          "status": "Chưa đạt",
          "note": "Thiếu xác nhận của Trưởng Khoa Luật."
        },
        {
          "id": "c4",
          "label": "4. Dự toán kinh phí chi tiết",
          "status": "Cần làm rõ",
          "note": "Chưa tách định mức chi thuê chuyên gia."
        },
        {
          "id": "c5",
          "label": "5. Biên bản họp đề xuất đơn vị",
          "status": "Đạt",
          "note": "Biên bản số 12/BB-KL hợp lệ."
        },
        {
          "id": "c6",
          "label": "6. Cam kết không trùng lặp/đạo văn",
          "status": "Chưa đạt",
          "note": "Chưa nộp bản cam kết."
        },
        {
          "id": "c7",
          "label": "7. Minh chứng sản phẩm tiền đề",
          "status": "Cần làm rõ",
          "note": "Chưa bổ sung phụ lục."
        }
      ],
      "eligibleForJournalSync": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "extensionStatus": "NONE",
      "extensionCount": 0,
      "ownerUsername": "sandbox.pi",
      "linkedManuscriptId": "7"
    }
  ],
  "manuscripts": [
    {
      "id": "22",
      "code": "MS-2026-020",
      "titleVi": "Khảo sát mức độ hài lòng của người học về thư viện số năm học 2025–2026",
      "titleEn": "Learner Satisfaction Survey on Digital Library Services 2025–2026",
      "authors": "ThS. Nguyễn Minh Hằng",
      "correspondingAuthor": "ThS. Nguyễn Minh Hằng",
      "affiliation": "Trung tâm Thư viện, Trường Đại học Trưng Vương",
      "field": "Quản trị Giáo dục",
      "step": 2,
      "submittedDate": "2026-11-17",
      "daysInCurrentStep": 12,
      "similarityPercent": 10.0,
      "abstractVi": "Khảo sát 150 sinh viên về tần suất khai thác tài liệu giáo trình điện tử.",
      "keywords": [
        "Thư viện số",
        "Hài lòng người học"
      ],
      "rawManuscriptText": "Tác giả chủ động xin rút bản thảo để mở rộng cỡ mẫu khảo sát lên 600 sinh viên.",
      "assignedReviewers": [],
      "syncedToProject": false,
      "lifecycleStatus": "WITHDRAWN",
      "lifecycleStatusLabel": "Đã rút hồ sơ",
      "reviewRound": 1,
      "ownerUsername": "ha.dt",
      "closureReason": "Tác giả gửi đơn rút bản thảo để bổ sung dữ liệu khảo sát diện rộng kỳ 2 năm học 2025–2026."
    },
    {
      "id": "21",
      "code": "MS-2026-019",
      "titleVi": "Tổng quan ứng dụng blockchain trong kế toán doanh nghiệp Việt Nam",
      "titleEn": "Overview of Blockchain Applications in Vietnamese Corporate Accounting",
      "authors": "CN. Trần Văn Kiên",
      "correspondingAuthor": "CN. Trần Văn Kiên",
      "affiliation": "Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương",
      "field": "Kế toán & Công nghệ",
      "step": 3,
      "submittedDate": "2026-11-08",
      "daysInCurrentStep": 15,
      "similarityPercent": 38.0,
      "abstractVi": "Bài tổng quan tài liệu về sổ cái phân tán trong hạch toán chứng từ điện tử.",
      "keywords": [
        "Blockchain",
        "Kế toán"
      ],
      "rawManuscriptText": "Bản thảo bị từ chối ở Bước 3 do tỷ lệ tương đồng Turnitin đạt 38% (vượt trần 20% theo quy chế Tòa soạn).",
      "assignedReviewers": [],
      "syncedToProject": false,
      "lifecycleStatus": "REJECTED",
      "lifecycleStatusLabel": "Từ chối / Không đạt",
      "reviewRound": 1,
      "ownerUsername": "lananh.tt",
      "closureReason": "Tỷ lệ trùng lặp 38% vượt ngưỡng tối đa 20% theo thể lệ Tạp chí KH ĐH Trưng Vương; chưa có dữ liệu thực nghiệm mới.",
      "reviewRecommendation": "REJECT"
    },
    {
      "id": "20",
      "code": "MS-2026-004",
      "titleVi": "Hoàn thiện quy định hợp đồng điện tử và chữ ký số trong giao dịch dân sự tại Việt Nam",
      "titleEn": "Improving E-Contract and Digital Signature Regulations in Civil Transactions in Vietnam",
      "authors": "ThS. Nguyễn Thanh Nghị, PGS.TS. Nguyễn Hữu Quang",
      "correspondingAuthor": "ThS. Nguyễn Thanh Nghị",
      "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
      "field": "Luật Dân sự & Kinh tế số",
      "step": 12,
      "submittedDate": "2026-07-14",
      "daysInCurrentStep": 18,
      "similarityPercent": 6.0,
      "abstractVi": "Đánh giá hiệu lực thực thi Luật Giao dịch điện tử 2023 và đề xuất hướng dẫn chứng cứ điện tử trong xét xử.",
      "keywords": [
        "Hợp đồng điện tử",
        "Chữ ký số",
        "Luật Giao dịch điện tử"
      ],
      "rawManuscriptText": "Bài báo của ThS. Nguyễn Thanh Nghị đã xuất bản Tập 12, Số 01 và đồng bộ DOI về đề tài TVU-2025-09.",
      "assignedReviewers": [
        "TS. Bùi Đức Thịnh (ĐH Trưng Vương)",
        "PGS.TS. Đặng Minh Châu (ĐHQGHN)"
      ],
      "syncedToProject": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.pi",
      "publicationYear": 2026,
      "linkedProjectCode": "TVU-2025-09",
      "doi": "10.64223/tvu-j.2026.01.004",
      "volumeIssue": "Tập 12, Số 01",
      "reviewRecommendation": "ACCEPT",
      "blindedReviewSummary": "Phân tích pháp lý sắc bén, cập nhật Luật Giao dịch điện tử 2023.",
      "authorRevisionResponse": "Đã hoàn thiện bản xuất bản."
    },
    {
      "id": "19",
      "code": "MS-2025-008",
      "titleVi": "Chuyển đổi số công tác quản lý đề tài khoa học cấp trường theo mô hình 07 giai đoạn chuẩn hóa",
      "titleEn": "Digital Transformation of University-Level Research Management Using a Standardized 7-Stage Lifecycle",
      "authors": "PGS.TS. Ngô Quang Sơn, TS. Nguyễn Thiện Nhân",
      "correspondingAuthor": "PGS.TS. Ngô Quang Sơn",
      "affiliation": "Phòng KH,CN&ĐMST, Trường Đại học Trưng Vương",
      "field": "Quản lý Khoa học & Công nghệ",
      "step": 12,
      "submittedDate": "2026-05-10",
      "daysInCurrentStep": 25,
      "similarityPercent": 4.0,
      "abstractVi": "Tổng kết bài học số hóa quy trình QĐ 402/QĐ-ĐHTV và liên thông dữ liệu hai chiều với Tòa soạn Tạp chí và bảng kê HEMIS QĐ 287.",
      "keywords": [
        "QĐ 402",
        "QĐ 287",
        "HEMIS",
        "Quản lý KH&CN"
      ],
      "rawManuscriptText": "Bài báo đã xuất bản Tập 11, Số 03 và đồng bộ DOI về đề tài TVU-2025-08.",
      "assignedReviewers": [
        "PGS.TS. Hoàng Minh Thảo (ĐH Trưng Vương)",
        "PGS.TS. An Như Hải (ĐH Trưng Vương)"
      ],
      "syncedToProject": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.khcn",
      "publicationYear": 2025,
      "linkedProjectCode": "TVU-2025-08",
      "doi": "10.64223/tvu-j.2025.03.008",
      "volumeIssue": "Tập 11, Số 03",
      "reviewRecommendation": "ACCEPT",
      "blindedReviewSummary": "Đóng góp thiết thực cho chuyển đổi số quản trị đại học.",
      "authorRevisionResponse": "Hoàn chỉnh bản in."
    },
    {
      "id": "18",
      "code": "MS-2026-009",
      "titleVi": "Mô hình dự báo rủi ro tín dụng doanh nghiệp nhỏ và vừa bằng học máy",
      "titleEn": "Credit Risk Prediction for SMEs Using Machine Learning Models",
      "authors": "TS. Vũ Quốc Bảo",
      "correspondingAuthor": "TS. Vũ Quốc Bảo",
      "affiliation": "Khoa Tài chính - Ngân hàng, Trường Đại học Trưng Vương",
      "field": "Tài chính định lượng & Học máy",
      "step": 12,
      "submittedDate": "2026-06-19",
      "daysInCurrentStep": 10,
      "similarityPercent": 5.0,
      "abstractVi": "Ứng dụng XGBoost và SHAP trên dữ liệu 420 doanh nghiệp vừa và nhỏ đạt AUC 0,89.",
      "keywords": [
        "Rủi ro tín dụng",
        "SME",
        "XGBoost",
        "SHAP"
      ],
      "rawManuscriptText": "Bài báo đã xuất bản Tập 12, Số 04 và đồng bộ mã DOI 10.64223/tvu-j.2026.04.012 về đề tài TVU-2026-06.",
      "assignedReviewers": [
        "PGS.TS. Hoàng Xuân Bình (HV Ngân hàng)",
        "PGS.TS. Lê Văn Hưng (ĐH KTQD)"
      ],
      "syncedToProject": true,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "bao.vq",
      "publicationYear": 2026,
      "linkedProjectCode": "TVU-2026-06",
      "doi": "10.64223/tvu-j.2026.04.012",
      "volumeIssue": "Tập 12, Số 04",
      "reviewRecommendation": "ACCEPT",
      "blindedReviewSummary": "Kết quả thực nghiệm tin cậy, kiểm định độ nhạy rõ ràng.",
      "authorRevisionResponse": "Đã nộp bản cuối và mã nguồn minh họa."
    },
    {
      "id": "17",
      "code": "MS-2026-030",
      "titleVi": "Cơ chế giải quyết tranh chấp thương mại điện tử xuyên biên giới: Kinh nghiệm quốc tế và kiến nghị cho Việt Nam",
      "titleEn": "Cross-Border E-Commerce Dispute Resolution Mechanisms: International Experience and Recommendations for Vietnam",
      "authors": "ThS. Nguyễn Thanh Nghị, ThS. Phạm Thu Trang",
      "correspondingAuthor": "ThS. Nguyễn Thanh Nghị",
      "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
      "field": "Luật Thương mại điện tử",
      "step": 11,
      "submittedDate": "2026-09-02",
      "daysInCurrentStep": 3,
      "similarityPercent": 5.0,
      "abstractVi": "Phân tích cơ chế ODR của EU và ASEAN, đề xuất lộ trình xây dựng cổng giải quyết tranh chấp trực tuyến cho doanh nghiệp vừa và nhỏ Việt Nam.",
      "keywords": [
        "ODR",
        "Thương mại điện tử",
        "Tranh chấp xuyên biên giới"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-030 đang ở Bước 11 (Biên tập & Dàn trang), sẵn sàng cấp DOI số xuất bản Tập 12, Số 04.",
      "assignedReviewers": [
        "PGS.TS. Nguyễn Hữu Quang (ĐH Luật Hà Nội)",
        "TS. Vũ Thị Hồng Nhung (ĐH Thương mại)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.pi",
      "publicationYear": 2026,
      "linkedProjectCode": "TVU-2026-10",
      "volumeIssue": "Tập 12, Số 04",
      "reviewRecommendation": "ACCEPT",
      "blindedReviewSummary": "Lập luận chặt chẽ, cập nhật luật mới; đồng ý xuất bản.",
      "authorRevisionResponse": "Đã rà soát bản bông dàn trang PDF."
    },
    {
      "id": "16",
      "code": "MS-2026-014",
      "titleVi": "Phát triển học liệu số tương tác cho học phần Tiếng Anh chuyên ngành Điều dưỡng",
      "titleEn": "Developing Interactive Digital Learning Materials for English for Nursing",
      "authors": "ThS. Đỗ Thu Hà, ThS. Lê Thanh Tâm",
      "correspondingAuthor": "ThS. Đỗ Thu Hà",
      "affiliation": "Khoa Điều dưỡng, Trường Đại học Trưng Vương",
      "field": "Phương pháp giảng dạy & Y tế",
      "step": 10,
      "submittedDate": "2026-09-17",
      "daysInCurrentStep": 4,
      "similarityPercent": 6.0,
      "abstractVi": "Thiết kế 12 bài học tương tác chuẩn SCORM mô phỏng giao tiếp lâm sàng Điều dưỡng song ngữ Anh - Việt.",
      "keywords": [
        "Tiếng Anh chuyên ngành",
        "Điều dưỡng",
        "Học liệu số SCORM"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-014 liên thông từ TVU-2026-05, đã duyệt đăng Bước 10, sẵn sàng cấp DOI và đồng bộ Chiều 2.",
      "assignedReviewers": [
        "TS. Nguyễn Thị Lan Phương (ĐH Ngoại ngữ)",
        "TS. Phạm Quốc Việt (ĐH Y Hà Nội)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "ha.dt",
      "publicationYear": 2026,
      "linkedProjectCode": "TVU-2026-05",
      "volumeIssue": "Tập 12, Số 04",
      "reviewRecommendation": "ACCEPT",
      "blindedReviewSummary": "Bài viết có giá trị thực tiễn cao trong đào tạo Điều dưỡng song ngữ; đề nghị duyệt đăng nguyên bản.",
      "authorRevisionResponse": "Đã hoàn thiện hình ảnh minh họa giao diện SCORM theo yêu cầu biên tập."
    },
    {
      "id": "15",
      "code": "MS-2025-022",
      "titleVi": "Mô hình tổ chức và đánh giá hiệu quả nhóm nghiên cứu mạnh tại trường đại học định hướng ứng dụng",
      "titleEn": "Organization and Performance Evaluation Model of Strong Research Groups in Application-Oriented Universities",
      "authors": "PGS.TS. Lê Hùng Sang, TS. Nguyễn Thiện Nhân",
      "correspondingAuthor": "PGS.TS. Lê Hùng Sang",
      "affiliation": "Trường Đại học Trưng Vương",
      "field": "Quản trị đại học & Chính sách KH&CN",
      "step": 9,
      "submittedDate": "2026-09-29",
      "daysInCurrentStep": 2,
      "similarityPercent": 8.0,
      "abstractVi": "Tổng kết bộ tiêu chí xét chọn, công nhận và đánh giá nhóm nghiên cứu tiềm năng, nhóm nghiên cứu mạnh theo QĐ 430/QĐ-ĐHTV ngày 22/07/2024.",
      "keywords": [
        "Nhóm nghiên cứu mạnh",
        "Nhóm nghiên cứu tiềm năng",
        "QĐ 430",
        "KPI khoa học"
      ],
      "rawManuscriptText": "Bản thảo MS-2025-022 đã hoàn thành chỉnh sửa Vòng 2, đang ở Bước 9 (Thẩm định sau sửa).",
      "assignedReviewers": [
        "PGS.TS. Hoàng Minh Thảo (ĐH Trưng Vương)",
        "TS. Nguyễn Tuấn Anh (ĐH Công nghệ GTVT)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 2,
      "ownerUsername": "sandbox.khcn",
      "linkedProjectCode": "ĐHTV-NCM-01/2025",
      "reviewRecommendation": "ACCEPT",
      "blindedReviewSummary": "Các tác giả đã bổ sung đầy đủ đối chiếu QĐ 430/QĐ-ĐHTV với Nghị định 109/2022/NĐ-CP và phụ lục bảng chấm điểm KPI nhóm nghiên cứu mạnh.",
      "authorRevisionResponse": "Nhóm tác giả đã tiếp thu 100% góp ý của 2 phản biện: bổ sung Bảng 2 đối chiếu QĐ 430 với NĐ 109/2022/NĐ-CP và cập nhật số liệu công bố giai đoạn 2024–2025."
    },
    {
      "id": "14",
      "code": "MS-2026-029",
      "titleVi": "Pháp luật về sở hữu trí tuệ đối với sáng chế và sản phẩm phần mềm có sự hỗ trợ của AI tạo sinh",
      "titleEn": "Intellectual Property Law for Inventions and Software Assisted by Generative AI",
      "authors": "ThS. Nguyễn Thanh Nghị",
      "correspondingAuthor": "ThS. Nguyễn Thanh Nghị",
      "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
      "field": "Luật Sở hữu trí tuệ & AI",
      "step": 8,
      "submittedDate": "2026-10-15",
      "daysInCurrentStep": 4,
      "similarityPercent": 7.0,
      "abstractVi": "Đề xuất cơ chế xác lập quyền tác giả và đồng sở hữu giữa nhà trường, giảng viên và sinh viên khi sử dụng công cụ AI tạo sinh.",
      "keywords": [
        "Sở hữu trí tuệ",
        "AI tạo sinh",
        "Luật SHTT 2022"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-029 của ThS. Nguyễn Thanh Nghị đang ở Bước 8 (Tác giả chỉnh sửa) sau vòng phản biện kín R1.",
      "assignedReviewers": [
        "PGS.TS. Nguyễn Hữu Quang (ĐH Luật Hà Nội)",
        "PGS.TS. Đặng Minh Châu (ĐHQGHN)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.pi",
      "linkedProjectCode": "TVU-2026-09",
      "reviewRecommendation": "MINOR_REVISION",
      "blindedReviewSummary": "1) Làm rõ ranh giới bảo hộ quyền tác giả đối với mã nguồn sinh bởi AI theo Điều 14 Luật SHTT 2022.\n2) Bổ sung bảng so sánh chính sách công bố AI của 3 đại học trong nước và chuẩn COPE 2025.\n3) Chuẩn hóa lại 4 trích dẫn cuối theo APA 7th."
    },
    {
      "id": "13",
      "code": "MS-2026-028",
      "titleVi": "Nhận diện sớm bệnh phồng lá chè trung du bằng mạng thị giác nhẹ trên thiết bị biên",
      "titleEn": "Early Detection of Tea Leaf Diseases Using Lightweight Edge Vision Networks",
      "authors": "ThS. Lê Hoàng Nam, TS. Trần Quang Dũng",
      "correspondingAuthor": "ThS. Lê Hoàng Nam",
      "affiliation": "Khoa Công nghệ Thông tin, Trường Đại học Trưng Vương",
      "field": "Trí tuệ nhân tạo & Nông nghiệp thông minh",
      "step": 6,
      "submittedDate": "2026-10-31",
      "daysInCurrentStep": 21,
      "similarityPercent": 9.0,
      "abstractVi": "Huấn luyện mô hình MobileNetV3-Small trên bộ dữ liệu 2.400 ảnh lá chè thu thập tại Phú Thọ đạt F1-score 94,2%.",
      "keywords": [
        "Thị giác máy tính",
        "Edge AI",
        "Nông nghiệp thông minh"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-028 ở Bước 6 (21 ngày), đang chờ phản biện số 1 gửi nhận xét chi tiết phần thực nghiệm so sánh.",
      "assignedReviewers": [
        "TS. Phạm Minh Đức (ĐH Bách khoa HN)",
        "TS. Nguyễn Tuấn Anh (ĐH Công nghệ GTVT)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "nam.lh",
      "linkedProjectCode": "TVU-2026-03"
    },
    {
      "id": "12",
      "code": "MS-2026-024",
      "titleVi": "Khung đánh giá sản phẩm ứng dụng trí tuệ nhân tạo trong giảng dạy và quản trị đại học từ Cuộc thi AI ĐHTV 2026",
      "titleEn": "Evaluation Framework for Applied AI Solutions from TVU AI Contest 2026",
      "authors": "TS. Nguyễn Thiện Nhân, ThS. Trịnh Minh Trường",
      "correspondingAuthor": "TS. Nguyễn Thiện Nhân",
      "affiliation": "Phòng KH,CN&ĐMST, Trường Đại học Trưng Vương",
      "field": "Trí tuệ nhân tạo & Quản trị đại học",
      "step": 6,
      "submittedDate": "2026-11-05",
      "daysInCurrentStep": 16,
      "similarityPercent": 6.0,
      "abstractVi": "Đề xuất bộ tiêu chí chấm điểm tính ứng dụng, an toàn dữ liệu và liêm chính AI dựa trên Thể lệ Cuộc thi AI theo QĐ 754/QĐ-ĐHTV ngày 05/10/2026.",
      "keywords": [
        "Cuộc thi AI",
        "QĐ 754",
        "Trí tuệ nhân tạo",
        "Đánh giá ứng dụng"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-024 xây dựng bộ rubric từ QĐ 754/QĐ-ĐHTV và QĐ 329/QĐ-ĐHTV, đang phản biện kín Bước 6 (16 ngày).",
      "assignedReviewers": [
        "TS. Nguyễn Tuấn Anh (ĐH Công nghệ GTVT)",
        "TS. Phạm Minh Đức (ĐH Bách khoa HN)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.khcn",
      "linkedProjectCode": "ĐHTV-AI-2026-01"
    },
    {
      "id": "11",
      "code": "MS-2026-016",
      "titleVi": "Ứng dụng AI trong cá nhân hóa lộ trình học tập môn Pháp luật đại cương cho sinh viên năm nhất",
      "titleEn": "Applying AI for Personalized Learning Pathways in General Law for First-Year University Students",
      "authors": "TS. Bùi Đức Thịnh",
      "correspondingAuthor": "TS. Bùi Đức Thịnh",
      "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
      "field": "Pháp luật & Công nghệ giáo dục",
      "step": 6,
      "submittedDate": "2026-10-27",
      "daysInCurrentStep": 19,
      "similarityPercent": 7.0,
      "abstractVi": "Thử nghiệm mô hình gợi ý bài tập thích ứng dựa trên kết quả kiểm tra đầu vào của 210 sinh viên năm nhất.",
      "keywords": [
        "Cá nhân hóa học tập",
        "Pháp luật đại cương",
        "AI giáo dục"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-016 đang ở Bước 6 phản biện kín quá 14 ngày (19 ngày), cần đôn đốc phiếu phản biện thứ 2.",
      "assignedReviewers": [
        "PGS.TS. Nguyễn Hữu Quang (ĐH Luật Hà Nội)",
        "PGS.TS. Đặng Minh Châu (ĐHQGHN)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "thinh.bd"
    },
    {
      "id": "10",
      "code": "MS-2026-027",
      "titleVi": "Mô hình logistics xanh cho chuỗi cung ứng nông sản sạch khu vực trung du Bắc Bộ",
      "titleEn": "Green Logistics Model for Clean Agricultural Supply Chains in the Northern Midlands",
      "authors": "TS. Trần Thị Lan Anh, ThS. Nguyễn Minh Tú",
      "correspondingAuthor": "TS. Trần Thị Lan Anh",
      "affiliation": "Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương",
      "field": "Quản trị Kinh doanh & Logistics",
      "step": 5,
      "submittedDate": "2026-11-11",
      "daysInCurrentStep": 5,
      "similarityPercent": 8.0,
      "abstractVi": "Khảo sát 120 hợp tác xã nông nghiệp tại Vĩnh Phúc và Phú Thọ nhằm tối ưu chi phí vận tải lạnh và truy xuất nguồn gốc QR.",
      "keywords": [
        "Logistics xanh",
        "Nông sản sạch",
        "Chuỗi cung ứng"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-027 ở Bước 5 (Mời phản biện), đã lọc COI tự động để chọn chuyên gia ngoài Khoa Kinh tế - QTKD.",
      "assignedReviewers": [
        "TS. Vũ Thị Hồng Nhung (ĐH Thương mại)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "lananh.tt",
      "linkedProjectCode": "TVU-2026-02"
    },
    {
      "id": "9",
      "code": "MS-2026-026",
      "titleVi": "Chuẩn hóa bộ chỉ số chức năng nhiệm vụ đơn vị theo QĐ 329/QĐ-ĐHTV hướng tới quản trị đại học số",
      "titleEn": "Standardizing Unit Functional KPIs under Decision 329/QD-DHTV toward Digital University Governance",
      "authors": "TS. Nguyễn Thiện Nhân, PGS.TS. Ngô Quang Sơn",
      "correspondingAuthor": "TS. Nguyễn Thiện Nhân",
      "affiliation": "Phòng KH,CN&ĐMST, Trường Đại học Trưng Vương",
      "field": "Quản trị đại học & Chuyển đổi số",
      "step": 4,
      "submittedDate": "2026-11-22",
      "daysInCurrentStep": 4,
      "similarityPercent": 7.0,
      "abstractVi": "Ánh xạ chức năng, nhiệm vụ, quyền hạn các đơn vị tại QĐ 329/QĐ-ĐHTV thành ma trận KPI vận hành liên phòng ban.",
      "keywords": [
        "QĐ 329/QĐ-ĐHTV",
        "Quản trị đại học số",
        "KPI đơn vị"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-026 phân tích toàn bộ cơ cấu tổ chức theo QĐ 329/QĐ-ĐHTV, đang ở Bước 4 phân công Biên tập viên.",
      "assignedReviewers": [],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.khcn",
      "linkedProjectCode": "ĐHTV-AI-2026-01"
    },
    {
      "id": "8",
      "code": "MS-2025-021",
      "titleVi": "Nâng cao chất lượng lao động ngành dệt may Việt Nam trong hội nhập kinh tế quốc tế: Nghiên cứu trường hợp Công ty may Hồ Gươm",
      "titleEn": "Enhancing Labor Quality in Vietnam's Garment Industry under International Economic Integration: Case Study at Ho Guom Garment JSC",
      "authors": "TS. Nguyễn Huy Oanh, ThS. Trần Văn Minh",
      "correspondingAuthor": "TS. Nguyễn Huy Oanh",
      "affiliation": "Khoa Kinh tế, Trường Đại học Trưng Vương",
      "field": "Kinh tế & Quản trị nguồn nhân lực",
      "step": 4,
      "submittedDate": "2026-11-14",
      "daysInCurrentStep": 6,
      "similarityPercent": 9.0,
      "abstractVi": "Nghiên cứu gắn với đề tài ĐHTV-02/2025 (QĐ 648/QĐ-ĐHTV ngày 08/08/2025), đánh giá thực trạng tay nghề, năng suất và tiêu chuẩn lao động xanh tại Công ty may Hồ Gươm.",
      "keywords": [
        "Chất lượng lao động",
        "Dệt may",
        "Công ty may Hồ Gươm",
        "QĐ 648"
      ],
      "rawManuscriptText": "Bản thảo MS-2025-021 trích xuất từ kết quả đề tài ĐHTV-02/2025 theo QĐ 648/QĐ-ĐHTV. Tỷ lệ trùng lặp 9%, đang phân công Biên tập viên chuyên trách (Bước 4).",
      "assignedReviewers": [
        "TS. Hà Văn Tuấn (HV Chính trị Quốc gia HCM)"
      ],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "bgh",
      "linkedProjectCode": "ĐHTV-02/2025"
    },
    {
      "id": "7",
      "code": "MS-2026-025",
      "titleVi": "Khung pháp lý về bảo vệ dữ liệu cá nhân khi triển khai trợ lý AI trong cơ sở giáo dục đại học Việt Nam",
      "titleEn": "Legal Framework for Personal Data Protection in Deploying AI Assistants in Vietnamese Higher Education",
      "authors": "ThS. Nguyễn Thanh Nghị, TS. Bùi Đức Thịnh",
      "correspondingAuthor": "ThS. Nguyễn Thanh Nghị",
      "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
      "field": "Pháp luật & Công nghệ giáo dục",
      "step": 3,
      "submittedDate": "2026-11-27",
      "daysInCurrentStep": 3,
      "similarityPercent": 8.0,
      "abstractVi": "Phân tích yêu cầu tuân thủ Nghị định 13/2023/NĐ-CP và kỹ thuật che ẩn PII trước khi gửi dữ liệu sinh viên, giảng viên tới mô hình ngôn ngữ lớn.",
      "keywords": [
        "Bảo vệ dữ liệu cá nhân",
        "PII Guard",
        "Pháp lý AI",
        "Giáo dục đại học"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-025 đang ở Bước 3 (Kiểm tra trùng lặp: 8% đạt ngưỡng <= 20%), phân tích thực tiễn triển khai PII Guard trên hệ thống TVU ResearchHub.",
      "assignedReviewers": [],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.pi",
      "linkedProjectCode": "TVU-2026-01"
    },
    {
      "id": "6",
      "code": "MS-2026-023",
      "titleVi": "Thúc đẩy hoạt động nghiên cứu khoa học của học viên, sinh viên gắn với liêm chính học thuật theo QĐ 548/QĐ-ĐHTV",
      "titleEn": "Promoting Student Scientific Research with Academic Integrity under Decision 548/QD-DHTV",
      "authors": "ThS. Nguyễn Thanh Nghị, SV. Phạm Minh Anh",
      "correspondingAuthor": "ThS. Nguyễn Thanh Nghị",
      "affiliation": "Khoa Luật, Trường Đại học Trưng Vương",
      "field": "Giáo dục đại học & Liêm chính học thuật",
      "step": 1,
      "submittedDate": "2026-12-04",
      "daysInCurrentStep": 2,
      "similarityPercent": 12.0,
      "abstractVi": "Phân tích cơ chế khuyến khích, quyền sở hữu trí tuệ và quy trình xét giải thưởng NCKH học viên, sinh viên theo QĐ 548/QĐ-ĐHTV ngày 26/09/2024.",
      "keywords": [
        "NCKH sinh viên",
        "QĐ 548",
        "Sở hữu trí tuệ",
        "Liêm chính học thuật"
      ],
      "rawManuscriptText": "Bản thảo MS-2026-023 căn cứ QĐ 548/QĐ-ĐHTV (26/09/2024) về hoạt động NCKH của học viên, sinh viên. Đã đủ tiêu đề Việt/Anh, chờ sơ loại thể thức Bước 1.",
      "assignedReviewers": [],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "sandbox.pi",
      "linkedProjectCode": "ĐHTV-SV-01/2025"
    },
    {
      "id": "4",
      "code": "MS-2026-018",
      "titleVi": "Tối ưu hóa quy trình kiểm soát nội bộ tại doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc",
      "titleEn": "",
      "authors": "ThS. Hoàng Thị Mai, CN. Nguyễn Văn Long",
      "correspondingAuthor": "ThS. Hoàng Thị Mai",
      "affiliation": "Khoa Kinh tế - QTKD, Trường Đại học Trưng Vương",
      "field": "Kế toán & Kiểm toán",
      "step": 2,
      "submittedDate": "2026-11-30",
      "daysInCurrentStep": 5,
      "similarityPercent": 11.0,
      "abstractVi": "Nghiên cứu khảo sát thực trạng kiểm soát nội bộ theo khung COSO tại 45 doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc.",
      "keywords": [
        "Kiểm soát nội bộ",
        "Khung COSO",
        "Doanh nghiệp SME"
      ],
      "rawManuscriptText": "TIÊU ĐỀ (TIẾNG VIỆT): Tối ưu hóa quy trình kiểm soát nội bộ tại doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc\nTIÊU ĐỀ (TIẾNG ANH): [Chưa có trong bản thảo]\nTÁC GIẢ: ThS. Hoàng Thị Mai (Khoa Kinh tế - QTKD); CN. Nguyễn Văn Long\nTÓM TẮT: Khảo sát 45 doanh nghiệp SME theo khung COSO.\nABSTRACT: [Chưa bổ sung]\nTÀI LIỆU THAM KHẢO: [1] COSO (2013); [2] Thông tư 133/2016/TT-BTC (thiếu chuẩn APA).",
      "assignedReviewers": [],
      "syncedToProject": false,
      "lifecycleStatus": "ACTIVE",
      "lifecycleStatusLabel": "Đang xử lý",
      "reviewRound": 1,
      "ownerUsername": "lananh.tt"
    }
  ],
  "outputs": [
    {
      "id": "30",
      "lecturerName": "TS. Bùi Đức Thịnh",
      "lecturerCode": "GV-LUAT-009",
      "unit": "Khoa Luật",
      "title": "Sáng kiến số hóa ngân hàng câu hỏi trắc nghiệm học phần Pháp luật đại cương",
      "category": "Sáng kiến cải tiến kỹ thuật / Quản lý",
      "baseHours": 150.0,
      "totalAuthors": 2,
      "role": "Đồng tác giả",
      "convertedHours": 50.0,
      "year": 2026,
      "evidenceCode": "Chờ bổ sung biên bản nghiệm thu",
      "hemisSheet": "NV",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Yêu cầu bổ sung",
      "ownerUsername": "thinh.bd",
      "reviewNote": "Cần bổ sung biên bản nghiệm thu cấp Khoa và danh sách phân công tỷ lệ đóng góp tác giả."
    },
    {
      "id": "29",
      "lecturerName": "TS. Trần Thị Lan Anh",
      "lecturerCode": "GV-KT-008",
      "unit": "Khoa Kinh tế - QTKD",
      "title": "Sáng kiến áp dụng mô phỏng ERP trong giảng dạy thực hành quản trị chuỗi cung ứng",
      "category": "Sáng kiến cải tiến kỹ thuật / Quản lý",
      "baseHours": 150.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 100.0,
      "year": 2026,
      "evidenceCode": "Chờ bổ sung Quyết định công nhận sáng kiến",
      "hemisSheet": "NV",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Yêu cầu bổ sung",
      "ownerUsername": "lananh.tt",
      "reviewNote": "Vui lòng đính kèm bản scan Quyết định công nhận sáng kiến cấp Trường theo QĐ 287/QĐ-ĐHTV."
    },
    {
      "id": "28",
      "lecturerName": "ThS. Lê Hoàng Nam",
      "lecturerCode": "GV-CNTT-011",
      "unit": "Khoa Công nghệ Thông tin",
      "title": "Sáng kiến cải tiến công cụ kiểm tra trùng lặp đề cương và chuẩn hóa bảng kê CSV HEMIS",
      "category": "Sáng kiến cải tiến kỹ thuật / Quản lý",
      "baseHours": 150.0,
      "totalAuthors": 3,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 83.3,
      "year": 2024,
      "evidenceCode": "QĐ-SK-2024-11 · Công nhận cấp Trường",
      "hemisSheet": "NV",
      "sourceOrigin": "Hội đồng Sáng kiến ĐHTV",
      "status": "Đã thẩm định",
      "ownerUsername": "nam.lh"
    },
    {
      "id": "27",
      "lecturerName": "PGS.TS. Phạm Văn Hùng",
      "lecturerCode": "GV-QT-002",
      "unit": "Viện Nghiên cứu Quản trị",
      "title": "Đề tài TVU-2026-04: Đánh giá năng lực tự chủ tài chính các trường ĐH ngoài công lập",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 160.0,
      "year": 2026,
      "evidenceCode": "QĐ-NT-402/2026-04",
      "hemisSheet": "NV",
      "sourceOrigin": "Đề tài QĐ 402",
      "status": "Chờ thẩm định",
      "ownerUsername": "sandbox.khcn"
    },
    {
      "id": "26",
      "lecturerName": "TS. Nguyễn Thiện Nhân",
      "lecturerCode": "GV-KHCN-002",
      "unit": "Phòng KH,CN&ĐMST",
      "title": "Bộ tiêu chí đánh giá sản phẩm Cuộc thi Ứng dụng trí tuệ nhân tạo (AI) theo QĐ 754/QĐ-ĐHTV",
      "category": "Sáng kiến cải tiến kỹ thuật / Quản lý",
      "baseHours": 150.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 100.0,
      "year": 2026,
      "evidenceCode": "QĐ-754/QĐ-ĐHTV (05/10/2026)",
      "hemisSheet": "NV",
      "sourceOrigin": "Cuộc thi AI QĐ 754",
      "status": "Chờ thẩm định",
      "ownerUsername": "sandbox.khcn"
    },
    {
      "id": "25",
      "lecturerName": "PGS.TS. Ngô Quang Sơn",
      "lecturerCode": "GV-KHCN-001",
      "unit": "Phòng KH,CN&ĐMST",
      "title": "Đề tài TVU-2025-08: Chuyển đổi số quy trình quản lý đề tài KH&CN theo QĐ 402 & QĐ 287",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 160.0,
      "year": 2025,
      "evidenceCode": "QĐ-NT-402/2025-08",
      "hemisSheet": "NV",
      "sourceOrigin": "Đề tài QĐ 402",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.khcn"
    },
    {
      "id": "24",
      "lecturerName": "ThS. Nguyễn Thanh Nghị",
      "lecturerCode": "GV-LUAT-005",
      "unit": "Khoa Luật",
      "title": "Sáng kiến xây dựng bộ câu hỏi tình huống pháp lý số tích hợp AI kiểm tra trích dẫn",
      "category": "Sáng kiến cải tiến kỹ thuật / Quản lý",
      "baseHours": 150.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 100.0,
      "year": 2026,
      "evidenceCode": "SK-TVU-2026-04 · Cuộc thi AI QĐ 754",
      "hemisSheet": "NV",
      "sourceOrigin": "Cuộc thi AI QĐ 754",
      "status": "Chờ thẩm định",
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "23",
      "lecturerName": "ThS. Nguyễn Thanh Nghị",
      "lecturerCode": "GV-LUAT-005",
      "unit": "Khoa Luật",
      "title": "Đề tài TVU-2026-21: Phân tích rủi ro pháp lý P2P Lending và cơ chế thử nghiệm Sandbox",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 160.0,
      "year": 2026,
      "evidenceCode": "QĐ-NT-402/2026-21",
      "hemisSheet": "NV",
      "sourceOrigin": "Đề tài QĐ 402",
      "status": "Chờ thẩm định",
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "22",
      "lecturerName": "ThS. Nguyễn Thanh Nghị",
      "lecturerCode": "GV-LUAT-005",
      "unit": "Khoa Luật",
      "title": "Đề tài TVU-2025-09: Hoàn thiện pháp luật hợp đồng điện tử theo Luật Giao dịch điện tử 2023",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 160.0,
      "year": 2025,
      "evidenceCode": "QĐ-NT-402/2025-09",
      "hemisSheet": "NV",
      "sourceOrigin": "Đề tài QĐ 402",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "21",
      "lecturerName": "TS. Nguyễn Huy Oanh",
      "lecturerCode": "GV-BGH-001",
      "unit": "Khoa Kinh tế",
      "title": "Đề tài ĐHTV-03/2025: Phát triển nông nghiệp công nghệ cao tại Thành phố Hà Nội (QĐ 648/QĐ-ĐHTV)",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 3,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 133.3,
      "year": 2025,
      "evidenceCode": "QĐ-648/QĐ-ĐHTV (ĐHTV-03/2025)",
      "hemisSheet": "NV",
      "sourceOrigin": "Quyết định 648/QĐ-ĐHTV",
      "status": "Đã thẩm định",
      "ownerUsername": "bgh"
    },
    {
      "id": "20",
      "lecturerName": "TS. Nguyễn Huy Oanh",
      "lecturerCode": "GV-BGH-001",
      "unit": "Khoa Kinh tế",
      "title": "Đề tài ĐHTV-02/2025: Chất lượng lao động ngành dệt may tại Công ty may Hồ Gươm (QĐ 648/QĐ-ĐHTV)",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 160.0,
      "year": 2025,
      "evidenceCode": "QĐ-648/QĐ-ĐHTV (08/08/2025)",
      "hemisSheet": "NV",
      "sourceOrigin": "Quyết định 648/QĐ-ĐHTV",
      "status": "Đã thẩm định",
      "ownerUsername": "bgh"
    },
    {
      "id": "19",
      "lecturerName": "TS. Vũ Quốc Bảo",
      "lecturerCode": "GV-TCNH-014",
      "unit": "Khoa Tài chính - Ngân hàng",
      "title": "Đề tài TVU-2026-06: Mô hình dự báo rủi ro tín dụng doanh nghiệp SME bằng học máy",
      "category": "Đề tài KH&CN cấp Trường (Nghiệm thu)",
      "baseHours": 240.0,
      "totalAuthors": 3,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 133.3,
      "year": 2026,
      "evidenceCode": "QĐ-NT-402/2026-06",
      "hemisSheet": "NV",
      "sourceOrigin": "Đề tài QĐ 402",
      "status": "Đã thẩm định",
      "ownerUsername": "bao.vq"
    },
    {
      "id": "18",
      "lecturerName": "ThS. Đỗ Thu Hà",
      "lecturerCode": "GV-DD-003",
      "unit": "Khoa Điều dưỡng",
      "title": "Đánh giá năng lực giao tiếp lâm sàng song ngữ của sinh viên Điều dưỡng qua bài giảng SCORM",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 120.0,
      "year": 2026,
      "evidenceCode": "MS-2026-014 · Đã duyệt đăng Tập 12 Số 04",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Chờ thẩm định",
      "ownerUsername": "ha.dt"
    },
    {
      "id": "17",
      "lecturerName": "TS. Vũ Quốc Bảo",
      "lecturerCode": "GV-TCNH-014",
      "unit": "Khoa Tài chính - Ngân hàng",
      "title": "Green Credit Scoring Framework for Small and Medium Manufacturing Enterprises in Vietnam",
      "category": "Bài báo quốc tế (WoS/Scopus)",
      "baseHours": 600.0,
      "totalAuthors": 3,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 333.3,
      "year": 2026,
      "evidenceCode": "DOI: 10.1016/j.jclepro.2026.142110",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Chờ thẩm định",
      "ownerUsername": "bao.vq"
    },
    {
      "id": "16",
      "lecturerName": "TS. Nguyễn Huy Oanh",
      "lecturerCode": "GV-BGH-001",
      "unit": "Ban Giám hiệu",
      "title": "Quản trị nguồn nhân lực chất lượng cao ngành công nghiệp chế biến xuất khẩu trong bối cảnh ESG",
      "category": "Bài báo Tạp chí HĐGSNN (>= 0.75đ)",
      "baseHours": 300.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 200.0,
      "year": 2026,
      "evidenceCode": "ISSN 1859-428X · Tập 19, Số 02/2026",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Đã thẩm định",
      "ownerUsername": "bgh"
    },
    {
      "id": "15",
      "lecturerName": "TS. Bùi Đức Thịnh",
      "lecturerCode": "GV-LUAT-009",
      "unit": "Khoa Luật",
      "title": "Chuyên khảo Pháp luật Kinh tế số và trách nhiệm pháp lý của hệ thống tự động hóa",
      "category": "Sách chuyên khảo / Giáo trình",
      "baseHours": 450.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 300.0,
      "year": 2025,
      "evidenceCode": "ISBN: 978-604-381-775-2 · NXB Tư pháp",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Đã thẩm định",
      "ownerUsername": "thinh.bd"
    },
    {
      "id": "14",
      "lecturerName": "ThS. Đỗ Thu Hà",
      "lecturerCode": "GV-DD-003",
      "unit": "Khoa Điều dưỡng",
      "title": "Giáo trình Tiếng Anh chuyên ngành Điều dưỡng ứng dụng (Tái bản có bổ sung học liệu số)",
      "category": "Sách chuyên khảo / Giáo trình",
      "baseHours": 450.0,
      "totalAuthors": 3,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 250.0,
      "year": 2025,
      "evidenceCode": "ISBN: 978-604-398-412-5 · NXB Y học",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Hội đồng thẩm định Giáo trình",
      "status": "Đã thẩm định",
      "ownerUsername": "ha.dt"
    },
    {
      "id": "13",
      "lecturerName": "ThS. Lê Hoàng Nam",
      "lecturerCode": "GV-CNTT-011",
      "unit": "Khoa Công nghệ Thông tin",
      "title": "Lightweight Vision Transformers for Real-Time Crop Disease Classification in Edge Devices",
      "category": "Bài báo quốc tế (WoS/Scopus)",
      "baseHours": 600.0,
      "totalAuthors": 4,
      "role": "Đồng tác giả",
      "convertedHours": 100.0,
      "year": 2026,
      "evidenceCode": "DOI: 10.1109/ACCESS.2026.3389102",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Đã thẩm định",
      "ownerUsername": "nam.lh"
    },
    {
      "id": "12",
      "lecturerName": "TS. Nguyễn Thiện Nhân",
      "lecturerCode": "GV-KHCN-002",
      "unit": "Phòng KH,CN&ĐMST",
      "title": "Chuyển đổi số công tác quản lý đề tài khoa học cấp trường theo mô hình 07 giai đoạn chuẩn hóa",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 2,
      "role": "Đồng tác giả",
      "convertedHours": 60.0,
      "year": 2025,
      "evidenceCode": "DOI: 10.64223/tvu-j.2025.03.008",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Đồng tác giả Tạp chí ĐHTV",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.khcn"
    },
    {
      "id": "11",
      "lecturerName": "PGS.TS. Ngô Quang Sơn",
      "lecturerCode": "GV-KHCN-001",
      "unit": "Phòng KH,CN&ĐMST",
      "title": "Chuyển đổi số công tác quản lý đề tài khoa học cấp trường theo mô hình 07 giai đoạn chuẩn hóa",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 120.0,
      "year": 2025,
      "evidenceCode": "DOI: 10.64223/tvu-j.2025.03.008",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Liên thông Tạp chí (Chiều 2)",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.khcn"
    },
    {
      "id": "10",
      "lecturerName": "ThS. Nguyễn Thanh Nghị",
      "lecturerCode": "GV-LUAT-005",
      "unit": "Khoa Luật",
      "title": "Bảo vệ dữ liệu cá nhân trong triển khai mô hình ngôn ngữ lớn tại cơ sở giáo dục đại học",
      "category": "Bài báo Tạp chí HĐGSNN (>= 0.75đ)",
      "baseHours": 300.0,
      "totalAuthors": 3,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 166.7,
      "year": 2026,
      "evidenceCode": "Tạp chí Luật học · Chờ cấp số xuất bản",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Yêu cầu bổ sung",
      "ownerUsername": "sandbox.pi",
      "reviewNote": "Thiếu bản PDF mục lục tạp chí hoặc giấy xác nhận chấp nhận đăng có dấu đỏ."
    },
    {
      "id": "9",
      "lecturerName": "ThS. Nguyễn Thanh Nghị",
      "lecturerCode": "GV-LUAT-005",
      "unit": "Khoa Luật",
      "title": "Hướng dẫn sinh viên nghiên cứu khoa học gắn với liêm chính học thuật theo QĐ 548/QĐ-ĐHTV",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 2,
      "role": "Tác giả liên hệ",
      "convertedHours": 120.0,
      "year": 2026,
      "evidenceCode": "QĐ-548/QĐ-ĐHTV (26/09/2024)",
      "hemisSheet": "BBKH",
      "sourceOrigin": "NCKH Sinh viên QĐ 548",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "8",
      "lecturerName": "ThS. Nguyễn Thanh Nghị",
      "lecturerCode": "GV-LUAT-005",
      "unit": "Khoa Luật",
      "title": "Hoàn thiện quy định hợp đồng điện tử và chữ ký số trong giao dịch dân sự tại Việt Nam",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 120.0,
      "year": 2026,
      "evidenceCode": "DOI: 10.64223/tvu-j.2026.01.004",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Liên thông Tạp chí (Chiều 2)",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.pi"
    },
    {
      "id": "7",
      "lecturerName": "PGS.TS. Hoàng Minh Thảo",
      "lecturerCode": "GV-HDKH-001",
      "unit": "Hội đồng Khoa học & Đào tạo",
      "title": "Chuẩn hóa quy trình tuyển chọn và nghiệm thu đề tài KH&CN cấp trường theo QĐ 402 & QĐ 597",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 1,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 180.0,
      "year": 2025,
      "evidenceCode": "QĐ-597/QĐ-ĐHTV · Tạp chí KH ĐHTV",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Hội đồng tuyển chọn QĐ 597",
      "status": "Đã thẩm định",
      "ownerUsername": "sandbox.khcn"
    },
    {
      "id": "6",
      "lecturerName": "PGS.TS. Lê Hùng Sang",
      "lecturerCode": "GV-BGH-002",
      "unit": "Ban Giám hiệu",
      "title": "Tổ chức và hoạt động Nhóm nghiên cứu mạnh định hướng ứng dụng theo QĐ 430/QĐ-ĐHTV",
      "category": "Bài báo Tạp chí HĐGSNN (>= 0.75đ)",
      "baseHours": 300.0,
      "totalAuthors": 2,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 200.0,
      "year": 2025,
      "evidenceCode": "QĐ-430/QĐ-ĐHTV · Tạp chí HĐGSNN 0.75đ",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhóm NCM QĐ 430",
      "status": "Đã thẩm định",
      "ownerUsername": "bgh"
    },
    {
      "id": "5",
      "lecturerName": "TS. Trần Thị Lan Anh",
      "lecturerCode": "GV-KT-008",
      "unit": "Khoa Kinh tế - QTKD",
      "title": "Digital Traceability Adoption in Northern Vietnam Agro-Supply Chains",
      "category": "Bài báo quốc tế (WoS/Scopus)",
      "baseHours": 600.0,
      "totalAuthors": 3,
      "role": "Tác giả liên hệ",
      "convertedHours": 333.3,
      "year": 2026,
      "evidenceCode": "DOI: 10.1016/j.agsy.2026.103982",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Nhập trực tiếp",
      "status": "Đã thẩm định",
      "ownerUsername": "lananh.tt"
    },
    {
      "id": "4",
      "lecturerName": "TS. Vũ Quốc Bảo",
      "lecturerCode": "GV-TCNH-014",
      "unit": "Khoa Tài chính - Ngân hàng",
      "title": "Mô hình dự báo rủi ro tín dụng doanh nghiệp nhỏ và vừa bằng học máy",
      "category": "Bài báo Tạp chí KH ĐH Trưng Vương",
      "baseHours": 180.0,
      "totalAuthors": 1,
      "role": "Tác giả chính / Chủ nhiệm",
      "convertedHours": 180.0,
      "year": 2026,
      "evidenceCode": "DOI: 10.64223/tvu-j.2026.04.012",
      "hemisSheet": "BBKH",
      "sourceOrigin": "Liên thông Tạp chí (Chiều 2)",
      "status": "Đã thẩm định",
      "ownerUsername": "bao.vq"
    }
  ],
  "auditLogs": [
    {
      "id": "100",
      "timestamp": "2026-12-06 18:37",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-26",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2026. số 754.QĐ-ĐHTV ngày 5.10.26 Thể lệ Cuộc thi Ứng dụng trí tuệ nhận tạo (AI).pdf (5547893 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "02929899-819"
    },
    {
      "id": "99",
      "timestamp": "2026-12-06 18:37",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-20",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 648.QĐ-ĐHTV Vv giao nv nghiên cứu đề tài KH cấp Trường.pdf (4301416 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "9dc49034-a66"
    },
    {
      "id": "98",
      "timestamp": "2026-12-06 18:37",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-9",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 548.QĐ-ĐHTV Vv Ban hành QĐ về HĐ NCKH của học viên, sinh viên Trường ĐHTV.pdf (626732 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "457678d4-4f6"
    },
    {
      "id": "97",
      "timestamp": "2026-12-06 18:37",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-7",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 597.QĐ-ĐHTV Vv Thành lập HĐ tuyển chọn đề xuất đề tài NCKH.pdf (4918417 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "e370106d-5ec"
    },
    {
      "id": "96",
      "timestamp": "2026-12-06 18:37",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-6",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 430.QĐ_ĐHTV Vv Ban hành Quy định tc và hđ nhóm Nc tiềm năng & Nc mạnh.pdf (371064 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "b3c53795-ae5"
    },
    {
      "id": "95",
      "timestamp": "2026-12-06 18:37",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-4",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025. số 287.QĐ-ĐHTV Vv Quy định chế độ làm việc của Giảng viên.pdf (3699541 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "d99852f3-0f2"
    },
    {
      "id": "94",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-004",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025. số 287.QĐ-ĐHTV Vv Quy định chế độ làm việc của Giảng viên.pdf (3699541 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "480fe70b-a5d"
    },
    {
      "id": "93",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-029",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 597.QĐ-ĐHTV Vv Thành lập HĐ tuyển chọn đề xuất đề tài NCKH.pdf (4918417 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "0ca09e99-fb2"
    },
    {
      "id": "92",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2025-022",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 430.QĐ_ĐHTV Vv Ban hành Quy định tc và hđ nhóm Nc tiềm năng & Nc mạnh.pdf (371064 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "dbeb104e-99e"
    },
    {
      "id": "91",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-024",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2026. số 754.QĐ-ĐHTV ngày 5.10.26 Thể lệ Cuộc thi Ứng dụng trí tuệ nhận tạo (AI).pdf (5547893 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "06a559a5-78c"
    },
    {
      "id": "90",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-026",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 329.QĐ-ĐHTV - ban hành chức năng, nhiệm vụ và quyền hạn các đơn vị thuộc Trường Đại học Trưng Vương.pdf (9674401 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "7388e3ea-d2e"
    },
    {
      "id": "89",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2025-021",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 648.QĐ-ĐHTV Vv giao nv nghiên cứu đề tài KH cấp Trường.pdf (4301416 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "a3500631-062"
    },
    {
      "id": "88",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-023",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 548.QĐ-ĐHTV Vv Ban hành QĐ về HĐ NCKH của học viên, sinh viên Trường ĐHTV.pdf (626732 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "86293178-89f"
    },
    {
      "id": "87",
      "timestamp": "2026-12-06 18:37",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-018",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 402.QĐ-ĐHTV, Ban hành Quy định về quản lý đề tài khoa học và công nghệ cấp trường.pdf (7443438 bytes)",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "19211be3-d4e"
    },
    {
      "id": "86",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2025-09",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025. số 287.QĐ-ĐHTV Vv Quy định chế độ làm việc của Giảng viên.pdf (3699541 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "cd59dc35-146"
    },
    {
      "id": "85",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2025-08",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 402.QĐ-ĐHTV, Ban hành Quy định về quản lý đề tài khoa học và công nghệ cấp trường.pdf (7443438 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "29ab8302-ef3"
    },
    {
      "id": "84",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-09",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 548.QĐ-ĐHTV Vv Ban hành QĐ về HĐ NCKH của học viên, sinh viên Trường ĐHTV.pdf (626732 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "3bad5a2d-0c8"
    },
    {
      "id": "83",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-402-07/2025",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 597.QĐ-ĐHTV Vv Thành lập HĐ tuyển chọn đề xuất đề tài NCKH.pdf (4918417 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "85441a6b-074"
    },
    {
      "id": "82",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-402-07/2025",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 402.QĐ-ĐHTV, Ban hành Quy định về quản lý đề tài khoa học và công nghệ cấp trường.pdf (7443438 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "96e985e7-edf"
    },
    {
      "id": "81",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-02/2025",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 648.QĐ-ĐHTV Vv giao nv nghiên cứu đề tài KH cấp Trường.pdf (4301416 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "351c0f85-c03"
    },
    {
      "id": "80",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-AI-2026-01",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2026. số 754.QĐ-ĐHTV ngày 5.10.26 Thể lệ Cuộc thi Ứng dụng trí tuệ nhận tạo (AI).pdf (5547893 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "c4f9ce3b-c13"
    },
    {
      "id": "79",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-AI-2026-01",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 329.QĐ-ĐHTV - ban hành chức năng, nhiệm vụ và quyền hạn các đơn vị thuộc Trường Đại học Trưng Vương.pdf (9674401 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "ac8d3140-e91"
    },
    {
      "id": "78",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-03/2025",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 648.QĐ-ĐHTV Vv giao nv nghiên cứu đề tài KH cấp Trường.pdf (4301416 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "e18d37f3-460"
    },
    {
      "id": "77",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-NCM-01/2025",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 430.QĐ_ĐHTV Vv Ban hành Quy định tc và hđ nhóm Nc tiềm năng & Nc mạnh.pdf (371064 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "8a23a80a-863"
    },
    {
      "id": "76",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-02",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2025 số 597.QĐ-ĐHTV Vv Thành lập HĐ tuyển chọn đề xuất đề tài NCKH.pdf (4918417 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "ec1e6da7-0e9"
    },
    {
      "id": "75",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-SV-01/2025",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 548.QĐ-ĐHTV Vv Ban hành QĐ về HĐ NCKH của học viên, sinh viên Trường ĐHTV.pdf (626732 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "1895e0ea-cbc"
    },
    {
      "id": "74",
      "timestamp": "2026-12-06 18:37",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-01",
      "aiProposalSummary": "Tải lên tệp minh chứng gốc (LOCAL)",
      "humanAction": "2024. số 402.QĐ-ĐHTV, Ban hành Quy định về quản lý đề tài khoa học và công nghệ cấp trường.pdf (7443438 bytes)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "84910854-9a9"
    },
    {
      "id": "101",
      "timestamp": "2026-12-06 12:40",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-009",
      "aiProposalSummary": "Đề xuất đồng bộ DOI 10.64223/tvu-j.2026.04.012 về TVU-2026-06 và tạo dòng HEMIS BBKH",
      "humanAction": "Đã xác nhận đồng bộ 2 chiều và lưu trữ hồ sơ",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "seed-audit-001"
    },
    {
      "id": "102",
      "timestamp": "2026-12-06 06:40",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2025-008",
      "aiProposalSummary": "Đồng bộ DOI 10.64223/tvu-j.2025.03.008 về đề tài TVU-2025-08",
      "humanAction": "Đã cấp DOI Tập 11 Số 03 và ghi nhận 120h QĐ 287",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "seed-audit-002"
    },
    {
      "id": "103",
      "timestamp": "2026-12-06 00:40",
      "module": "Tạp chí 12 bước",
      "recordCode": "MS-2026-004",
      "aiProposalSummary": "Đồng bộ DOI 10.64223/tvu-j.2026.01.004 về đề tài TVU-2025-09 của ThS. Nguyễn Thanh Nghị",
      "humanAction": "Hoàn tất liên thông Chiều 2 và lưu trữ đề tài",
      "actor": "ThS. Đặng Thị Thanh Mai (Quản lý Tạp chí)",
      "requestId": "seed-audit-003"
    },
    {
      "id": "104",
      "timestamp": "2026-12-05 18:40",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-04",
      "aiProposalSummary": "Kiểm tra đủ 7/7 thành phần hồ sơ nghiệm thu cấp Trường",
      "humanAction": "Phê duyệt Nghiệm thu loại Xuất sắc (QĐ-NT-402/2026-04)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-004"
    },
    {
      "id": "105",
      "timestamp": "2026-12-05 12:40",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-02/2025",
      "aiProposalSummary": "Giao nhiệm vụ đề tài theo Quyết định số 648/QĐ-ĐHTV ngày 08/08/2025",
      "humanAction": "Đã ký hợp đồng triển khai 45 triệu đồng (Khoa Kinh tế)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-005"
    },
    {
      "id": "106",
      "timestamp": "2026-12-05 06:40",
      "module": "Đề tài QĐ 402",
      "recordCode": "ĐHTV-03/2025",
      "aiProposalSummary": "Giao nhiệm vụ đề tài theo Quyết định số 648/QĐ-ĐHTV ngày 08/08/2025",
      "humanAction": "Đã ban hành quyết định giao nhiệm vụ 42 triệu đồng",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-006"
    },
    {
      "id": "107",
      "timestamp": "2026-12-05 00:40",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-05",
      "aiProposalSummary": "Kích hoạt Liên thông Chiều 1 từ Đề tài Nghiệm thu sang Tòa soạn",
      "humanAction": "Tạo bản thảo MS-2026-014 tự động giữ nguyên metadata",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-007"
    },
    {
      "id": "108",
      "timestamp": "2026-12-04 18:40",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-09",
      "aiProposalSummary": "Thẩm định đề nghị gia hạn lần 1 của ThS. Nguyễn Thanh Nghị",
      "humanAction": "Từ chối gia hạn do chưa bổ sung báo cáo tiến độ 70%",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-008"
    },
    {
      "id": "109",
      "timestamp": "2026-12-04 12:40",
      "module": "Đề tài QĐ 402",
      "recordCode": "TVU-2026-16",
      "aiProposalSummary": "Kết luận Hội đồng tuyển chọn QĐ 597/QĐ-ĐHTV",
      "humanAction": "Đóng hồ sơ không đạt (62/100 điểm, trùng hệ thống ERP)",
      "actor": "TS. Nguyễn Huy Oanh (Ban Giám hiệu)",
      "requestId": "seed-audit-009"
    },
    {
      "id": "110",
      "timestamp": "2026-12-04 06:40",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-BBKH",
      "aiProposalSummary": "Thẩm định giờ chuẩn công bố quốc tế WoS/Scopus cho TS. Trần Thị Lan Anh",
      "humanAction": "Phê duyệt đạt 333.3 giờ (định mức 120 giờ/năm)",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-010"
    },
    {
      "id": "111",
      "timestamp": "2026-12-04 00:40",
      "module": "QĐ 287 & HEMIS",
      "recordCode": "QD287-NV",
      "aiProposalSummary": "Ghi nhận giờ chuẩn đề tài nghiệm thu ĐHTV-02/2025 & ĐHTV-03/2025",
      "humanAction": "Đã thẩm định đạt và đưa vào bảng kê HEMIS",
      "actor": "PGS.TS. Ngô Quang Sơn (Quản lý NCKH)",
      "requestId": "seed-audit-011"
    },
    {
      "id": "112",
      "timestamp": "2026-12-03 18:40",
      "module": "Quản trị hệ thống",
      "recordCode": "QĐ-329/754",
      "aiProposalSummary": "Nạp bộ 08 văn bản quy định chính thức TVU (QĐ 329, 402, 430, 548, 597, 648, 287, 754)",
      "humanAction": "Hoàn tất lưu trữ minh chứng gốc trên hệ thống production",
      "actor": "TS. Nguyễn Huy Oanh (Ban Giám hiệu)",
      "requestId": "seed-audit-012"
    }
  ],
  "aiRuns": [
    {
      "id": "13",
      "taskType": "journal_triage",
      "promptVersion": "2.2-v1",
      "actorUsername": "tapchi",
      "providerMode": "openai-compatible",
      "modelId": "cx/gpt-6-luna(xhigh)",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 27040,
      "createdAt": "2026-12-06T11:40:50.776148Z",
      "targetRecordCode": "MS-2026-018",
      "requestId": "36634a68-e11"
    },
    {
      "id": "12",
      "taskType": "qd402_review",
      "promptVersion": "2.1-v1",
      "actorUsername": "khcn",
      "providerMode": "openai-compatible",
      "modelId": "cx/gpt-6-luna(xhigh)",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 27554,
      "createdAt": "2026-12-06T11:40:23.645452Z",
      "targetRecordCode": "TVU-2026-01",
      "requestId": "c506c71e-214"
    },
    {
      "id": "11",
      "taskType": "qd287_hemis",
      "promptVersion": "2.3-v1",
      "actorUsername": "gv",
      "providerMode": "openai-compatible",
      "modelId": "cx/gpt-6-luna(xhigh)",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 27087,
      "createdAt": "2026-12-06T11:39:56.051159Z",
      "targetRecordCode": "QD287-HEMIS",
      "requestId": "99e2759d-ed5"
    },
    {
      "id": "10",
      "taskType": "qd287_hemis",
      "promptVersion": "2.3-v1",
      "actorUsername": "khcn",
      "providerMode": "openai-compatible",
      "modelId": "cx/gpt-6-luna(xhigh)",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 45486,
      "createdAt": "2026-12-06T11:39:28.931231Z",
      "targetRecordCode": "QD287-HEMIS",
      "requestId": "16628121-743"
    },
    {
      "id": "9",
      "taskType": "exec_dashboard",
      "promptVersion": "2.4-v1",
      "actorUsername": "bgh",
      "providerMode": "openai-compatible",
      "modelId": "cx/gpt-6-luna(xhigh)",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 49693,
      "createdAt": "2026-12-06T11:38:43.335068Z",
      "targetRecordCode": "EXEC-DASHBOARD",
      "requestId": "8fe2341a-8bc"
    },
    {
      "id": "14",
      "taskType": "qd402_review",
      "promptVersion": "2.1-v1",
      "actorUsername": "khcn",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 1,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 1990,
      "createdAt": "2026-12-06T06:40:50.794662Z",
      "targetRecordCode": "ĐHTV-SV-01/2025",
      "requestId": "seed-run-001"
    },
    {
      "id": "15",
      "taskType": "qd402_review",
      "promptVersion": "2.1-v1",
      "actorUsername": "khcn",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 2,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2130,
      "createdAt": "2026-12-06T01:40:51.012289Z",
      "targetRecordCode": "ĐHTV-NCM-01/2025",
      "requestId": "seed-run-002"
    },
    {
      "id": "16",
      "taskType": "journal_triage",
      "promptVersion": "2.2-v1",
      "actorUsername": "tapchi",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 1,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2270,
      "createdAt": "2026-12-05T20:40:51.215181Z",
      "targetRecordCode": "MS-2026-023",
      "requestId": "seed-run-003"
    },
    {
      "id": "17",
      "taskType": "journal_triage",
      "promptVersion": "2.2-v1",
      "actorUsername": "tapchi",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2410,
      "createdAt": "2026-12-05T15:40:51.418683Z",
      "targetRecordCode": "MS-2026-025",
      "requestId": "seed-run-004"
    },
    {
      "id": "18",
      "taskType": "qd402_review",
      "promptVersion": "2.1-v1",
      "actorUsername": "khcn",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2550,
      "createdAt": "2026-12-05T10:40:51.614882Z",
      "targetRecordCode": "TVU-2026-04",
      "requestId": "seed-run-005"
    },
    {
      "id": "19",
      "taskType": "qd402_review",
      "promptVersion": "2.1-v1",
      "actorUsername": "thien.nk",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 1,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2690,
      "createdAt": "2026-12-05T05:40:51.815956Z",
      "targetRecordCode": "ĐHTV-402-07/2025",
      "requestId": "seed-run-006"
    },
    {
      "id": "20",
      "taskType": "journal_triage",
      "promptVersion": "2.2-v1",
      "actorUsername": "tapchi",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2830,
      "createdAt": "2026-12-05T00:40:52.019191Z",
      "targetRecordCode": "MS-2026-009",
      "requestId": "seed-run-007"
    },
    {
      "id": "21",
      "taskType": "journal_triage",
      "promptVersion": "2.2-v1",
      "actorUsername": "tapchi",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 2970,
      "createdAt": "2026-12-04T19:40:52.216924Z",
      "targetRecordCode": "MS-2025-022",
      "requestId": "seed-run-008"
    },
    {
      "id": "22",
      "taskType": "qd402_review",
      "promptVersion": "2.1-v1",
      "actorUsername": "khcn",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 3110,
      "createdAt": "2026-12-04T14:40:52.418519Z",
      "targetRecordCode": "TVU-2026-16",
      "requestId": "seed-run-009"
    },
    {
      "id": "23",
      "taskType": "journal_triage",
      "promptVersion": "2.2-v1",
      "actorUsername": "tapchi",
      "providerMode": "live-gateway",
      "modelId": "gpt-6-luna",
      "piiMaskedCount": 0,
      "promptInjectionDetected": false,
      "status": "SUCCESS",
      "latencyMs": 3250,
      "createdAt": "2026-12-04T09:40:52.615923Z",
      "targetRecordCode": "MS-2026-019",
      "requestId": "seed-run-010"
    }
  ],
  "aiProposals": [
    {
      "id": "6",
      "aiRunId": "13",
      "proposalType": "JOURNAL_TRIAGE_NOTE",
      "targetModule": "JOURNAL",
      "targetId": "4",
      "targetCode": "MS-2026-018",
      "summary": "Bản thảo còn thiếu tiêu đề tiếng Anh, abstract và chuẩn hóa tài liệu tham khảo. Có thể cân nhắc phản biện độc lập ngoài Trường Đại học Trưng Vương; chưa đủ thông tin để kết luận về chất lượng khoa học hoặc quyết định tiếp nhận.",
      "payloadJson": "{\"dry_run\":true,\"note\":\"Bản thảo còn thiếu tiêu đề tiếng Anh, abstract và chuẩn hóa tài liệu tham khảo. Có thể cân nhắc phản biện độc lập ngoài Trường Đại học Trưng Vương; chưa đủ thông tin để kết luận về chất lượng khoa học hoặc quyết định tiếp nhận.\",\"extractedData\":{\"task\":\"journal_triage\",\"promptVersion\":\"2.2-v1\",\"titleVietnamese\":\"Tối ưu hóa quy trình kiểm soát nội bộ tại doanh nghiệp sản xuất vừa và nhỏ khu vực phía Bắc\",\"titleEnglish\":\"Chưa có trong bản thảo\",\"authors\":[{\"name\":\"ThS. Hoàng Thị Mai\",\"affiliation\":\"Khoa Kinh tế - QTKD\"},{\"name\":\"CN. Nguyễn Văn Long\",\"affiliation\":\"Không tìm thấy trong hồ sơ\"}],\"abstractVietnamese\":\"Khảo sát 45 doanh nghiệp SME theo khung COSO.\",\"abstractEnglish\":\"Chưa bổ sung\",\"references\":[\"COSO (2013)\",\"Thông tư 133/2016/TT-BTC\"],\"referenceStyleIssue\":\"Tài liệu tham khảo được ghi nhận là thiếu chuẩn APA.\",\"reviewerCandidates\":[{\"name\":\"PGS.TS. Lê Văn Hưng\",\"affiliation\":\"Đại học Kinh tế Quốc dân - Viện Kế toán - Kiểm toán\",\"coi\":\"NONE\",\"status\":\"Ứng viên có thể cân nhắc; cần xác minh chuyên môn phù hợp và tình trạng sẵn sàng.\"},{\"name\":\"TS. Nguyễn Thu Thủy\",\"affiliation\":\"Học viện Tài chính - Khoa Kế toán\",\"coi\":\"NONE\",\"status\":\"Ứng viên có thể cân nhắc; cần xác minh chuyên môn phù hợp và tình trạng sẵn sàng.\"}],\"coiFlags\":[{\"name\":\"TS. Trần Thị Lan Anh\",\"coi\":\"HIGH_WARNING\",\"reason\":\"Cùng đơn vị công tác (Khoa Kinh tế - QTKD).\"},{\"names\":[\"PGS.TS. Lê Hùng Sang\",\"PGS.TS. Hoàng Minh Thảo\",\"PGS.TS. An Như Hải\",\"TS. Nguyễn Thiện Nhân\"],\"coi\":\"MEDIUM_NOTE\",\"reason\":\"Cùng trường ĐH Trưng Vương; dữ liệu khuyến nghị ưu tiên phản biện độc lập ngoài trường.\"}],\"decision\":\"Không tìm thấy trong hồ sơ\"}}",
      "status": "PENDING",
      "createdBy": "tapchi",
      "createdAt": "2026-12-06T11:40:50.786347Z"
    },
    {
      "id": "5",
      "aiRunId": "12",
      "proposalType": "REQUEST_REVISION_TMP04",
      "targetModule": "QD402",
      "targetId": "7",
      "targetCode": "TVU-2026-01",
      "summary": "Hồ sơ có nội dung cần làm rõ về sản phẩm dự kiến và các tài liệu còn thiếu. Đây là nhận xét dự thảo, không phải quyết định phê duyệt hoặc loại hồ sơ.",
      "payloadJson": "{\"dry_run\":true,\"note\":\"Hồ sơ có nội dung cần làm rõ về sản phẩm dự kiến và các tài liệu còn thiếu. Đây là nhận xét dự thảo, không phải quyết định phê duyệt hoặc loại hồ sơ.\",\"extractedData\":{\"loai_ho_so\":\"Đăng ký đề tài KH&CN cấp trường (QĐ 402)\",\"don_dang_ky\":{\"trang_thai\":\"Đã ký\",\"chu_nhiem\":\"ThS. Nguyễn Thanh Nghị\",\"don_vi\":\"Khoa Luật\"},\"tong_kinh_phi_vnd\":48000000,\"muc_tieu_san_pham\":{\"muc_tieu_trong_thuyet_minh\":\"Xuất bản 02 bài Scopus Q2\",\"san_pham_du_kien\":\"01 bài Tạp chí trường\",\"nhan_xet\":\"Thông tin về sản phẩm cần được làm rõ.\"},\"ly_lich_khoa_hoc\":{\"trang_thai\":\"Chưa có xác nhận của Trưởng Khoa Luật\"},\"du_toan_kinh_phi\":{\"chi_thue_chuyen_gia_vnd\":32000000,\"tinh_trang\":\"Gộp chung, chưa tách định mức\"},\"bien_ban_hop_khoa\":\"Số 12/BB-KL\",\"cam_ket_khong_trung_lap_dao_van\":\"Chưa đính kèm\",\"minh_chung_san_pham_tien_de\":\"Chưa bổ sung\",\"can_cu_dinh_muc_kinh_phi\":\"Không tìm thấy trong hồ sơ\"}}",
      "status": "PENDING",
      "createdBy": "khcn",
      "createdAt": "2026-12-06T11:40:23.652089Z"
    },
    {
      "id": "7",
      "aiRunId": "14",
      "proposalType": "REQUEST_REVISION_TMP04",
      "targetModule": "QD402",
      "targetId": "8",
      "targetCode": "ĐHTV-SV-01/2025",
      "summary": "Đề xuất yêu cầu Khoa Luật bổ sung dấu đỏ Biên bản xét duyệt cho đề tài NCKH sinh viên ĐHTV-SV-01/2025.",
      "payloadJson": "{\"note\": \"Đề xuất yêu cầu Khoa Luật bổ sung dấu đỏ Biên bản xét duyệt cho đề tài NCKH sinh viên ĐHTV-SV-01/2025.\", \"extractedData\": {\"missingItems\": [\"Biên bản xét duyệt cấp Khoa (thiếu dấu)\"], \"recommendation\": \"REQUEST_REVISION_TMP04\"}}",
      "status": "PENDING",
      "createdBy": "khcn",
      "createdAt": "2026-12-06T06:40:50.794662Z"
    },
    {
      "id": "8",
      "aiRunId": "15",
      "proposalType": "REQUEST_REVISION_TMP04",
      "targetModule": "QD402",
      "targetId": "13",
      "targetCode": "ĐHTV-NCM-01/2025",
      "summary": "Đề xuất làm rõ định mức chi hỗ trợ công bố quốc tế (85 triệu) theo QĐ 430/QĐ-ĐHTV trước phiên Hội đồng.",
      "payloadJson": "{\"note\": \"Đề xuất làm rõ định mức chi hỗ trợ công bố quốc tế (85 triệu) theo QĐ 430/QĐ-ĐHTV trước phiên Hội đồng.\", \"extractedData\": {\"missingItems\": [\"Tách mục dự toán hỗ trợ công bố QĐ 430\"], \"recommendation\": \"CLARIFY_BUDGET\"}}",
      "status": "PENDING",
      "createdBy": "khcn",
      "createdAt": "2026-12-06T01:40:51.012289Z"
    },
    {
      "id": "9",
      "aiRunId": "16",
      "proposalType": "JOURNAL_TRIAGE_NOTE",
      "targetModule": "JOURNAL",
      "targetId": "6",
      "targetCode": "MS-2026-023",
      "summary": "Đề xuất duyệt qua Bước 1 -> Bước 2 cho MS-2026-023 và mời phản biện kín ngoài trường (đã kiểm COI sạch).",
      "payloadJson": "{\"note\": \"Đề xuất duyệt qua Bước 1 -> Bước 2 cho MS-2026-023 và mời phản biện kín ngoài trường (đã kiểm COI sạch).\", \"extractedData\": {\"suggestedNextStep\": 2, \"coiClean\": true}}",
      "status": "PENDING",
      "createdBy": "tapchi",
      "createdAt": "2026-12-05T20:40:51.215181Z"
    },
    {
      "id": "10",
      "aiRunId": "17",
      "proposalType": "JOURNAL_TRIAGE_NOTE",
      "targetModule": "JOURNAL",
      "targetId": "7",
      "targetCode": "MS-2026-025",
      "summary": "Đề xuất chuyển MS-2026-025 sang Bước 4 phân công BTV và mời 02 phản biện ngoài trường về Pháp lý AI.",
      "payloadJson": "{\"note\": \"Đề xuất chuyển MS-2026-025 sang Bước 4 phân công BTV và mời 02 phản biện ngoài trường về Pháp lý AI.\", \"extractedData\": {\"suggestedNextStep\": 4, \"coiClean\": true}}",
      "status": "PENDING",
      "createdBy": "tapchi",
      "createdAt": "2026-12-05T15:40:51.418683Z"
    },
    {
      "id": "11",
      "aiRunId": "18",
      "proposalType": "QD402_STAGE_CHECK",
      "targetModule": "QD402",
      "targetId": "26",
      "targetCode": "TVU-2026-04",
      "summary": "Kiểm tra đủ 7/7 thành phần hồ sơ nghiệm thu TVU-2026-04, đủ điều kiện mở Liên thông Chiều 1.",
      "payloadJson": "{\"note\": \"Kiểm tra đủ 7/7 thành phần hồ sơ nghiệm thu TVU-2026-04, đủ điều kiện mở Liên thông Chiều 1.\", \"extractedData\": {\"readyForSync\": true}}",
      "status": "CONFIRMED",
      "createdBy": "khcn",
      "createdAt": "2026-12-05T10:40:51.614882Z",
      "decidedBy": "khcn",
      "decidedAt": "2026-12-05T12:40:51.714532Z",
      "decisionNote": "Đã đối chiếu biên bản Hội đồng nghiệm thu và xác nhận đạt loại Xuất sắc."
    },
    {
      "id": "12",
      "aiRunId": "19",
      "proposalType": "QD402_STAGE_CHECK",
      "targetModule": "QD402",
      "targetId": "27",
      "targetCode": "ĐHTV-402-07/2025",
      "summary": "Xác nhận hồ sơ ĐHTV-402-07/2025 đầy đủ phụ lục biểu mẫu QĐ 402 và sổ tay Hội đồng QĐ 597.",
      "payloadJson": "{\"note\": \"Xác nhận hồ sơ ĐHTV-402-07/2025 đầy đủ phụ lục biểu mẫu QĐ 402 và sổ tay Hội đồng QĐ 597.\", \"extractedData\": {\"readyForAcceptance\": true}}",
      "status": "CONFIRMED",
      "createdBy": "thien.nk",
      "createdAt": "2026-12-05T05:40:51.815956Z",
      "decidedBy": "khcn",
      "decidedAt": "2026-12-05T07:40:51.916974Z",
      "decisionNote": "Phòng KHCN-ĐMST đã phê duyệt áp dụng và chuyển nghiệm thu cấp Trường."
    },
    {
      "id": "13",
      "aiRunId": "20",
      "proposalType": "JOURNAL_DOI_SYNC",
      "targetModule": "JOURNAL",
      "targetId": "18",
      "targetCode": "MS-2026-009",
      "summary": "Đề xuất đồng bộ mã DOI 10.64223/tvu-j.2026.04.012 về Đề tài TVU-2026-06 và tạo dòng HEMIS BBKH.",
      "payloadJson": "{\"note\": \"Đề xuất đồng bộ mã DOI 10.64223/tvu-j.2026.04.012 về Đề tài TVU-2026-06 và tạo dòng HEMIS BBKH.\", \"extractedData\": {\"doiValid\": true}}",
      "status": "CONFIRMED",
      "createdBy": "tapchi",
      "createdAt": "2026-12-05T00:40:52.019191Z",
      "decidedBy": "tapchi",
      "decidedAt": "2026-12-05T02:40:52.119008Z",
      "decisionNote": "Tòa soạn đã xác nhận xuất bản Tập 12 Số 04 và đồng bộ Chiều 2 thành công."
    },
    {
      "id": "14",
      "aiRunId": "21",
      "proposalType": "JOURNAL_TRIAGE_NOTE",
      "targetModule": "JOURNAL",
      "targetId": "15",
      "targetCode": "MS-2025-022",
      "summary": "Đề xuất chấp nhận bản giải trình chỉnh sửa Vòng 2 của MS-2025-022 và chuyển Bước 9 thẩm định sau sửa.",
      "payloadJson": "{\"note\": \"Đề xuất chấp nhận bản giải trình chỉnh sửa Vòng 2 của MS-2025-022 và chuyển Bước 9 thẩm định sau sửa.\", \"extractedData\": {\"recommendation\": \"ACCEPT\"}}",
      "status": "CONFIRMED",
      "createdBy": "tapchi",
      "createdAt": "2026-12-04T19:40:52.216924Z",
      "decidedBy": "tapchi",
      "decidedAt": "2026-12-04T21:40:52.317297Z",
      "decisionNote": "Đã kiểm tra đủ nội dung đối chiếu QĐ 430 với NĐ 109/2022/NĐ-CP."
    },
    {
      "id": "15",
      "aiRunId": "22",
      "proposalType": "REQUEST_REVISION_TMP04",
      "targetModule": "QD402",
      "targetId": "16",
      "targetCode": "TVU-2026-16",
      "summary": "Đề xuất yêu cầu chỉnh sửa thuyết minh TVU-2026-16 để giữ lại vòng Xét duyệt.",
      "payloadJson": "{\"note\": \"Đề xuất yêu cầu chỉnh sửa thuyết minh TVU-2026-16 để giữ lại vòng Xét duyệt.\", \"extractedData\": {\"overlapDetected\": true}}",
      "status": "REJECTED",
      "createdBy": "khcn",
      "createdAt": "2026-12-04T14:40:52.418519Z",
      "decidedBy": "khcn",
      "decidedAt": "2026-12-04T16:40:52.517201Z",
      "decisionNote": "Từ chối đề xuất chỉnh sửa: Hội đồng QĐ 597 đã biểu quyết không thông qua (62/100 điểm)."
    },
    {
      "id": "16",
      "aiRunId": "23",
      "proposalType": "JOURNAL_TRIAGE_NOTE",
      "targetModule": "JOURNAL",
      "targetId": "21",
      "targetCode": "MS-2026-019",
      "summary": "Gợi ý cho phép tác giả MS-2026-019 sửa lại phần tổng quan trước khi kiểm tra trùng lặp lại.",
      "payloadJson": "{\"note\": \"Gợi ý cho phép tác giả MS-2026-019 sửa lại phần tổng quan trước khi kiểm tra trùng lặp lại.\", \"extractedData\": {\"similarityPercent\": 38}}",
      "status": "REJECTED",
      "createdBy": "tapchi",
      "createdAt": "2026-12-04T09:40:52.615923Z",
      "decidedBy": "tapchi",
      "decidedAt": "2026-12-04T11:40:52.714004Z",
      "decisionNote": "Từ chối đề xuất: tỷ lệ trùng lặp 38% vi phạm nghiêm trọng ngưỡng 20%, đóng hồ sơ từ chối đăng."
    }
  ]
};

export function createSandboxProdSeed(): SandboxProdSeed {
  return JSON.parse(JSON.stringify(RAW_SEED)) as SandboxProdSeed;
}
