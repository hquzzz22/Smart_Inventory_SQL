# DANH SÁCH TÍNH NĂNG CHƯA ĐƯỢC TRIỂN KHAI

Dựa trên yêu cầu hệ thống quản lý kho hàng, dưới đây là danh sách các tính năng chưa được triển khai hoặc chưa hoàn thiện:

## 1. KIỂM KÊ (STOCK TAKING) - CHƯA HOÀN THIỆN

**Trạng thái hiện tại:**
- ✅ Backend: Model, Controller, Routes đã có đầy đủ
- ❌ Frontend: Chỉ có trang danh sách, chưa có:
  - Form tạo phiếu kiểm kê mới
  - Form chỉnh sửa phiếu kiểm kê
  - Xem chi tiết phiếu kiểm kê
  - Duyệt/Phê duyệt phiếu kiểm kê
  - Xử lý chênh lệch tồn kho

**Yêu cầu:**
- Thủ kho phải tiến hành kiểm kê định kỳ
- Đối chiếu giữa tồn kho thực tế và tồn kho theo chứng từ
- Phát hiện và xử lý sai lệch

---

## 2. BÁO CÁO TỒN KHO ĐỊNH KỲ - CHƯA HOÀN THIỆN

**Trạng thái hiện tại:**
- ✅ Backend: Đã có API `/reports/inventory` với filter theo kho và thời gian
- ✅ Backend: Đã có export Excel
- ❌ Frontend: Chỉ có trang danh sách, chưa có:
  - Form tạo báo cáo với filter:
    - Loại báo cáo: Ngày/Tuần/Tháng/Quý/Năm
    - Chọn kho (hoặc tất cả)
    - Chọn kỳ báo cáo
  - Xem chi tiết báo cáo
  - Export báo cáo Excel từ frontend
  - Lưu lịch sử báo cáo

**Yêu cầu:**
- Báo cáo định kỳ (ngày, tuần, tháng, quý, năm)
- Bao gồm: Tồn đầu kỳ, Tổng nhập, Tổng xuất, Tồn cuối kỳ
- Gửi ban lãnh đạo

---

## 3. KIỂM TRA CHẤT LƯỢNG HÀNG HÓA - CHƯA ĐẦY ĐỦ

**Trạng thái hiện tại:**
- ✅ Đã có `factoryInspection` cho kho thành phẩm nhập từ phân xưởng
- ❌ Chưa có kiểm tra chất lượng khi nhập từ nhà cung cấp

**Yêu cầu:**
- Khi hàng được giao đến từ nhà cung cấp, người quản lý kho phối hợp kiểm tra chất lượng
- Cần thêm fields vào GoodsReceipt:
  - `qualityInspection`: Boolean (đã kiểm tra chất lượng)
  - `qualityInspector`: String (người kiểm tra)
  - `qualityInspectionDate`: Date (ngày kiểm tra)
  - `qualityResult`: String (kết quả kiểm tra: PASS/FAIL)
  - `qualityNote`: String (ghi chú về chất lượng)

---

## 4. CẢNH BÁO TỰ ĐỘNG KHI TỒN KHO THẤP/CAO - CHƯA CÓ

**Trạng thái hiện tại:**
- ✅ Dashboard có hiển thị số lượng sản phẩm tồn kho thấp
- ❌ Chưa có hệ thống cảnh báo tự động:
  - Thông báo khi tồn kho ≤ minStock
  - Thông báo khi tồn kho ≥ maxStock
  - Notification/Alert real-time
  - Email/SMS cảnh báo

**Yêu cầu:**
- Mức dự trữ tối thiểu: nếu tồn kho thấp hơn → cảnh báo
- Mức dự trữ tối đa: nếu tồn kho vượt quá → cảnh báo

---

## 5. LẬP KẾ HOẠCH ĐẶT HÀNG TỰ ĐỘNG - CHƯA CÓ

**Trạng thái hiện tại:**
- ✅ Đã có tính năng tạo đơn đặt hàng thủ công
- ❌ Chưa có tính năng đề xuất/tự động lập kế hoạch đặt hàng

**Yêu cầu:**
- Khi tồn kho ≤ minStock → đề xuất đặt hàng
- Tính toán số lượng cần đặt để đạt mức tồn kho an toàn
- Tạo đơn đặt hàng từ đề xuất

---

## 6. BÁO CÁO ĐỊNH KỲ TỰ ĐỘNG - CHƯA CÓ

**Trạng thái hiện tại:**
- ✅ Đã có API tạo báo cáo thủ công
- ❌ Chưa có tính năng tự động:
  - Lập lịch gửi báo cáo (cron job)
  - Gửi email báo cáo tự động
  - Lưu lịch sử báo cáo đã gửi

**Yêu cầu:**
- Định kỳ tự động lập và gửi báo cáo cho ban lãnh đạo
- Có thể cấu hình lịch gửi báo cáo

---

