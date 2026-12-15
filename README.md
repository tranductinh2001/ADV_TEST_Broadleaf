# Demo Thực Nghiệm: 2 Website Clone Giao Diện Y Đúc (Không Pattern vs Có Design Pattern)

Dự án web thu nhỏ này minh họa trực diện sự khác biệt hành vi giữa **Code-First (Không Design Pattern)** và **Kiến trúc theo Design Pattern (mô phỏng Broadleaf Commerce CE commit `0ffc1de`)** thông qua **hai website có giao diện Cửa hàng & Quản trị giống hệt nhau 100%**.

## 1. Ba cổng chạy đồng thời (1 lệnh duy nhất)
Khi chạy `run_demo.bat` hoặc `node server.js`:
- **Trang Đối Chiếu Song Song + 6 Bài Test:** `http://127.0.0.1:3456` (nhúng cạnh nhau cả 2 web kèm bảng điều khiển chạy đồng thời).
- **Web A — Phiên bản Không Design Pattern (độc lập):** `http://127.0.0.1:3451`
- **Web B — Phiên bản Có Design Pattern (độc lập):** `http://127.0.0.1:3452`

## 2. 6 Bài Test theo từng đặc tính Design Pattern
1. **Test 1 — Strategy (`ShippingStrategy`):** Cắm thêm gói ship mới (`Flat 15k`) bằng cấu hình → Web A báo lỗi vì thiếu nhánh `if/else`, Web B chạy ngay với 0 dòng mã lõi sửa.
2. **Test 2 — Proxy + Chain (`ExtensionManager`):** Gắn plugin `FlashSaleBonusHandler` bên ngoài + bật `HANDLED_STOP` → Web A bỏ sót plugin, Web B gọi qua `$Proxy` theo `priority`.
3. **Test 3 — Chain + Command Rollback (`SequenceProcessor`):** Giả lập lỗi ở bước Trừ kho sau khi đã trừ ví & chốt thuế → Web A bị treo trạng thái (`CAPTURED` / `COMMITTED`), Web B tự động rollback ngược LIFO về sạch (`VOIDED` / `REVERTED`).
4. **Test 4 — Template Method + Observer (`EventBus`):** Đặt hàng với `en-US / USD` và mail chậm 350ms → Web A bị rò rỉ ngữ cảnh luồng; Web B dùng `final` + `try/finally` khôi phục sạch về `vi-VN / VND`, đồng thời phơi bày độ trễ đồng bộ khi thiếu `TaskExecutor`.
5. **Test 5 — Visitor (`MetadataVisitor`):** Mở Admin sinh truy vấn cho `AdornedTargetCollectionMetadata` → Web A rơi vào nhánh `else` sai kiểu; Web B dùng Double Dispatch `accept(visitor)` chuẩn xác.
6. **Test 6 — Builder + Prototype (`FieldData.Builder` + `Restriction.clone()`):** Tạo Rule Field và chạy song song 2 bộ lọc (`Giá > 3tr` & `Tên "ThinkPad"`) → Web A đảo nhầm tham số vị trí & dùng chung biến filter làm nhiễu kết quả; Web B tách biệt hoàn toàn, kèm kiểm chứng nhược điểm `build()` thiếu validate giống Broadleaf thật.

## 3. Chạy kiểm thử tự động
```powershell
cd "D:\Thạc sĩ\ADV\SourceCode\demo"
node --test test/demo.test.js
```
