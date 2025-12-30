# PHÂN TÍCH TÍNH NĂNG: ĐỐI CHIẾU TÀI SẢN THIẾU VỚI TÀI SẢN THỪA

## 📋 TÓM TẮT VẤN ĐỀ

Hiện tại khi quét kiểm kê một khu vực:

- **Tài sản thiếu**: Tài sản thuộc khu vực của phiếu nhưng chưa được kiểm kê (vì đã được di chuyển đến khu vực khác)
- **Tài sản thừa**: Tài sản được quét ở khu vực khác nhưng không thuộc phiếu đó (được lưu trong `ExtraScanned`)

**Yêu cầu**: Tìm và đối chiếu tài sản thiếu của phiếu này với tài sản thừa của các phiếu khác để hoàn thiện kiểm kê.

---

## 🔍 PHÂN TÍCH HIỆN TRẠNG HỆ THỐNG

### Cấu trúc dữ liệu hiện tại:

1. **InventorySheet** (Phiếu kiểm kê)

   - `areas`: Danh sách khu vực
   - `departments`: Danh sách bộ phận
   - `factoryShortName`: Mã nhà máy

2. **Asset** (Tài sản)

   - `assetCode`: Mã tài sản (MTS) - **Mã định danh chính**
   - `epc`: EPC code - **Mã định danh phụ**
   - `area`: Khu vực hiện tại
   - `departmentCode`: Mã bộ phận
   - `factoryShortName`: Mã nhà máy

3. **InventoryCheck** (Trạng thái kiểm kê)

   - `sheetId` + `assetId`: Liên kết tài sản với phiếu
   - `checked`: true/false (đã kiểm kê hay chưa)

4. **ExtraScanned** (Quét thừa)
   - `sheetId`: Phiếu nào quét được
   - `assetId`: Tài sản nào được quét
   - `epc`: EPC được quét

### Logic hiện tại:

- Khi quét, hệ thống kiểm tra:
  - Nếu `asset.area` hoặc `asset.departmentCode` thuộc `sheet.areas`/`sheet.departments` → Lưu vào `InventoryCheck`
  - Nếu KHÔNG thuộc → Lưu vào `ExtraScanned` (quét thừa)

---

## ✅ GIẢI PHÁP ĐỀ XUẤT

### 1. Backend API Endpoints

#### 1.1. GET `/api/inventory-sheets/:sheetId/missing-assets`

**Mục đích**: Lấy danh sách tài sản thiếu của phiếu (thuộc phiếu nhưng chưa được kiểm kê)

**Logic**:

```javascript
1. Lấy sheet theo sheetId
2. Tìm tất cả assets thuộc sheet (theo areas/departments)
3. Lấy danh sách assetIds đã checked trong InventoryCheck (checked = true)
4. Loại trừ → Còn lại là missing assets
```

**Response**:

```json
{
  "missingAssets": [
    {
      "_id": "...",
      "assetCode": "MTS-001",
      "assetName": "Máy tính",
      "area": "YSL101-中仓区",
      "departmentCode": "YS11",
      "epc": "EPC123"
    }
  ],
  "totalMissing": 10
}
```

#### 1.2. GET `/api/inventory-sheets/:sheetId/missing-matches`

**Mục đích**: Tìm tài sản thừa từ các phiếu khác có thể khớp với tài sản thiếu của phiếu này

**Logic**:

```javascript
1. Lấy missing assets của sheet hiện tại
2. Lấy danh sách ExtraScanned từ TẤT CẢ các phiếu khác (không phải sheetId này)
3. Match theo:
   - assetCode (ưu tiên cao nhất)
   - hoặc epc (nếu assetCode không khớp)
4. Nhóm kết quả theo phiếu nguồn (sheet nào có tài sản thừa này)
```

**Query Parameters**:

- `page`, `limit`: Phân trang
- `factory`: Lọc theo nhà máy (chỉ tìm trong phiếu cùng nhà máy)

**Response**:

