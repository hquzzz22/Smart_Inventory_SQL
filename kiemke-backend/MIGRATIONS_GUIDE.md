# Hướng dẫn sử dụng Migrations

## Cài đặt

Đã cài đặt `sequelize-cli` và cấu hình sẵn. Các file cấu hình:
- `.sequelizerc`: Cấu hình đường dẫn
- `src/config/sequelize-cli-config.js`: Cấu hình kết nối database

## Các lệnh Migration

### 1. Chạy tất cả migrations (tạo tables)
```bash
npm run db:migrate
```

### 2. Xem trạng thái migrations
```bash
npm run db:migrate:status
```

### 3. Rollback migration cuối cùng
```bash
npm run db:migrate:undo
```

### 4. Rollback tất cả migrations
```bash
npm run db:migrate:undo:all
```

## Thứ tự Migration

Các migrations được chạy theo thứ tự timestamp:
1. Categories (không phụ thuộc)
2. Users (không có warehouseId foreign key ban đầu)
3. Warehouses (phụ thuộc Users)
4. Suppliers, Agents, Workshops (không phụ thuộc)
5. Products (phụ thuộc Categories, Warehouses)
6. PurchaseOrders (phụ thuộc Users, Warehouses, Suppliers, Agents)
7. ProductionOrders (phụ thuộc Users, Warehouses, Workshops)
8. GoodsReceipts (phụ thuộc nhiều)
9. GoodsIssues (phụ thuộc nhiều)
10. InventoryCards (phụ thuộc Products, Warehouses, Users)
11. StockTakings (phụ thuộc Warehouses, Users)
12. Add User-Warehouse foreign key (thêm foreign key warehouseId vào Users)

## Lưu ý

- **Đảm bảo MySQL đang chạy** và database `smart_inventory` đã được tạo trước khi chạy migrations
- Migrations sẽ tự động tạo bảng `SequelizeMeta` để theo dõi các migrations đã chạy
- Không sử dụng `sequelize.sync()` trong code, chỉ dùng migrations để quản lý schema

## Tạo Migration mới

Khi cần thay đổi schema, tạo migration mới:
```bash
npx sequelize-cli migration:generate --name describe-your-change
```

Sau đó chỉnh sửa file migration trong `src/migrations/` và chạy:
```bash
npm run db:migrate
```










