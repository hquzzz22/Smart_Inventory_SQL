# BÁO CÁO CƠ SỞ DỮ LIỆU

## HỆ THỐNG QUẢN LÝ KHO THÔNG MINH (SMART INVENTORY)

---

## 1. TỔNG QUAN HỆ THỐNG

### 1.1. Mục đích

Hệ thống quản lý kho thông minh được xây dựng để quản lý toàn bộ quy trình kho hàng, bao gồm:

- Quản lý kho hàng và sản phẩm
- Quản lý nhập/xuất kho
- Quản lý đơn đặt hàng
- Kiểm kê kho
- Báo cáo tồn kho
- Quản lý nhà cung cấp và đại lý
- Quản lý người dùng và phân quyền

### 1.2. Công nghệ sử dụng

- **Database**: MongoDB (NoSQL Document Database)
- **ODM**: Mongoose (Object Data Modeling)
- **Backend**: Node.js với Express.js

### 1.3. Đặc điểm

- Hỗ trợ quan hệ giữa các collection (tương tự foreign key trong SQL)
- Tự động tạo timestamps (createdAt, updatedAt)
- Validation dữ liệu ở mức schema
- Indexing để tối ưu hiệu suất truy vấn
- Middleware để xử lý dữ liệu trước khi lưu

---

## 2. SƠ ĐỒ QUAN HỆ (ERD - Entity Relationship Diagram)

### 2.1. Các thực thể chính

```
┌─────────────┐
│    User     │ (Người dùng)
└──────┬──────┘
       │
       ├─────────────────┐
       │                 │
┌──────▼──────┐    ┌─────▼──────┐
│  Warehouse  │    │  Product   │
└──────┬──────┘    └─────┬──────┘
       │                 │
       │                 │
┌──────▼─────────────────▼──────┐
│      GoodsReceipt             │ (Phiếu nhập)
└──────┬────────────────────────┘
       │
┌──────▼────────────────────────┐
│      GoodsIssue               │ (Phiếu xuất)
└──────┬────────────────────────┘
       │
┌──────▼────────────────────────┐
│      InventoryCard            │ (Thẻ kho)
└───────────────────────────────┘

┌─────────────┐         ┌─────────────┐
│  Supplier   │         │    Agent    │
└──────┬──────┘         └──────┬──────┘
       │                       │
       └───────┬───────────────┘
               │
       ┌───────▼────────┐
       │ PurchaseOrder  │
       └────────────────┘

┌─────────────┐
│  Category   │ (Danh mục - cấu trúc cây)
└──────┬──────┘
       │
       └──────► (self-reference)

┌─────────────┐
│ StockTaking │ (Kiểm kê)
└─────────────┘

┌─────────────┐
│InventoryReport│ (Báo cáo)
└─────────────┘
```

---

## 3. CHI TIẾT CÁC BẢNG (COLLECTIONS)

### 3.1. BẢNG USER (Người dùng)

**Mục đích**: Quản lý thông tin người dùng và phân quyền trong hệ thống

**Bảng 3.1: Cấu trúc bảng USER**

| STT | Tên trường     | Kiểu dữ liệu | Ràng buộc                      | Mô tả                                                                          |
| --- | -------------- | ------------ | ------------------------------ | ------------------------------------------------------------------------------ |
| 1   | `_id`          | ObjectId     | Primary Key                    | ID tự động của MongoDB                                                         |
| 2   | `username`     | String       | Required, Unique, Min: 3 ký tự | Tên đăng nhập (chuyển thành chữ thường)                                        |
| 3   | `password`     | String       | Required, Min: 6 ký tự         | Mật khẩu (được hash bằng bcrypt, không trả về khi query)                       |
| 4   | `fullName`     | String       | Required                       | Họ và tên đầy đủ                                                               |
| 5   | `email`        | String       | Required, Unique, Email format | Địa chỉ email                                                                  |
| 6   | `phone`        | String       | Optional, 10-11 số             | Số điện thoại                                                                  |
| 7   | `role`         | String       | Required, Enum                 | Vai trò: ADMIN, MANAGER, WAREHOUSE_KEEPER, ACCOUNTANT, SALES, SUPPLY, DIRECTOR |
| 8   | `warehouse`    | ObjectId     | Optional                       | Tham chiếu đến kho (Foreign Key → Warehouse)                                   |
| 9   | `avatar`       | String       | Optional                       | Đường dẫn ảnh đại diện                                                         |
| 10  | `isActive`     | Boolean      | Default: true                  | Trạng thái hoạt động                                                           |
| 11  | `lastLogin`    | Date         | Optional                       | Lần đăng nhập cuối                                                             |
| 12  | `refreshToken` | String       | Optional                       | Token làm mới (không trả về khi query)                                         |
| 13  | `createdAt`    | Date         | Auto                           | Ngày tạo (tự động)                                                             |
| 14  | `updatedAt`    | Date         | Auto                           | Ngày cập nhật (tự động)                                                        |

**Indexes**:

- `username`: 1 (tăng tốc tìm kiếm theo username)
- `email`: 1 (tăng tốc tìm kiếm theo email)
- `role`: 1 (tăng tốc lọc theo vai trò)

**Business Rules**:

- Password được hash tự động trước khi lưu
- Password và refreshToken không được trả về khi chuyển sang JSON

---

### 3.2. BẢNG WAREHOUSE (Kho hàng)

**Mục đích**: Quản lý thông tin các kho trong hệ thống

**Bảng 3.2: Cấu trúc bảng WAREHOUSE**

| STT | Tên trường    | Kiểu dữ liệu | Ràng buộc                   | Mô tả                                                   |
| --- | ------------- | ------------ | --------------------------- | ------------------------------------------------------- |
| 1   | `_id`         | ObjectId     | Primary Key                 | ID tự động                                              |
| 2   | `code`        | String       | Required, Unique, Uppercase | Mã kho (ví dụ: KHO001)                                  |
| 3   | `name`        | String       | Required                    | Tên kho                                                 |
| 4   | `type`        | String       | Required, Enum              | Loại kho: NGUYEN_LIEU, NHIEN_LIEU, PHU_TUNG, THANH_PHAM |
| 5   | `description` | String       | Optional                    | Mô tả kho                                               |
| 6   | `address`     | String       | Optional                    | Địa chỉ kho                                             |
| 7   | `capacity`    | Number       | Default: 0, Min: 0          | Dung tích kho                                           |
| 8   | `unit`        | String       | Default: "M3"               | Đơn vị dung tích                                        |
| 9   | `manager`     | ObjectId     | Optional                    | Người quản lý (Foreign Key → User)                      |
| 10  | `keeper`      | ObjectId     | Optional                    | Thủ kho (Foreign Key → User)                            |
| 11  | `isActive`    | Boolean      | Default: true               | Trạng thái hoạt động                                    |
| 12  | `createdAt`   | Date         | Auto                        | Ngày tạo                                                |
| 13  | `updatedAt`   | Date         | Auto                        | Ngày cập nhật                                           |

**Indexes**:

- `code`: 1
- `type`: 1
- `isActive`: 1

**Virtual Fields**:

