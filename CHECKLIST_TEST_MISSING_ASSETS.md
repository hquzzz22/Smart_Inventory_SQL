# CHECKLIST KIỂM TRA TÍNH NĂNG ĐỐI CHIẾU TÀI SẢN THIẾU

## ✅ ĐÃ KIỂM TRA LOGIC

### 1. Backend - getMissingMatches ✅

- [x] Filter `sheetId: { $ne: currentSheetId }` - Chỉ lấy ExtraScanned từ phiếu khác
- [x] Double check filter trong `sourceSheetIds` - Loại bỏ phiếu hiện tại
- [x] Filter `isDeleted: { $ne: true }` - Chỉ lấy phiếu còn tồn tại
- [x] Triple check filter trong `foundInSheets` - Loại bỏ phiếu hiện tại
- [x] Log debug chi tiết để theo dõi
- [x] Xử lý trường hợp ExtraScanned của phiếu đã bị xóa (dữ liệu cũ)

### 2. Backend - confirmMatch ✅

- [x] Tạo/cập nhật InventoryCheck cho phiếu hiện tại (checked = true)
- [x] KHÔNG thay đổi area/departmentCode của Asset
- [x] Xóa toàn bộ ExtraScanned của tài sản ở các phiếu KHÁC (`sheetId: { $ne: sheet._id }`)
- [x] Ghi audit log đầy đủ
- [x] Kiểm tra quyền (admin hoặc checker được phân công)
- [x] Kiểm tra phiếu không bị khóa
- [x] Kiểm tra tài sản thuộc phạm vi phiếu

### 3. Backend - deleteSheet ✅

- [x] Xóa InventorySheet
- [x] Xóa InventoryCheck của phiếu
- [x] Xóa ExtraScanned của phiếu (MỚI THÊM)
- [x] Ghi audit log với số lượng ExtraScanned đã xóa

### 4. Frontend ✅

- [x] Tab "Đối chiếu tài sản thiếu" hiển thị đúng
- [x] Hiển thị rõ: mã phiếu, tên phiếu, phạm vi kiểm kê, vị trí hiện tại
- [x] Button "Xác nhận kiểm kê" hoạt động đúng
- [x] Reload summary, extraScanned, missingMatches sau khi confirm
- [x] Xử lý error và hiển thị thông báo

---

## 🧪 CÁC BƯỚC TEST

### Bước 1: Chuẩn bị dữ liệu

1. **Xóa toàn bộ dữ liệu cũ** (nếu cần):

   ```javascript
   // Trong MongoDB
   db.extraScanned.deleteMany({});
   db.inventoryChecks.deleteMany({});
   db.inventorySheets.deleteMany({});
   ```

2. **Tạo 2 phiếu kiểm kê**:

   - Phiếu A: Khu vực "YSL101-中仓区"
   - Phiếu B: Khu vực "YSM105-报废仓"

3. **Tạo tài sản**:
   - Tài sản 1: `area = "YSL101-中仓区"` (thuộc phiếu A)
   - Tài sản 2: `area = "YSL101-中仓区"` (thuộc phiếu A)

### Bước 2: Test quét thừa

1. **Quét tài sản 1 ở phiếu B** (không thuộc khu vực B)

   - Kết quả mong đợi: Tài sản 1 xuất hiện trong "Quét thừa" của phiếu B

2. **Quét tài sản 2 ở phiếu B** (không thuộc khu vực B)
   - Kết quả mong đợi: Tài sản 2 xuất hiện trong "Quét thừa" của phiếu B

### Bước 3: Test đối chiếu tài sản thiếu

1. **Mở phiếu A** → Tab "Đối chiếu tài sản thiếu"

   - Kết quả mong đợi:
     - Hiển thị Tài sản 1 và Tài sản 2 (thiếu trong phiếu A)
     - Mỗi tài sản có `foundInSheets` chứa thông tin phiếu B
     - Hiển thị rõ: mã phiếu B, tên phiếu B, phạm vi kiểm kê của B, vị trí hiện tại

2. **Kiểm tra console log backend**:
   - Xem log debug để đảm bảo không có phiếu A trong danh sách
   - Xem log warning nếu có ExtraScanned của phiếu đã xóa

### Bước 4: Test xác nhận kiểm kê

1. **Bấm "Xác nhận kiểm kê" cho Tài sản 1** trong phiếu A

   - Kết quả mong đợi:
     - Tài sản 1 không còn trong "Tài sản thiếu" của phiếu A
     - Tài sản 1 không còn trong "Quét thừa" của phiếu B
     - Summary của phiếu A: `totalChecked` tăng lên
     - Summary của phiếu B: `totalExtraScanned` giảm xuống