```json
{
  "matches": [
    {
      "missingAsset": {
        "_id": "...",
        "assetCode": "MTS-001",
        "assetName": "Máy tính",
        "area": "YSL101-中仓区" // Khu vực gốc (trong phiếu này)
      },
      "foundInSheets": [
        {
          "sheetId": "...",
          "sheetCode": "KK-2025-002",
          "sheetName": "Phiếu kiểm kê khu vực 2",
          "extraScanned": {
            "_id": "...",
            "assetId": "...",
            "assetCode": "MTS-001", // Khớp!
            "assetName": "Máy tính",
            "area": "YSM105-报废仓", // Khu vực hiện tại (đã di chuyển)
            "scannedAt": "2025-01-15T10:30:00Z",
            "scannedBy": "user123"
          },
          "matchType": "assetCode" // hoặc "epc"
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 25,
    "totalPages": 1
  }
}
```

#### 1.3. POST `/api/inventory-sheets/:sheetId/confirm-match`

**Mục đích**: Xác nhận và chuyển tài sản từ phiếu khác về phiếu hiện tại

**Body**:

```json
{
  "missingAssetId": "...",
  "sourceSheetId": "...",
  "sourceExtraScannedId": "..."
}
```

**Logic**:

```javascript
1. Tạo InventoryCheck cho missingAsset trong sheet hiện tại (checked = true)
2. Xóa ExtraScanned từ sourceSheet
3. (Optional) Ghi audit log
```

**Response**:

```json
{
  "success": true,
  "message": "Đã chuyển tài sản thành công",
  "check": {
    /* InventoryCheck object */
  }
}
```

---

### 2. Frontend Features

#### 2.1. Thêm tab/section mới trong SheetDetail.jsx

**Vị trí**: Sau tab "Tài sản trong phiếu" và "Tài sản ngoài phiếu"

**Tên tab**: "Đối chiếu tài sản thiếu"

**Giao diện**:

```
┌─────────────────────────────────────────────────────────┐
│  [Tài sản trong phiếu] [Tài sản ngoài phiếu] [Đối chiếu thiếu] │
└─────────────────────────────────────────────────────────┘

Tổng số tài sản thiếu: 25

┌──────────────────────────────────────────────────────────────┐
│ Tài sản thiếu              │ Tìm thấy ở phiếu khác          │
├────────────────────────────┼────────────────────────────────┤
│ MTS-001                    │ KK-2025-002 (YSM105-报废仓)    │
│ Máy tính                   │ [Xác nhận]                     │
│ Khu vực gốc: YSL101-中仓区 │ Quét bởi: user123              │
│                            │ Thời gian: 15/01/2025 10:30    │
├────────────────────────────┼────────────────────────────────┤
│ MTS-002                    │ KK-2025-003 (YSL102-成品区)    │
│ Máy in                     │ [Xác nhận]                     │
│                            │                                │
├────────────────────────────┼────────────────────────────────┤
│ MTS-003                    │ (Không tìm thấy)               │
│ Bàn ghế                    │                                │
└────────────────────────────┴────────────────────────────────┘
```

#### 2.2. Component: MissingAssetsMatch.jsx

**Chức năng**:

- Load danh sách missing assets
- Load danh sách matches
- Hiển thị dạng bảng hoặc card
- Button "Xác nhận" để chuyển tài sản
- Lọc theo factory (nếu muốn)
- Search theo assetCode/assetName

**State**:

```javascript
const [missingAssets, setMissingAssets] = useState([]);
const [matches, setMatches] = useState([]);
const [loading, setLoading] = useState(false);
const [factoryFilter, setFactoryFilter] = useState(sheet.factoryShortName);
```

**Functions**:

- `loadMissingMatches()`: Gọi API `/missing-matches`
- `handleConfirmMatch(match)`: Gọi API `/confirm-match`
- `handleRefresh()`: Reload lại danh sách

---

## 🔧 CHI TIẾT TRIỂN KHAI

### Backend Implementation

#### File: `kiemke-backend/src/controllers/inventorySheet.controller.js`

**Thêm các hàm mới**:

1. `getMissingAssets(req, res)`
2. `getMissingMatches(req, res)`
3. `confirmMatch(req, res)`