- `products`: Danh sách sản phẩm trong kho (tham chiếu từ Product)

---

### 3.3. BẢNG CATEGORY (Danh mục)

**Mục đích**: Phân loại sản phẩm theo cấu trúc cây (hierarchical)

**Bảng 3.3: Cấu trúc bảng CATEGORY**

| STT | Tên trường    | Kiểu dữ liệu | Ràng buộc                   | Mô tả                                                 |
| --- | ------------- | ------------ | --------------------------- | ----------------------------------------------------- |
| 1   | `_id`         | ObjectId     | Primary Key                 | ID tự động                                            |
| 2   | `code`        | String       | Required, Unique, Uppercase | Mã danh mục                                           |
| 3   | `name`        | String       | Required                    | Tên danh mục                                          |
| 4   | `description` | String       | Optional                    | Mô tả                                                 |
| 5   | `parent`      | ObjectId     | Optional                    | Danh mục cha (Foreign Key → Category, self-reference) |
| 6   | `level`       | Number       | Default: 0                  | Cấp độ trong cây (0 = gốc)                            |
| 7   | `isActive`    | Boolean      | Default: true               | Trạng thái hoạt động                                  |
| 8   | `createdAt`   | Date         | Auto                        | Ngày tạo                                              |
| 9   | `updatedAt`   | Date         | Auto                        | Ngày cập nhật                                         |

**Indexes**:

- `code`: 1
- `parent`: 1

**Virtual Fields**:

- `children`: Danh sách danh mục con (tham chiếu từ Category với parent = \_id)

**Đặc điểm**: Hỗ trợ cấu trúc cây nhiều cấp để phân loại sản phẩm

---

### 3.4. BẢNG PRODUCT (Sản phẩm)

**Mục đích**: Quản lý thông tin hàng hóa/sản phẩm trong kho

**Bảng 3.4: Cấu trúc bảng PRODUCT**

| STT | Tên trường       | Kiểu dữ liệu  | Ràng buộc                   | Mô tả                                                                            |
| --- | ---------------- | ------------- | --------------------------- | -------------------------------------------------------------------------------- |
| 1   | `_id`            | ObjectId      | Primary Key                 | ID tự động                                                                       |
| 2   | `code`           | String        | Required, Unique, Uppercase | Mã sản phẩm                                                                      |
| 3   | `name`           | String        | Required                    | Tên sản phẩm                                                                     |
| 4   | `category`       | ObjectId      | Required                    | Danh mục (Foreign Key → Category)                                                |
| 5   | `description`    | String        | Optional                    | Mô tả sản phẩm                                                                   |
| 6   | `unit`           | String        | Required, Enum              | Đơn vị tính: KG, G, L, ML, M, M2, M3, CAI, HOP, THUNG, BICH, GOI, CHIEC, BO, TAM |
| 7   | `price`          | Number        | Required, Min: 0            | Đơn giá                                                                          |
| 8   | `minStock`       | Number        | Default: 0, Min: 0          | Mức tồn kho tối thiểu                                                            |
| 9   | `maxStock`       | Number        | Default: 0, Min: 0          | Mức tồn kho tối đa                                                               |
| 10  | `currentStock`   | Number        | Default: 0, Min: 0          | Tồn kho hiện tại                                                                 |
| 11  | `warehouse`      | ObjectId      | Required                    | Kho chứa (Foreign Key → Warehouse)                                               |
| 12  | `barcode`        | String        | Optional, Sparse            | Mã vạch (cho phép null, nhưng nếu có thì phải unique)                            |
| 13  | `qrCode`         | String        | Optional                    | Mã QR                                                                            |
| 14  | `specifications` | String        | Optional                    | Thông số kỹ thuật                                                                |
| 15  | `model`          | String        | Optional                    | Model                                                                            |
| 16  | `manufacturer`   | String        | Optional                    | Nhà sản xuất                                                                     |
| 17  | `origin`         | String        | Optional                    | Xuất xứ                                                                          |
| 18  | `images`         | Array[String] | Optional                    | Mảng đường dẫn ảnh                                                               |
| 19  | `isActive`       | Boolean       | Default: true               | Trạng thái hoạt động                                                             |
| 20  | `createdAt`      | Date          | Auto                        | Ngày tạo                                                                         |
| 21  | `updatedAt`      | Date          | Auto                        | Ngày cập nhật                                                                    |

**Indexes**:

- `code`: 1
- `name`: "text" (text search)
- `category`: 1
- `warehouse`: 1
- `currentStock`: 1
- `barcode`: 1

**Virtual Fields**:

- `stockStatus`: Trạng thái tồn kho (LOW, NORMAL, HIGH) dựa trên minStock và maxStock

**Business Rules**:

- `minStock` phải nhỏ hơn hoặc bằng `maxStock` (validation trong pre-save hook)

---

### 3.5. BẢNG SUPPLIER (Nhà cung cấp)

**Mục đích**: Quản lý thông tin nhà cung cấp

**Bảng 3.5: Cấu trúc bảng SUPPLIER**

| STT | Tên trường         | Kiểu dữ liệu | Ràng buộc                   | Mô tả                         |
| --- | ------------------ | ------------ | --------------------------- | ----------------------------- |
| 1   | `_id`              | ObjectId     | Primary Key                 | ID tự động                    |
| 2   | `code`             | String       | Required, Unique, Uppercase | Mã nhà cung cấp               |
| 3   | `name`             | String       | Required                    | Tên nhà cung cấp              |
| 4   | `email`            | String       | Optional, Email format      | Email                         |
| 5   | `phone`            | String       | Required, 10-11 số          | Số điện thoại                 |
| 6   | `address`          | String       | Required                    | Địa chỉ                       |
| 7   | `taxCode`          | String       | Optional                    | Mã số thuế                    |
| 8   | `contactPerson`    | Object       | Optional                    | Người liên hệ                 |
| 8.1 | └─ `name`          | String       | Optional                    | Tên người liên hệ             |
| 8.2 | └─ `phone`         | String       | Optional                    | SĐT người liên hệ             |
| 8.3 | └─ `email`         | String       | Optional                    | Email người liên hệ           |
| 8.4 | └─ `position`      | String       | Optional                    | Chức vụ                       |
| 9   | `bankAccount`      | Object       | Optional                    | Thông tin tài khoản ngân hàng |
| 9.1 | └─ `bankName`      | String       | Optional                    | Tên ngân hàng                 |
| 9.2 | └─ `accountNumber` | String       | Optional                    | Số tài khoản                  |
| 9.3 | └─ `accountHolder` | String       | Optional                    | Chủ tài khoản                 |
| 10  | `description`      | String       | Optional                    | Mô tả                         |
| 11  | `rating`           | Number       | Default: 0, Min: 0, Max: 5  | Đánh giá (0-5 sao)            |
| 12  | `isActive`         | Boolean      | Default: true               | Trạng thái hoạt động          |
| 13  | `createdAt`        | Date         | Auto                        | Ngày tạo                      |
| 14  | `updatedAt`        | Date         | Auto                        | Ngày cập nhật                 |

**Indexes**:

- `code`: 1
- `name`: "text"
- `isActive`: 1

---

