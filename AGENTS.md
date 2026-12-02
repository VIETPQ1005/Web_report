# PHONG VŨ // ACCY Workspace — Cấu trúc 2 Dự án Dùng chung `data/`

## 1. Phân tách 2 Thư mục Dự án
- **`Web_report/`** (`https://github.com/VIETPQ1005/Web_report.git` — Local `http://localhost:8080`):
  - Chứa toàn bộ Dashboard Báo cáo Sales, Tồn kho Inventory, Bad Stock, Tra cứu 360° SKU/SN, Target, So sánh năm, Monthly, Region/Channel, Brand/Segment.
- **`Web_checkprice/`** (`https://github.com/VIETPQ1005/Web_checkprice.git` — Local `http://localhost:8081`):
  - Chứa toàn bộ giao diện & công cụ **So sánh Giá Đối thủ (`OCGN` & `LOA`)**, **Bảng Thông Số & Đánh Giá SP mới NCC (`NH11-01-04 PK Kết Nối`)**, và **toàn bộ các Agent quét giá / deepsearch** (`scripts/scrape_*.py`, `scripts/enrich_pv_backlinks.py`, `scripts/build_pkkn_specs.py`, `.agents/skills/tgdd-price-hunter/`).
- **`data/` (`D:\Project_AI\Website\data`):** Thư mục dữ liệu Excel gốc & cache dùng chung cho cả 2 dự án.

## 2. Quy trình Cập nhật Data Mới cho `Web_report` (Hạn chế Deploy tốn Token Netlify)
- Khi người dùng báo **"Cập nhật Data"**:
  1. Chạy `python Web_report/scripts/build_data.py` để cập nhật dữ liệu mới cho Local (`http://localhost:8080`).
  2. Chạy `python Web_report/scripts/generate_excel_templates.py` để cập nhật file **`D:\Project_AI\Website\update data\update_data.xlsx`**.
  3. Người dùng tự lấy `update_data.xlsx` upload trực tiếp qua nút **Update Data → Insert File `update_data.xlsx`** trên giao diện Web Netlify (đồng bộ qua Netlify Blobs).
  4. **KHÔNG tự ý `git push` lên `Web_report` hay chạy deploy Netlify** khi chỉ cập nhật số liệu.

## 3. Quy chuẩn Nghiệp vụ & UI/UX
- **Gộp `NH03` vào `NH93` trên tất cả báo cáo** (`NH11`, `NH06`, `NH93`; chỉ ẩn `NH07`, `NH10`).
- **Khóa Cache Lịch sử Sales:** Giữ nguyên `FROZEN_SALES_END_ROW = 407593` trong `data/.sales_frozen_cache.json.gz`.
- **Hỗ trợ `Ctrl + Click` đa lựa chọn** & tương phản rõ trên cả **Dark Mode & Light Mode** (`body.theme-light`).