## 7. IN PHIẾU NHẬP/XUẤT NHIỀU LIÊN - CHƯA CÓ

**Trạng thái hiện tại:**
- ✅ Đã có form tạo phiếu nhập/xuất
- ❌ Chưa có tính năng in/export PDF:
  - In phiếu nhập (4 liên: kho, kế toán, nhà cung cấp, thủ kho)
  - In phiếu xuất/hóa đơn (4 liên: kho, kế toán, đại lý, thủ kho)
  - Export PDF với format chuyên nghiệp

**Yêu cầu:**
- Mỗi phiếu nhập/xuất có nhiều liên
- In được từng liên riêng biệt
- Format in đẹp, chuyên nghiệp

---

## 8. QUẢN LÝ THANH TOÁN CHO ĐẠI LÝ - CHƯA HOÀN THIỆN

**Trạng thái hiện tại:**
- ✅ Đã có `paymentStatus`, `paidAmount`, `paymentDate` trong GoodsIssue
- ✅ Đã có `discount`, `discountAmount` cho chiết khấu
- ❌ Chưa có giao diện quản lý thanh toán:
  - Danh sách công nợ đại lý
  - Cập nhật thanh toán
  - Lịch sử thanh toán
  - Báo cáo công nợ

**Yêu cầu:**
- Theo dõi công nợ đại lý
- Cập nhật thanh toán từng phần hoặc toàn bộ
- Báo cáo công nợ theo đại lý

---

## 9. ĐỐI CHIẾU TỒN KHO TỰ ĐỘNG - CHƯA CÓ

**Trạng thái hiện tại:**
- ✅ Đã có StockTaking để kiểm kê thủ công
- ❌ Chưa có tính năng tự động:
  - So sánh tồn kho thực tế vs tồn kho theo chứng từ
  - Báo cáo sai lệch tự động
  - Đề xuất điều chỉnh

**Yêu cầu:**
- Đối chiếu giữa tồn kho thực tế và tồn kho theo chứng từ
- Phát hiện sai lệch và báo cáo

---

## 10. QUẢN LÝ HỢP ĐỒNG ĐẠI LÝ - CHƯA HOÀN THIỆN

**Trạng thái hiện tại:**
- ✅ Đã có `contractNumber`, `contractDate` trong Agent model
- ❌ Chưa có giao diện:
  - Xem danh sách hợp đồng
  - Chi tiết hợp đồng
  - Quản lý hợp đồng (thêm/sửa/xóa)
  - Cảnh báo hợp đồng sắp hết hạn

**Yêu cầu:**
- Lưu trữ hồ sơ đại lý: tên, địa chỉ, số hợp đồng, ngày ký, người đại diện, CMND/CCCD
- Quản lý hợp đồng đại lý

---

## 11. QUẢN LÝ LỆNH SẢN XUẤT - CHƯA HOÀN THIỆN

**Trạng thái hiện tại:**
- ✅ Đã có `productionOrder`, `productionOrderDate` trong GoodsIssue
- ❌ Chưa có module quản lý lệnh sản xuất:
  - Tạo lệnh sản xuất
  - Danh sách lệnh sản xuất
  - Liên kết lệnh sản xuất với phiếu xuất

**Yêu cầu:**
- Đối với kho nguyên liệu và nhiên liệu: xuất kho theo lệnh sản xuất của ban giám đốc
- Cần module quản lý lệnh sản xuất riêng

---

## 12. QUẢN LÝ LỆNH BÁN HÀNG - CHƯA HOÀN THIỆN

**Trạng thái hiện tại:**
- ✅ Đã có `salesOrder`, `salesOrderDate` trong GoodsIssue
- ❌ Chưa có module quản lý lệnh bán hàng:
  - Tạo lệnh bán hàng
  - Danh sách lệnh bán hàng
  - Liên kết lệnh bán hàng với phiếu xuất

**Yêu cầu:**
- Đối với kho thành phẩm: xuất kho theo lệnh của phòng kinh doanh
- Cần module quản lý lệnh bán hàng riêng

---

## TÓM TẮT ƯU TIÊN

### **Ưu tiên cao (Cần thiết cho hoạt động cơ bản):**
1. ✅ Kiểm kê - Hoàn thiện frontend
2. ✅ Báo cáo tồn kho - Hoàn thiện frontend với filter
3. ✅ Kiểm tra chất lượng - Thêm cho nhập từ nhà cung cấp
4. ✅ In phiếu nhập/xuất - Export PDF

### **Ưu tiên trung bình (Nâng cao hiệu quả):**
5. Cảnh báo tự động tồn kho
6. Lập kế hoạch đặt hàng tự động
7. Quản lý thanh toán đại lý

### **Ưu tiên thấp (Tối ưu hóa):**
8. Báo cáo định kỳ tự động
9. Đối chiếu tồn kho tự động
10. Quản lý hợp đồng đại lý chi tiết
11. Quản lý lệnh sản xuất/bán hàng