### 3.6. BẢNG AGENT (Đại lý)

**Mục đích**: Quản lý thông tin đại lý (khách hàng)

**Bảng 3.6: Cấu trúc bảng AGENT**

| STT  | Tên trường         | Kiểu dữ liệu | Ràng buộc                    | Mô tả                         |
| ---- | ------------------ | ------------ | ---------------------------- | ----------------------------- |
| 1    | `_id`              | ObjectId     | Primary Key                  | ID tự động                    |
| 2    | `code`             | String       | Required, Unique, Uppercase  | Mã đại lý                     |
| 3    | `name`             | String       | Required                     | Tên đại lý                    |
| 4    | `email`            | String       | Optional, Email format       | Email                         |
| 5    | `phone`            | String       | Required, 10-11 số           | Số điện thoại                 |
| 6    | `address`          | String       | Required                     | Địa chỉ                       |
| 7    | `taxCode`          | String       | Optional                     | Mã số thuế                    |
| 8    | `contractNumber`   | String       | Optional                     | Số hợp đồng                   |
| 9    | `contractDate`     | Date         | Optional                     | Ngày ký hợp đồng              |
| 10   | `representative`   | Object       | Required                     | Người đại diện                |
| 10.1 | └─ `name`          | String       | Required                     | Tên người đại diện            |
| 10.2 | └─ `idCard`        | String       | Required                     | CMND/CCCD                     |
| 10.3 | └─ `phone`         | String       | Optional                     | SĐT                           |
| 10.4 | └─ `email`         | String       | Optional                     | Email                         |
| 11   | `bankAccount`      | Object       | Optional                     | Thông tin tài khoản ngân hàng |
| 11.1 | └─ `bankName`      | String       | Optional                     | Tên ngân hàng                 |
| 11.2 | └─ `accountNumber` | String       | Optional                     | Số tài khoản                  |
| 11.3 | └─ `accountHolder` | String       | Optional                     | Chủ tài khoản                 |
| 12   | `discountRate`     | Number       | Default: 0, Min: 0, Max: 100 | Tỷ lệ chiết khấu (%)          |
| 13   | `creditLimit`      | Number       | Default: 0, Min: 0           | Hạn mức tín dụng              |
| 14   | `currentDebt`      | Number       | Default: 0                   | Công nợ hiện tại              |
| 15   | `description`      | String       | Optional                     | Mô tả                         |
| 16   | `isActive`         | Boolean      | Default: true                | Trạng thái hoạt động          |
| 17   | `createdAt`        | Date         | Auto                         | Ngày tạo                      |
| 18   | `updatedAt`        | Date         | Auto                         | Ngày cập nhật                 |

**Indexes**:

- `code`: 1
- `name`: "text"
- `contractNumber`: 1
- `isActive`: 1

---

### 3.7. BẢNG PURCHASEORDER (Đơn đặt hàng)

**Mục đích**: Quản lý đơn đặt hàng từ nhà cung cấp hoặc đại lý

**Bảng 3.7: Cấu trúc bảng PURCHASEORDER**

| STT  | Tên trường        | Kiểu dữ liệu  | Ràng buộc                   | Mô tả                                                                    |
| ---- | ----------------- | ------------- | --------------------------- | ------------------------------------------------------------------------ |
| 1    | `_id`             | ObjectId      | Primary Key                 | ID tự động                                                               |
| 2    | `code`            | String        | Required, Unique, Uppercase | Số đơn đặt hàng                                                          |
| 3    | `orderType`       | String        | Required, Enum              | Loại đơn: SUPPLIER (từ NCC), AGENT (từ đại lý)                           |
| 4    | `supplier`        | ObjectId      | Optional                    | Nhà cung cấp (Foreign Key → Supplier, required nếu orderType = SUPPLIER) |
| 5    | `agent`           | ObjectId      | Optional                    | Đại lý (Foreign Key → Agent, required nếu orderType = AGENT)             |
| 6    | `warehouse`       | ObjectId      | Required                    | Kho nhập (Foreign Key → Warehouse)                                       |
| 7    | `sourceWarehouse` | ObjectId      | Optional                    | Kho nguồn (Foreign Key → Warehouse, dùng khi orderType = AGENT)          |
| 8    | `orderDate`       | Date          | Required, Default: now      | Ngày đặt hàng                                                            |
| 9    | `expectedDate`    | Date          | Required                    | Ngày dự kiến nhận hàng                                                   |
| 10   | `items`           | Array[Object] | Required                    | Danh sách sản phẩm                                                       |
| 10.1 | └─ `product`      | ObjectId      | Required                    | Sản phẩm (Foreign Key → Product)                                         |
| 10.2 | └─ `quantity`     | Number        | Required, Min: 1            | Số lượng                                                                 |
| 10.3 | └─ `price`        | Number        | Required, Min: 0            | Đơn giá                                                                  |
| 10.4 | └─ `amount`       | Number        | Required                    | Thành tiền (quantity × price)                                            |
| 10.5 | └─ `note`         | String        | Optional                    | Ghi chú                                                                  |
| 11   | `totalAmount`     | Number        | Required, Min: 0            | Tổng tiền (tự động tính)                                                 |
| 12   | `status`          | String        | Required, Enum              | Trạng thái: DRAFT, PENDING, APPROVED, ORDERED, RECEIVED, CANCELLED       |
| 13   | `createdBy`       | ObjectId      | Required                    | Người tạo (Foreign Key → User)                                           |
| 14   | `approvedBy`      | ObjectId      | Optional                    | Người duyệt (Foreign Key → User)                                         |
| 15   | `approvedDate`    | Date          | Optional                    | Ngày duyệt                                                               |
| 16   | `note`            | String        | Optional                    | Ghi chú                                                                  |
| 17   | `attachments`     | Array[Object] | Optional                    | Tệp đính kèm                                                             |
| 17.1 | └─ `fileName`     | String        | Optional                    | Tên file                                                                 |
| 17.2 | └─ `fileUrl`      | String        | Optional                    | Đường dẫn file                                                           |
| 17.3 | └─ `uploadDate`   | Date          | Optional                    | Ngày upload                                                              |
| 18   | `createdAt`       | Date          | Auto                        | Ngày tạo                                                                 |
| 19   | `updatedAt`       | Date          | Auto                        | Ngày cập nhật                                                            |

**Indexes**:

- `code`: 1
- `supplier`: 1
- `agent`: 1
- `warehouse`: 1
- `sourceWarehouse`: 1
- `orderType`: 1
- `status`: 1
- `orderDate`: -1 (descending)

**Business Rules**:

- `totalAmount` được tính tự động từ tổng `amount` của các items
- Nếu `supplier` hoặc `agent` là rỗng, chuyển thành undefined

---

### 3.8. BẢNG GOODSRECEIPT (Phiếu nhập kho)

**Mục đích**: Quản lý phiếu nhập hàng vào kho

**Bảng 3.8: Cấu trúc bảng GOODSRECEIPT**

