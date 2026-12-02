# PHONG VŨ // ACCY BI Command Dashboard (`Web_report`) — Workspace Rules

## 1. Quy trình Cập nhật Data Mới (Tiết kiệm Token Netlify)
- **Dữ liệu gốc dùng chung:** Toàn bộ Excel đầu vào & cache lịch sử `data/.sales_frozen_cache.json.gz` nằm tại **`D:\Project_AI\Website\data\`**.
- **Khi người dùng báo "Cập nhật Data":**
  1. Chạy `python Web_report/scripts/build_data.py` để cập nhật dữ liệu mới cho **Local (`http://localhost:8080`)**.
  2. Chạy `python Web_report/scripts/generate_excel_templates.py` để tạo/cập nhật file **`D:\Project_AI\Website\update data\update_data.xlsx`**.
  3. Người dùng sẽ tự lấy file `update_data.xlsx` này bấm **Update Data → Insert File `update_data.xlsx`** trực tiếp trên giao diện Web Netlify (đồng bộ qua Netlify Blobs `/api/report-data`), **KHÔNG tự động push GitHub / redeploy Netlify** để tránh tốn Token/Credit Netlify (trừ khi người dùng yêu cầu sửa code giao diện và xác nhận push).
- **Chạy Local:** Từ `D:\Project_AI\Website\Web_report`:
  ```powershell
  python scripts/local_server.py 8080
  ```
- **Chống Cache trình duyệt:** Khi cập nhật `Web_report/public/app.js` hoặc `styles.css`, tăng `?v=...` trong `Web_report/public/index.html`.

## 2. Quy tắc Nghiệp vụ & Dữ liệu Ngành hàng (ACCY)
- **Gộp `NH03` vào `NH93` trên tất cả báo cáo:** `NH03` chuyển dịch sang `NH93` từ Tháng 03/2026 (`NH93 - Linh kiện sửa chữa`). 3 Ngành hàng hiển thị chính là **`NH11`**, **`NH06`**, **`NH93`**. Chỉ ẩn `NH07` và `NH10`.
- **Báo cáo Target & Tỷ trọng (`Proport %`):** Kế hoạch chuẩn `NH06`: 15.777 Tr; `NH11`: 132.421 Tr; `NH93`: 17.668 Tr; `Total`: 165.866 Tr VND.
- **Khóa Cache Lịch sử Sales:** Giữ nguyên `FROZEN_SALES_END_ROW = 407593` trong `D:\Project_AI\Website\data\.sales_frozen_cache.json.gz`.

## 3. Quy chuẩn Giao diện & Trải nghiệm (UI/UX)
- **Hỗ trợ `Ctrl + Click` đa lựa chọn** trên tất cả bộ lọc & bảng/biểu đồ.
- **Tương phản 2 chế độ Dark Mode & Light Mode** (`body.theme-light`).
- *(Lưu ý: Các tính năng So sánh giá, Thông số PK kết nối và toàn bộ Agent quét giá đã tách sang dự án **`Web_checkprice`**).*