#### File: `kiemke-backend/src/routes/inventorySheet.routes.js`

**Thêm routes**:

```javascript
router.get(
  "/:sheetId/missing-assets",
  inventorySheetController.getMissingAssets
);
router.get(
  "/:sheetId/missing-matches",
  inventorySheetController.getMissingMatches
);
router.post("/:sheetId/confirm-match", inventorySheetController.confirmMatch);
```

### Frontend Implementation

#### File: `asset-inventory-frontend/src/services/inventoryService.js`

**Thêm các service methods**:

```javascript
getMissingAssets: async (sheetId) => { ... },
getMissingMatches: async (sheetId, params) => { ... },
confirmMatch: async (sheetId, matchData) => { ... }
```

#### File: `asset-inventory-frontend/src/pages/SheetDetail.jsx`

**Thêm**:

- Tab mới "Đối chiếu tài sản thiếu"
- State cho missing assets matches
- Component MissingAssetsMatch hoặc inline component

---

## 📊 VÍ DỤ USE CASE

### Tình huống:

1. **Phiếu A** (KK-2025-001): Kiểm kê khu vực "YSL101-中仓区"

   - Tổng tài sản: 100
   - Đã kiểm kê: 75
   - **Thiếu: 25** (đã di chuyển sang khu vực khác)

2. **Phiếu B** (KK-2025-002): Kiểm kê khu vực "YSM105-报废仓"

   - Quét được 10 tài sản không thuộc khu vực này (ExtraScanned)
   - Trong đó có 8 tài sản thuộc khu vực "YSL101-中仓区" (của Phiếu A)

3. **Phiếu C** (KK-2025-003): Kiểm kê khu vực "YSL102-成品区"
   - Quét được 5 tài sản không thuộc khu vực này
   - Trong đó có 3 tài sản thuộc khu vực "YSL101-中仓区" (của Phiếu A)

### Kết quả:

- Hệ thống tìm thấy 11 tài sản từ Phiếu A có thể khớp với tài sản thừa ở Phiếu B và C
- User xác nhận match → Tài sản được đánh dấu "đã kiểm kê" trong Phiếu A
- Phiếu A: Đã kiểm kê: 86/100 (tăng từ 75)
- Phiếu B, C: Giảm số lượng ExtraScanned tương ứng

---

## ⚠️ LƯU Ý VÀ RÀNG BUỘC

1. **Matching Logic**:

   - Ưu tiên match theo `assetCode` (chính xác 100%)
   - Nếu không có assetCode, match theo `epc`
   - Chỉ match trong cùng `factoryShortName` (có thể cấu hình)

2. **Quyền truy cập**:

   - Chỉ user có quyền xem phiếu mới được xem missing matches
   - Chỉ user có quyền kiểm kê mới được confirm match

3. **Xử lý trường hợp đặc biệt**:

   - Nếu 1 tài sản thiếu match với nhiều tài sản thừa ở các phiếu khác → Hiển thị tất cả, user chọn
   - Nếu 1 tài sản thừa match với nhiều tài sản thiếu → Hiển thị cảnh báo

4. **Performance**:

   - Cần index trên `assetCode`, `epc` trong Asset collection
   - Cần index trên `sheetId`, `assetId` trong ExtraScanned collection
   - Có thể cache kết quả trong một khoảng thời gian ngắn

5. **Audit Log**:
   - Ghi log khi confirm match
   - Lưu thông tin: tài sản nào, từ phiếu nào, sang phiếu nào

---

## ✅ KẾT LUẬN

**Tính năng này HOÀN TOÀN KHẢ THI** và sẽ giúp:

- ✅ Giảm thiểu thiếu sót trong kiểm kê
- ✅ Tự động hóa việc đối chiếu tài sản di chuyển
- ✅ Tiết kiệm thời gian kiểm kê
- ✅ Tăng độ chính xác của báo cáo

**Thời gian ước tính triển khai**:

- Backend: 4-6 giờ
- Frontend: 6-8 giờ
- Testing: 2-3 giờ
- **Tổng: ~12-17 giờ làm việc**