| STT  | Tên trường       | Kiểu dữ liệu  | Ràng buộc                   | Mô tả                                                                     |
| ---- | ---------------- | ------------- | --------------------------- | ------------------------------------------------------------------------- |
| 1    | `_id`            | ObjectId      | Primary Key                 | ID tự động                                                                |
| 2    | `code`           | String        | Required, Unique, Uppercase | Số phiếu nhập                                                             |
| 3    | `warehouse`      | ObjectId      | Required                    | Kho nhập (Foreign Key → Warehouse)                                        |
| 4    | `receiptDate`    | Date          | Required, Default: now      | Ngày nhập                                                                 |
| 5    | `sourceType`     | String        | Required, Enum              | Nguồn nhập: SUPPLIER (từ NCC), WORKSHOP (từ phân xưởng)                   |
| 6    | `supplier`       | ObjectId      | Optional                    | Nhà cung cấp (Foreign Key → Supplier, required nếu sourceType = SUPPLIER) |
| 7    | `workshop`       | String        | Optional                    | Tên phân xưởng (required nếu sourceType = WORKSHOP)                       |
| 8    | `purchaseOrder`  | ObjectId      | Optional                    | Đơn đặt hàng (Foreign Key → PurchaseOrder)                                |
| 9    | `deliveryPerson` | String        | Required                    | Họ tên người giao                                                         |
| 10   | `deliveryUnit`   | String        | Optional                    | Đơn vị giao hàng                                                          |
| 11   | `contractNumber` | String        | Optional                    | Số hợp đồng                                                               |
| 12   | `items`          | Array[Object] | Required                    | Danh sách sản phẩm nhập                                                   |
| 12.1 | └─ `product`     | ObjectId      | Required                    | Sản phẩm (Foreign Key → Product)                                          |
| 12.2 | └─ `quantity`    | Number        | Required, Min: 1            | Số lượng                                                                  |
| 12.3 | └─ `price`       | Number        | Required, Min: 0            | Đơn giá                                                                   |
| 12.4 | └─ `amount`      | Number        | Required                    | Thành tiền                                                                |
| 12.5 | └─ `note`        | String        | Optional                    | Ghi chú                                                                   |
| 13   | `totalAmount`    | Number        | Required, Min: 0            | Tổng tiền (tự động tính)                                                  |
| 14   | `status`         | String        | Required, Enum              | Trạng thái: DRAFT, PENDING, CONFIRMED, COMPLETED, CANCELLED               |
| 15   | `createdBy`      | ObjectId      | Required                    | Người tạo (Foreign Key → User)                                            |
| 16   | `confirmedBy`    | ObjectId      | Optional                    | Người xác nhận (Foreign Key → User)                                       |
| 17   | `confirmedDate`  | Date          | Optional                    | Ngày xác nhận                                                             |
| 18   | `keeper`         | ObjectId      | Optional                    | Thủ kho (Foreign Key → User)                                              |
| 19   | `note`           | String        | Optional                    | Ghi chú                                                                   |
| 20   | `attachments`    | Array[Object] | Optional                    | Tệp đính kèm                                                              |
| 21   | `createdAt`      | Date          | Auto                        | Ngày tạo                                                                  |
| 22   | `updatedAt`      | Date          | Auto                        | Ngày cập nhật                                                             |

**Indexes**:

- `code`: 1
- `warehouse`: 1
- `supplier`: 1
- `purchaseOrder`: 1
- `status`: 1
- `receiptDate`: -1

**Business Rules**:

- `totalAmount` được tính tự động từ tổng `amount` của các items
- Khi nhập kho, cần cập nhật `currentStock` của Product và tạo bản ghi trong InventoryCard

---

### 3.9. BẢNG GOODSISSUE (Phiếu xuất kho)

**Mục đích**: Quản lý phiếu xuất hàng ra khỏi kho

**Bảng 3.9: Cấu trúc bảng GOODSISSUE**

| STT  | Tên trường            | Kiểu dữ liệu  | Ràng buộc                   | Mô tả                                                                   |
| ---- | --------------------- | ------------- | --------------------------- | ----------------------------------------------------------------------- |
| 1    | `_id`                 | ObjectId      | Primary Key                 | ID tự động                                                              |
| 2    | `code`                | String        | Required, Unique, Uppercase | Số phiếu xuất                                                           |
| 3    | `warehouse`           | ObjectId      | Required                    | Kho xuất (Foreign Key → Warehouse)                                      |
| 4    | `issueDate`           | Date          | Required, Default: now      | Ngày xuất                                                               |
| 5    | `issueType`           | String        | Required, Enum              | Loại xuất: PRODUCTION (cho sản xuất), SALE (bán hàng)                   |
| 6    | `agent`               | ObjectId      | Optional                    | Đại lý (Foreign Key → Agent, required nếu issueType = SALE)             |
| 7    | `productionOrder`     | String        | Optional                    | Lệnh sản xuất (required nếu issueType = PRODUCTION)                     |
| 8    | `productionOrderDate` | Date          | Optional                    | Ngày lệnh sản xuất                                                      |
| 9    | `salesOrder`          | String        | Optional                    | Lệnh bán hàng (required nếu issueType = SALE)                           |
| 10   | `salesOrderDate`      | Date          | Optional                    | Ngày lệnh bán hàng                                                      |
| 11   | `receiver`            | String        | Required                    | Họ tên người nhận                                                       |
| 12   | `receiverAddress`     | String        | Optional                    | Địa chỉ người nhận                                                      |
| 13   | `receiverPhone`       | String        | Optional                    | SĐT người nhận                                                          |
| 14   | `contractNumber`      | String        | Optional                    | Số hợp đồng                                                             |
| 15   | `items`               | Array[Object] | Required                    | Danh sách sản phẩm xuất                                                 |
| 15.1 | └─ `product`          | ObjectId      | Required                    | Sản phẩm (Foreign Key → Product)                                        |
| 15.2 | └─ `quantity`         | Number        | Required, Min: 1            | Số lượng                                                                |
| 15.3 | └─ `price`            | Number        | Required, Min: 0            | Đơn giá                                                                 |
| 15.4 | └─ `amount`           | Number        | Required                    | Thành tiền                                                              |
| 15.5 | └─ `note`             | String        | Optional                    | Ghi chú                                                                 |
| 16   | `totalAmount`         | Number        | Required, Min: 0            | Tổng tiền (tự động tính)                                                |
| 17   | `discount`            | Number        | Default: 0, Min: 0          | Chiết khấu (%)                                                          |
| 18   | `discountAmount`      | Number        | Default: 0, Min: 0          | Số tiền chiết khấu (tự động tính)                                       |
| 19   | `finalAmount`         | Number        | Required, Min: 0            | Tổng tiền sau chiết khấu (tự động tính)                                 |
| 20   | `paymentStatus`       | String        | Required, Enum              | Trạng thái thanh toán: UNPAID, PARTIAL, PAID                            |
| 21   | `paidAmount`          | Number        | Default: 0, Min: 0          | Số tiền đã thanh toán                                                   |
| 22   | `paymentDate`         | Date          | Optional                    | Ngày thanh toán                                                         |
| 23   | `status`              | String        | Required, Enum              | Trạng thái: DRAFT, PENDING, APPROVED, IN_PROGRESS, COMPLETED, CANCELLED |
| 24   | `createdBy`           | ObjectId      | Required                    | Người tạo (Foreign Key → User)                                          |
| 25   | `approvedBy`          | ObjectId      | Optional                    | Người duyệt (Foreign Key → User)                                        |
| 26   | `approvedDate`        | Date          | Optional                    | Ngày duyệt                                                              |
| 27   | `keeper`              | ObjectId      | Optional                    | Thủ kho (Foreign Key → User)                                            |
| 28   | `note`                | String        | Optional                    | Ghi chú                                                                 |
| 29   | `attachments`         | Array[Object] | Optional                    | Tệp đính kèm                                                            |
| 30   | `createdAt`           | Date          | Auto                        | Ngày tạo                                                                |
| 31   | `updatedAt`           | Date          | Auto                        | Ngày cập nhật                                                           |

