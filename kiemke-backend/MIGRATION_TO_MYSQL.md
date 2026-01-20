# Hướng dẫn chuyển đổi từ MongoDB sang MySQL

## Tổng quan

Dự án đang được chuyển đổi từ MongoDB (Mongoose) sang MySQL (Sequelize). Đây là một công việc lớn cần thực hiện theo từng bước.

## Đã hoàn thành

### 1. Cài đặt packages
- ✅ `sequelize` - ORM cho MySQL
- ✅ `mysql2` - Driver cho MySQL

### 2. Cấu hình database
- ✅ Tạo file `src/config/database.js` với cấu hình Sequelize
- ✅ Cập nhật `server.js` để sử dụng cấu hình mới

### 3. Models đã chuyển đổi (14/14) ✅ HOÀN THÀNH
- ✅ User
- ✅ Warehouse
- ✅ Product
- ✅ Category
- ✅ Supplier
- ✅ Agent
- ✅ Workshop
- ✅ PurchaseOrder
- ✅ ProductionOrder
- ✅ GoodsReceipt
- ✅ GoodsIssue
- ✅ InventoryCard
- ✅ InventoryReport
- ✅ StockTaking

### 4. File associations
- ✅ Tạo `src/models/index.js` để thiết lập quan hệ giữa các models

### 4. Controllers đã chuyển đổi (16/16) ✅ HOÀN THÀNH
- ✅ userController.js
- ✅ categoryController.js
- ✅ warehouseController.js
- ✅ productController.js
- ✅ supplierController.js
- ✅ agentController.js
- ✅ workshopController.js
- ✅ purchaseOrderController.js
- ✅ productionOrderController.js
- ✅ goodsReceiptController.js
- ✅ goodsIssueController.js
- ✅ inventoryReportController.js
- ✅ stockTakingController.js
- ✅ authController.js
- ✅ inventoryController.js
- ✅ reportController.js

### 5. Middleware đã cập nhật ✅ HOÀN THÀNH
- ✅ authMiddleware.js - Cập nhật để sử dụng Sequelize
- ✅ roleMiddleware.js - Cập nhật để sử dụng Sequelize
- ✅ errorHandler.js - Thêm xử lý Sequelize errors
- ✅ validator.js - Thay `isMongoId()` bằng `isInt()`

## Cần hoàn thành

### 6. Cấu hình Environment Variables
Thêm vào file `.env`:
```env
# MySQL Configuration
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=smart_inventory
MYSQL_USER=root
MYSQL_PASSWORD=your_password

# Hoặc sử dụng tên biến khác
DB_HOST=localhost
DB_PORT=3306
DB_NAME=smart_inventory
DB_USER=root
DB_PASSWORD=your_password
```

### 7. Tạo Database
Tạo database MySQL trước khi chạy ứng dụng:
```sql
CREATE DATABASE smart_inventory CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 8. Migration dữ liệu (nếu có)
Nếu có dữ liệu trong MongoDB, cần tạo script migration để chuyển dữ liệu sang MySQL.

## Lưu ý quan trọng

### Khác biệt giữa Mongoose và Sequelize

1. **ID Fields**
   - MongoDB: `_id` (ObjectId)
   - MySQL: `id` (INTEGER AUTO_INCREMENT)

2. **References**
   - Mongoose: `mongoose.Schema.Types.ObjectId`
   - Sequelize: `DataTypes.INTEGER` với `references`

3. **Nested Objects**
   - Mongoose: Có thể lưu nested objects trực tiếp
   - Sequelize: Sử dụng `DataTypes.JSON` cho nested objects

4. **Arrays**
   - Mongoose: `[String]` hoặc `[{...}]`
   - Sequelize: `DataTypes.JSON` hoặc tạo bảng riêng

5. **Populate vs Include**
   - Mongoose: `.populate('field')`
   - Sequelize: `include: [{ model: Model, as: 'alias' }]`

6. **Queries**
   - Mongoose: `Model.find({ field: value })`
   - Sequelize: `Model.findAll({ where: { field: value } })`

## Các bước tiếp theo

1. ✅ Hoàn thành chuyển đổi các models
2. ✅ Cập nhật tất cả controllers
3. ✅ Cập nhật middleware và validators
4. ⏳ Cấu hình Environment Variables (MySQL connection)
5. ⏳ Tạo Database MySQL
6. ⏳ Test từng chức năng
7. ⏳ Migration dữ liệu (nếu cần)
8. ⏳ Deploy và kiểm tra

## Lưu ý khi cập nhật Controllers

Khi cập nhật controllers, cần thay đổi:

1. **Import models**: 
   ```javascript
   // Cũ (Mongoose)
   const User = require("../models/User");
   
   // Mới (Sequelize)
   const { User } = require("../models");
   ```

2. **Queries**:
   ```javascript
   // Cũ
   const users = await User.find({ role: "ADMIN" });
   const user = await User.findById(id);
   const user = await User.findOne({ username });
   
   // Mới
   const users = await User.findAll({ where: { role: "ADMIN" } });
   const user = await User.findByPk(id);
   const user = await User.findOne({ where: { username } });
   ```

3. **Populate → Include**:
   ```javascript
   // Cũ
   const receipt = await GoodsReceipt.findById(id)
     .populate("warehouse")
     .populate("supplier");
   
   // Mới
   const receipt = await GoodsReceipt.findByPk(id, {
     include: [
       { model: Warehouse, as: "warehouse" },
       { model: Supplier, as: "supplier" }
     ]
   });
   ```

4. **ID fields**:
   ```javascript
   // Cũ: _id (ObjectId)
   const id = user._id;
   
   // Mới: id (INTEGER)
   const id = user.id;
   ```

5. **Create/Update**:
   ```javascript
   // Cũ
   const user = await User.create({ username, password });
   await User.updateOne({ _id: id }, { fullName });
   
   // Mới
   const user = await User.create({ username, password });
   await User.update({ fullName }, { where: { id } });
   ```

6. **Delete**:
   ```javascript
   // Cũ
   await User.deleteOne({ _id: id });
   
   // Mới
   await User.destroy({ where: { id } });
   ```

## Hỗ trợ

Nếu gặp vấn đề, kiểm tra:
- Logs của Sequelize
- Cấu hình database connection
- Các quan hệ (associations) giữa models
- Các queries trong controllers