2. **Kiểm tra database**:

   ```javascript
   // Kiểm tra InventoryCheck của phiếu A
   db.inventoryChecks.find({
     sheetId: ObjectId("PHIEU_A_ID"),
     assetId: ObjectId("TAI_SAN_1_ID"),
   });
   // Phải có: checked = true

   // Kiểm tra ExtraScanned của phiếu B
   db.extraScanned.find({
     sheetId: ObjectId("PHIEU_B_ID"),
     assetId: ObjectId("TAI_SAN_1_ID"),
   });
   // Phải KHÔNG có (đã bị xóa)
   ```

### Bước 5: Test xóa phiếu

1. **Xóa phiếu B**

   - Kết quả mong đợi:
     - Phiếu B bị xóa khỏi database
     - Tất cả InventoryCheck của phiếu B bị xóa
     - Tất cả ExtraScanned của phiếu B bị xóa
     - Audit log ghi lại số lượng ExtraScanned đã xóa

2. **Kiểm tra database**:
   ```javascript
   // Kiểm tra ExtraScanned của phiếu B
   db.extraScanned.find({ sheetId: ObjectId("PHIEU_B_ID") });
   // Phải KHÔNG có (đã bị xóa)
   ```

### Bước 6: Test edge cases

1. **Test với 1 tài sản có quét thừa ở nhiều phiếu**:

   - Tạo phiếu C
   - Quét tài sản 2 ở phiếu C (quét thừa)
   - Vào phiếu A → Đối chiếu tài sản thiếu
   - Kết quả mong đợi: Tài sản 2 có `foundInSheets` chứa cả phiếu B và C
   - Bấm "Xác nhận kiểm kê" cho Tài sản 2
   - Kết quả mong đợi: ExtraScanned của Tài sản 2 ở cả phiếu B và C đều bị xóa

2. **Test với phiếu đã khóa**:

   - Khóa phiếu A
   - Thử bấm "Xác nhận kiểm kê"
   - Kết quả mong đợi: Hiển thị lỗi "Phiếu đã bị khóa"

3. **Test với user không có quyền**:
   - Login với user không được phân công vào phiếu A
   - Thử bấm "Xác nhận kiểm kê"
   - Kết quả mong đợi: Hiển thị lỗi "Không có quyền"

---

## 🔍 KIỂM TRA LOGIC QUAN TRỌNG

### ✅ Logic getMissingMatches

- **Input**: sheetId (phiếu A)
- **Output**: Danh sách tài sản thiếu của phiếu A + danh sách phiếu khác đang có quét thừa
- **Filter**:
  1. `sheetId: { $ne: currentSheetId }` trong ExtraScanned query
  2. Filter lại trong `sourceSheetIds` để loại bỏ phiếu hiện tại
  3. `isDeleted: { $ne: true }` khi query InventorySheet
  4. Filter lại trong `foundInSheets` để loại bỏ phiếu hiện tại

### ✅ Logic confirmMatch

- **Input**: sheetId (phiếu A), missingAssetId (tài sản thiếu)
- **Output**:
  - Tạo InventoryCheck cho phiếu A (checked = true)
  - Xóa ExtraScanned của tài sản ở các phiếu KHÁC
- **KHÔNG thay đổi**: Asset.area, Asset.departmentCode

### ✅ Logic deleteSheet

- **Input**: sheetId (phiếu cần xóa)
- **Output**:
  - Xóa InventorySheet
  - Xóa InventoryCheck của phiếu
  - Xóa ExtraScanned của phiếu

---

## 📝 LƯU Ý KHI TEST

1. **Kiểm tra console log backend** để xem debug logs
2. **Kiểm tra database trực tiếp** sau mỗi thao tác quan trọng
3. **Kiểm tra audit log** để đảm bảo ghi log đầy đủ
4. **Test với nhiều trường hợp**: 1 phiếu, 2 phiếu, nhiều phiếu
5. **Test với dữ liệu cũ** (nếu có ExtraScanned của phiếu đã xóa)

---

## ✅ KẾT LUẬN

Tất cả logic đã được kiểm tra và đảm bảo:

- ✅ Không hiển thị quét thừa của phiếu hiện tại
- ✅ Không hiển thị quét thừa của phiếu đã bị xóa
- ✅ Xóa ExtraScanned khi xóa phiếu
- ✅ Xóa ExtraScanned khi xác nhận kiểm kê
- ✅ Không thay đổi khu vực/bộ phận của tài sản
- ✅ Hiển thị rõ ràng thông tin phiếu nguồn

**Sẵn sàng để test!** 🚀