**Indexes**:

- `code`: 1
- `warehouse`: 1
- `agent`: 1
- `status`: 1
- `paymentStatus`: 1
- `issueDate`: -1

**Business Rules**:

- `totalAmount` = tổng `amount` của items
- `discountAmount` = `totalAmount` × (`discount` / 100)
- `finalAmount` = `totalAmount` - `discountAmount`
- `paymentStatus` được cập nhật tự động dựa trên `paidAmount` và `finalAmount`
- Khi xuất kho, cần kiểm tra `currentStock` đủ, cập nhật Product và tạo bản ghi trong InventoryCard

---

### 3.10. BẢNG STOCKTAKING (Kiểm kê kho)

**Mục đích**: Quản lý quá trình kiểm kê kho để đối chiếu số liệu thực tế với hệ thống

**Bảng 3.10: Cấu trúc bảng STOCKTAKING**

| STT  | Tên trường             | Kiểu dữ liệu  | Ràng buộc                   | Mô tả                                                 |
| ---- | ---------------------- | ------------- | --------------------------- | ----------------------------------------------------- |
| 1    | `_id`                  | ObjectId      | Primary Key                 | ID tự động                                            |
| 2    | `code`                 | String        | Required, Unique, Uppercase | Mã phiếu kiểm kê                                      |
| 3    | `warehouse`            | ObjectId      | Required                    | Kho kiểm kê (Foreign Key → Warehouse)                 |
| 4    | `stockTakingDate`      | Date          | Required, Default: now      | Ngày kiểm kê                                          |
| 5    | `items`                | Array[Object] | Required                    | Danh sách sản phẩm kiểm kê                            |
| 5.1  | └─ `product`           | ObjectId      | Required                    | Sản phẩm (Foreign Key → Product)                      |
| 5.2  | └─ `systemQuantity`    | Number        | Required, Default: 0        | Số lượng trên hệ thống                                |
| 5.3  | └─ `actualQuantity`    | Number        | Required, Default: 0        | Số lượng thực tế                                      |
| 5.4  | └─ `difference`        | Number        | Default: 0                  | Chênh lệch (actual - system, tự động tính)            |
| 5.5  | └─ `price`             | Number        | Required                    | Đơn giá                                               |
| 5.6  | └─ `differenceValue`   | Number        | Default: 0                  | Giá trị chênh lệch (difference × price, tự động tính) |
| 5.7  | └─ `note`              | String        | Optional                    | Ghi chú                                               |
| 6    | `totalDifference`      | Number        | Default: 0                  | Tổng chênh lệch số lượng (tự động tính)               |
| 7    | `totalDifferenceValue` | Number        | Default: 0                  | Tổng giá trị chênh lệch (tự động tính)                |
| 8    | `status`               | String        | Required, Enum              | Trạng thái: DRAFT, IN_PROGRESS, COMPLETED, APPROVED   |
| 9    | `reason`               | String        | Optional                    | Lý do chênh lệch                                      |
| 10   | `solution`             | String        | Optional                    | Giải pháp xử lý                                       |
| 11   | `createdBy`            | ObjectId      | Required                    | Người tạo (Foreign Key → User)                        |
| 12   | `approvedBy`           | ObjectId      | Optional                    | Người duyệt (Foreign Key → User)                      |
| 13   | `approvedDate`         | Date          | Optional                    | Ngày duyệt                                            |
| 14   | `team`                 | Array[Object] | Optional                    | Đội kiểm kê                                           |
| 14.1 | └─ `member`            | ObjectId      | Optional                    | Thành viên (Foreign Key → User)                       |
| 14.2 | └─ `role`              | String        | Optional, Enum              | Vai trò: LEADER, MEMBER                               |
| 15   | `note`                 | String        | Optional                    | Ghi chú                                               |
| 16   | `createdAt`            | Date          | Auto                        | Ngày tạo                                              |
| 17   | `updatedAt`            | Date          | Auto                        | Ngày cập nhật                                         |

**Indexes**:

- `code`: 1
- `warehouse`: 1
- `status`: 1
- `stockTakingDate`: -1

**Virtual Fields**:

- `hasDifference`: Boolean - Kiểm tra có chênh lệch không (totalDifference ≠ 0)

**Business Rules**:

- `difference` = `actualQuantity` - `systemQuantity`
- `differenceValue` = `difference` × `price`
- `totalDifference` và `totalDifferenceValue` được tính tự động từ tổng các items
- Khi duyệt kiểm kê, cần điều chỉnh `currentStock` của Product và tạo bản ghi trong InventoryCard

---

### 3.11. BẢNG INVENTORYCARD (Thẻ kho)

**Mục đích**: Ghi chép chi tiết mọi giao dịch nhập/xuất/điều chỉnh của từng sản phẩm trong kho (tương tự sổ cái)

**Bảng 3.11: Cấu trúc bảng INVENTORYCARD**

| STT | Tên trường        | Kiểu dữ liệu | Ràng buộc              | Mô tả                                                                                        |
| --- | ----------------- | ------------ | ---------------------- | -------------------------------------------------------------------------------------------- |
| 1   | `_id`             | ObjectId     | Primary Key            | ID tự động                                                                                   |
| 2   | `product`         | ObjectId     | Required               | Sản phẩm (Foreign Key → Product)                                                             |
| 3   | `warehouse`       | ObjectId     | Required               | Kho (Foreign Key → Warehouse)                                                                |
| 4   | `transactionDate` | Date         | Required, Default: now | Ngày giao dịch                                                                               |
| 5   | `transactionType` | String       | Required, Enum         | Loại giao dịch: RECEIPT (nhập), ISSUE (xuất), ADJUSTMENT (điều chỉnh), TRANSFER (chuyển kho) |
| 6   | `referenceType`   | String       | Optional, Enum         | Loại tham chiếu: GoodsReceipt, GoodsIssue, StockTaking, Transfer                             |
| 7   | `referenceId`     | ObjectId     | Optional               | ID của phiếu tham chiếu (dynamic reference)                                                  |
| 8   | `referenceCode`   | String       | Optional               | Mã phiếu tham chiếu                                                                          |
| 9   | `quantityIn`      | Number       | Default: 0, Min: 0     | Số lượng nhập                                                                                |
| 10  | `quantityOut`     | Number       | Default: 0, Min: 0     | Số lượng xuất                                                                                |
| 11  | `balance`         | Number       | Required, Min: 0       | Số dư tồn kho sau giao dịch                                                                  |
| 12  | `price`           | Number       | Default: 0, Min: 0     | Đơn giá                                                                                      |
| 13  | `note`            | String       | Optional               | Ghi chú                                                                                      |
| 14  | `createdBy`       | ObjectId     | Required               | Người tạo (Foreign Key → User)                                                               |
| 15  | `createdAt`       | Date         | Auto                   | Ngày tạo                                                                                     |
| 16  | `updatedAt`       | Date         | Auto                   | Ngày cập nhật                                                                                |

**Indexes**:

- `product`: 1, `warehouse`: 1, `transactionDate`: -1 (compound index)
- `product`: 1, `warehouse`: 1
- `transactionDate`: -1
- `referenceType`: 1, `referenceId`: 1

**Static Methods**:

- `getCurrentBalance(productId, warehouseId)`: Lấy số dư tồn kho hiện tại
- `getTransactionHistory(productId, warehouseId, startDate, endDate)`: Lấy lịch sử giao dịch theo kỳ

**Business Rules**:

- Mỗi giao dịch nhập/xuất/điều chỉnh đều tạo một bản ghi trong thẻ kho
- `balance` được tính dựa trên số dư trước đó + `quantityIn` - `quantityOut`
- Thẻ kho là nguồn dữ liệu chính để tính tồn kho và báo cáo

---

### 3.12. BẢNG INVENTORYREPORT (Báo cáo tồn kho)

**Mục đích**: Lưu trữ các báo cáo tồn kho đã được tạo (báo cáo ngày/tuần/tháng/quý/năm)

**Bảng 3.12: Cấu trúc bảng INVENTORYREPORT**

| STT  | Tên trường             | Kiểu dữ liệu  | Ràng buộc                   | Mô tả                                                   |
| ---- | ---------------------- | ------------- | --------------------------- | ------------------------------------------------------- |
| 1    | `_id`                  | ObjectId      | Primary Key                 | ID tự động                                              |
| 2    | `code`                 | String        | Required, Unique, Uppercase | Mã báo cáo                                              |
| 3    | `reportType`           | String        | Required, Enum              | Loại báo cáo: DAILY, WEEKLY, MONTHLY, QUARTERLY, YEARLY |
| 4    | `warehouse`            | ObjectId      | Optional                    | Kho (Foreign Key → Warehouse, null = tất cả kho)        |
| 5    | `startDate`            | Date          | Required                    | Ngày bắt đầu kỳ báo cáo                                 |
| 6    | `endDate`              | Date          | Required                    | Ngày kết thúc kỳ báo cáo                                |
| 7    | `items`                | Array[Object] | Required                    | Chi tiết từng sản phẩm                                  |
| 7.1  | └─ `product`           | ObjectId      | Required                    | Sản phẩm (Foreign Key → Product)                        |
| 7.2  | └─ `productCode`       | String        | Optional                    | Mã sản phẩm (lưu snapshot)                              |
| 7.3  | └─ `productName`       | String        | Optional                    | Tên sản phẩm (lưu snapshot)                             |
| 7.4  | └─ `unit`              | String        | Optional                    | Đơn vị tính (lưu snapshot)                              |
| 7.5  | └─ `openingBalance`    | Number        | Default: 0                  | Tồn đầu kỳ                                              |
| 7.6  | └─ `totalReceipt`      | Number        | Default: 0                  | Tổng nhập trong kỳ                                      |
| 7.7  | └─ `totalIssue`        | Number        | Default: 0                  | Tổng xuất trong kỳ                                      |
| 7.8  | └─ `closingBalance`    | Number        | Default: 0                  | Tồn cuối kỳ                                             |
| 7.9  | └─ `price`             | Number        | Optional                    | Đơn giá                                                 |
| 7.10 | └─ `openingValue`      | Number        | Optional                    | Giá trị tồn đầu kỳ                                      |
| 7.11 | └─ `closingValue`      | Number        | Optional                    | Giá trị tồn cuối kỳ                                     |
| 8    | `summary`              | Object        | Required                    | Tổng hợp                                                |
| 8.1  | └─ `totalProducts`     | Number        | Default: 0                  | Tổng số sản phẩm                                        |
| 8.2  | └─ `totalOpeningValue` | Number        | Default: 0                  | Tổng giá trị tồn đầu kỳ                                 |
| 8.3  | └─ `totalReceiptValue` | Number        | Default: 0                  | Tổng giá trị nhập                                       |
| 8.4  | └─ `totalIssueValue`   | Number        | Default: 0                  | Tổng giá trị xuất                                       |
| 8.5  | └─ `totalClosingValue` | Number        | Default: 0                  | Tổng giá trị tồn cuối kỳ                                |
| 9    | `createdBy`            | ObjectId      | Required                    | Người tạo (Foreign Key → User)                          |
| 10   | `note`                 | String        | Optional                    | Ghi chú                                                 |
| 11   | `createdAt`            | Date          | Auto                        | Ngày tạo                                                |
| 12   | `updatedAt`            | Date          | Auto                        | Ngày cập nhật                                           |

**Indexes**:

- `code`: 1
- `warehouse`: 1
- `reportType`: 1
- `startDate`: 1, `endDate`: 1
- `createdAt`: -1

**Đặc điểm**: Báo cáo lưu snapshot dữ liệu tại thời điểm tạo, không thay đổi khi dữ liệu gốc thay đổi

---

## 4. QUAN HỆ GIỮA CÁC BẢNG

### 4.1. Quan hệ 1-Nhiều (One-to-Many)

**Bảng 4.1: Quan hệ 1-Nhiều giữa các bảng**

| STT | Bảng cha          | Bảng con               | Khóa ngoại                               | Mô tả                                         |
| --- | ----------------- | ---------------------- | ---------------------------------------- | --------------------------------------------- |
| 1   | **User**          | **Warehouse**          | `manager`, `keeper`                      | Một user có thể quản lý/nhiều kho             |
| 2   | **User**          | **Warehouse**          | `warehouse`                              | Một user thuộc về một kho                     |
| 3   | **Warehouse**     | **Product**            | `warehouse`                              | Một kho chứa nhiều sản phẩm                   |
| 4   | **Category**      | **Product**            | `category`                               | Một danh mục có nhiều sản phẩm                |
| 5   | **Category**      | **Category**           | `parent`                                 | Danh mục cha-con (self-reference)             |
| 6   | **Supplier**      | **PurchaseOrder**      | `supplier`                               | Một NCC có nhiều đơn đặt hàng                 |
| 7   | **Supplier**      | **GoodsReceipt**       | `supplier`                               | Một NCC có nhiều phiếu nhập                   |
| 8   | **Agent**         | **PurchaseOrder**      | `agent`                                  | Một đại lý có nhiều đơn đặt hàng              |
| 9   | **Agent**         | **GoodsIssue**         | `agent`                                  | Một đại lý có nhiều phiếu xuất                |
| 10  | **PurchaseOrder** | **GoodsReceipt**       | `purchaseOrder`                          | Một đơn đặt hàng có thể có nhiều phiếu nhập   |
| 11  | **Product**       | **GoodsReceipt.items** | `product`                                | Một sản phẩm có nhiều lần nhập                |
| 12  | **Product**       | **GoodsIssue.items**   | `product`                                | Một sản phẩm có nhiều lần xuất                |
| 13  | **Product**       | **StockTaking.items**  | `product`                                | Một sản phẩm có nhiều lần kiểm kê             |
| 14  | **Product**       | **InventoryCard**      | `product`                                | Một sản phẩm có nhiều giao dịch trong thẻ kho |
| 15  | **Warehouse**     | **GoodsReceipt**       | `warehouse`                              | Một kho có nhiều phiếu nhập                   |
| 16  | **Warehouse**     | **GoodsIssue**         | `warehouse`                              | Một kho có nhiều phiếu xuất                   |
| 17  | **Warehouse**     | **StockTaking**        | `warehouse`                              | Một kho có nhiều lần kiểm kê                  |
| 18  | **Warehouse**     | **InventoryCard**      | `warehouse`                              | Một kho có nhiều giao dịch trong thẻ kho      |
| 19  | **User**          | **GoodsReceipt**       | `createdBy`, `confirmedBy`, `keeper`     | User tạo/xác nhận/xử lý phiếu nhập            |
| 20  | **User**          | **GoodsIssue**         | `createdBy`, `approvedBy`, `keeper`      | User tạo/duyệt/xử lý phiếu xuất               |
| 21  | **User**          | **StockTaking**        | `createdBy`, `approvedBy`, `team.member` | User tạo/duyệt/tham gia kiểm kê               |
| 22  | **User**          | **PurchaseOrder**      | `createdBy`, `approvedBy`                | User tạo/duyệt đơn đặt hàng                   |
| 23  | **User**          | **InventoryCard**      | `createdBy`                              | User tạo giao dịch thẻ kho                    |
| 24  | **User**          | **InventoryReport**    | `createdBy`                              | User tạo báo cáo                              |

### 4.2. Quan hệ Nhiều-Nhiều (Many-to-Many)

- **Product ↔ Warehouse**: Thông qua `InventoryCard` (một sản phẩm có thể ở nhiều kho, một kho có nhiều sản phẩm)
- **User ↔ StockTaking**: Thông qua `team` array (một user có thể tham gia nhiều kiểm kê, một kiểm kê có nhiều user)

### 4.3. Quan hệ Dynamic Reference

- **InventoryCard.referenceId**: Có thể tham chiếu đến `GoodsReceipt`, `GoodsIssue`, `StockTaking`, hoặc `Transfer` tùy theo `referenceType`

---

## 5. CÁC RÀNG BUỘC VÀ VALIDATION

### 5.1. Ràng buộc về tính duy nhất (Unique)

- `User.username`: Tên đăng nhập phải duy nhất
- `User.email`: Email phải duy nhất
- `Warehouse.code`: Mã kho phải duy nhất
- `Category.code`: Mã danh mục phải duy nhất
- `Product.code`: Mã sản phẩm phải duy nhất
- `Product.barcode`: Mã vạch phải duy nhất (nếu có)
- `Supplier.code`: Mã nhà cung cấp phải duy nhất
- `Agent.code`: Mã đại lý phải duy nhất
- `PurchaseOrder.code`: Số đơn đặt hàng phải duy nhất
- `GoodsReceipt.code`: Số phiếu nhập phải duy nhất
- `GoodsIssue.code`: Số phiếu xuất phải duy nhất
- `StockTaking.code`: Mã phiếu kiểm kê phải duy nhất
- `InventoryReport.code`: Mã báo cáo phải duy nhất

### 5.2. Ràng buộc về giá trị (Value Constraints)

- **Số lượng**: Phải >= 0 (quantity, minStock, maxStock, currentStock, capacity)
- **Giá tiền**: Phải >= 0 (price, amount, totalAmount, finalAmount)
- **Tỷ lệ**: `discountRate` từ 0-100, `rating` từ 0-5
- **Email**: Phải đúng format email
- **Số điện thoại**: 10-11 chữ số
- **Enum fields**: Chỉ chấp nhận các giá trị trong danh sách định nghĩa

### 5.3. Ràng buộc về logic nghiệp vụ (Business Rules)

- `Product.minStock` <= `Product.maxStock`
- `GoodsIssue`: Khi xuất kho, phải kiểm tra `currentStock` >= `quantity` xuất
- `GoodsIssue.paymentStatus`: Tự động cập nhật dựa trên `paidAmount` và `finalAmount`
- `StockTaking.difference`: Tự động tính = `actualQuantity` - `systemQuantity`
- `InventoryCard.balance`: Phải được tính dựa trên số dư trước đó

### 5.4. Ràng buộc về Foreign Key

- Tất cả các ObjectId reference phải tồn tại trong collection được tham chiếu
- Khi xóa một bản ghi được tham chiếu, cần xử lý cascade hoặc prevent deletion

---

## 6. INDEXES (CHỈ MỤC)

### 6.1. Mục đích

Indexes được tạo để tăng tốc độ truy vấn dữ liệu, đặc biệt là:

- Tìm kiếm theo mã (code)
- Lọc theo trạng thái (status)
- Sắp xếp theo ngày (date)
- Tìm kiếm text (tên sản phẩm, nhà cung cấp)
- Compound indexes cho các truy vấn phức tạp

### 6.2. Các loại Index

- **Single field index**: `code: 1`, `status: 1`
- **Text index**: `name: "text"` (hỗ trợ full-text search)
- **Compound index**: `{product: 1, warehouse: 1, transactionDate: -1}`
- **Sparse index**: `barcode: 1` (chỉ index các giá trị không null)

---

## 7. MIDDLEWARE VÀ HOOKS

### 7.1. Pre-save Hooks

- **User**: Hash password trước khi lưu
- **GoodsReceipt**: Tính `totalAmount` từ items, xử lý ObjectId rỗng
- **GoodsIssue**: Tính `totalAmount`, `discountAmount`, `finalAmount`, cập nhật `paymentStatus`
- **PurchaseOrder**: Tính `totalAmount`, xử lý ObjectId rỗng
- **StockTaking**: Tính `difference`, `differenceValue`, `totalDifference`, `totalDifferenceValue`
- **Product**: Validate `minStock` <= `maxStock`

### 7.2. Virtual Fields

- **Product.stockStatus**: Tính trạng thái tồn kho (LOW/NORMAL/HIGH)
- **StockTaking.hasDifference**: Kiểm tra có chênh lệch không
- **Warehouse.products**: Danh sách sản phẩm trong kho
- **Category.children**: Danh sách danh mục con

### 7.3. Static Methods

- **InventoryCard.getCurrentBalance()**: Lấy số dư tồn kho hiện tại
- **InventoryCard.getTransactionHistory()**: Lấy lịch sử giao dịch theo kỳ

### 7.4. Instance Methods

- **User.comparePassword()**: So sánh mật khẩu
- **User.toJSON()**: Ẩn thông tin nhạy cảm khi chuyển sang JSON

---

## 8. CÁC TRẠNG THÁI VÀ ENUM

### 8.1. USER_ROLES (Vai trò người dùng)

- `ADMIN`: Quản trị hệ thống
- `MANAGER`: Người quản lý kho
- `WAREHOUSE_KEEPER`: Thủ kho
- `ACCOUNTANT`: Kế toán
- `SALES`: Bộ phận kinh doanh
- `SUPPLY`: Phòng cung ứng
- `DIRECTOR`: Ban giám đốc

### 8.2. WAREHOUSE_TYPES (Loại kho)

- `NGUYEN_LIEU`: Kho nguyên liệu
- `NHIEN_LIEU`: Kho nhiên liệu
- `PHU_TUNG`: Kho phụ tùng
- `THANH_PHAM`: Kho thành phẩm

### 8.3. PURCHASE_ORDER_STATUS (Trạng thái đơn đặt hàng)

- `DRAFT`: Nháp
- `PENDING`: Chờ duyệt
- `APPROVED`: Đã duyệt
- `ORDERED`: Đã đặt hàng
- `RECEIVED`: Đã nhận hàng
- `CANCELLED`: Đã hủy

### 8.4. GOODS_RECEIPT_STATUS (Trạng thái phiếu nhập)

- `DRAFT`: Nháp
- `PENDING`: Chờ xác nhận
- `CONFIRMED`: Đã xác nhận
- `COMPLETED`: Hoàn thành
- `CANCELLED`: Đã hủy

### 8.5. GOODS_ISSUE_STATUS (Trạng thái phiếu xuất)

- `DRAFT`: Nháp
- `PENDING`: Chờ duyệt
- `APPROVED`: Đã duyệt (chờ thủ kho xuất)
- `IN_PROGRESS`: Đang xuất
- `COMPLETED`: Hoàn thành (thủ kho đã xuất)
- `CANCELLED`: Đã hủy

### 8.6. PAYMENT_STATUS (Trạng thái thanh toán)

- `UNPAID`: Chưa thanh toán
- `PARTIAL`: Thanh toán một phần
- `PAID`: Đã thanh toán

### 8.7. TRANSACTION_TYPES (Loại giao dịch thẻ kho)

- `RECEIPT`: Nhập kho
- `ISSUE`: Xuất kho
- `ADJUSTMENT`: Điều chỉnh kiểm kê
- `TRANSFER`: Chuyển kho

### 8.8. STOCK_TAKING_STATUS (Trạng thái kiểm kê)

- `DRAFT`: Nháp
- `IN_PROGRESS`: Đang kiểm kê
- `COMPLETED`: Hoàn thành
- `APPROVED`: Đã duyệt

### 8.9. REPORT_TYPES (Loại báo cáo)

- `DAILY`: Báo cáo ngày
- `WEEKLY`: Báo cáo tuần
- `MONTHLY`: Báo cáo tháng
- `QUARTERLY`: Báo cáo quý
- `YEARLY`: Báo cáo năm

### 8.10. UNITS (Đơn vị tính)

- `KG`, `G`, `L`, `ML`, `M`, `M2`, `M3`, `CAI`, `HOP`, `THUNG`, `BICH`, `GOI`, `CHIEC`, `BO`, `TAM`

---

## 9. QUY TRÌNH NGHIỆP VỤ CHÍNH

### 9.1. Quy trình nhập kho

1. Tạo **PurchaseOrder** (đơn đặt hàng) từ nhà cung cấp
2. Khi hàng về, tạo **GoodsReceipt** (phiếu nhập) và liên kết với PurchaseOrder
3. Xác nhận phiếu nhập → Cập nhật `currentStock` của **Product**
4. Tạo bản ghi trong **InventoryCard** (thẻ kho) với `transactionType = RECEIPT`
5. Hoàn thành phiếu nhập

### 9.2. Quy trình xuất kho

1. Tạo **GoodsIssue** (phiếu xuất) với `issueType = PRODUCTION` hoặc `SALE`
2. Nếu là xuất bán hàng, liên kết với **Agent**
3. Duyệt phiếu xuất → Kiểm tra `currentStock` đủ
4. Thủ kho xuất hàng → Cập nhật `currentStock` của **Product**
5. Tạo bản ghi trong **InventoryCard** với `transactionType = ISSUE`
6. Nếu là bán hàng, cập nhật `paymentStatus` và `paidAmount`
7. Hoàn thành phiếu xuất

### 9.3. Quy trình kiểm kê

1. Tạo **StockTaking** (phiếu kiểm kê) cho một kho
2. Nhập số lượng thực tế (`actualQuantity`) cho từng sản phẩm
3. Hệ thống tự động tính `difference` và `differenceValue`
4. Duyệt kiểm kê → Điều chỉnh `currentStock` của **Product**
5. Tạo bản ghi trong **InventoryCard** với `transactionType = ADJUSTMENT`

### 9.4. Quy trình báo cáo

1. Chọn loại báo cáo (ngày/tuần/tháng/quý/năm) và kho
2. Hệ thống truy vấn **InventoryCard** để tính:
   - Tồn đầu kỳ (`openingBalance`)
   - Tổng nhập (`totalReceipt`)
   - Tổng xuất (`totalIssue`)
   - Tồn cuối kỳ (`closingBalance`)
3. Tạo **InventoryReport** với dữ liệu snapshot
4. Lưu trữ báo cáo để tra cứu sau này

---

## 10. TỐI ƯU HÓA VÀ HIỆU SUẤT

### 10.1. Indexing Strategy

- Index các trường thường xuyên được query: `code`, `status`, `date`
- Compound indexes cho các truy vấn phức tạp
- Text indexes cho tìm kiếm tên sản phẩm, nhà cung cấp

### 10.2. Data Aggregation

- Sử dụng MongoDB aggregation pipeline cho các báo cáo phức tạp
- Cache các báo cáo đã tạo trong **InventoryReport**

### 10.3. Validation

- Validation ở mức schema để đảm bảo tính toàn vẹn dữ liệu
- Business logic validation trong controllers

---

## 11. BẢO MẬT

### 11.1. Authentication & Authorization

- Password được hash bằng bcrypt (salt rounds = 10)
- JWT tokens cho authentication
- Role-based access control (RBAC)

### 11.2. Data Protection

- Password và refreshToken không được trả về trong API responses
- `select: false` cho các trường nhạy cảm

---

## 12. KẾT LUẬN

Hệ thống quản lý kho thông minh được thiết kế với:

- **12 collections** chính quản lý toàn bộ quy trình kho
- **Quan hệ rõ ràng** giữa các entities thông qua ObjectId references
- **Validation mạnh mẽ** ở mức schema và business logic
- **Indexing tối ưu** cho hiệu suất truy vấn
- **Middleware và hooks** để tự động xử lý dữ liệu
- **Hỗ trợ đầy đủ** các nghiệp vụ: nhập/xuất/kiểm kê/báo cáo

Database được xây dựng trên MongoDB với Mongoose ODM, đảm bảo tính linh hoạt của NoSQL nhưng vẫn duy trì tính toàn vẹn dữ liệu như SQL thông qua validation và references.

---

**Tài liệu được tạo bởi:** Hệ thống Smart Inventory  
**Ngày tạo:** 2024  
**Phiên bản:** 1.0
