# TÀI LIỆU PHÂN QUYỀN NGƯỜI DÙNG

## Tổng quan
Hệ thống quản lý kho có 7 vai trò người dùng với các quyền hạn khác nhau. Tài liệu này mô tả chi tiết chức năng và quyền hạn của từng role.

---

## 1. ADMIN - Quản trị hệ thống

### Quyền truy cập menu:
- ✅ **Tất cả các menu** (Dashboard, Kho hàng, Sản phẩm, Danh mục, Nhà cung cấp, Đại lý, Phân xưởng, Người dùng, Đơn đặt hàng, Lệnh sản xuất, Phiếu nhập, Phiếu xuất, Kiểm kê, Thẻ kho, Báo cáo)

### Quyền thực hiện:
- ✅ **Quản lý người dùng**: Tạo, sửa, xóa người dùng, phân quyền
- ✅ **Quản lý kho hàng**: Tạo, sửa, xóa kho
- ✅ **Quản lý danh mục**: Tạo, sửa, xóa danh mục
- ✅ **Quản lý nhà cung cấp**: Tạo, sửa, xóa nhà cung cấp
- ✅ **Quản lý đại lý**: Tạo, sửa, xóa đại lý
- ✅ **Quản lý phân xưởng**: Tạo, sửa, xóa phân xưởng
- ✅ **Tạo lệnh sản xuất**: Có thể tạo lệnh sản xuất
- ✅ **Duyệt lệnh sản xuất**: Có thể duyệt lệnh sản xuất (thay thế DIRECTOR)
- ✅ **Tạo phiếu nhập/xuất**: Có thể tạo phiếu cho tất cả loại kho
- ✅ **Duyệt phiếu xuất**: Có thể duyệt tất cả loại phiếu xuất (PRODUCTION, SALE)
- ✅ **Xác nhận phiếu nhập**: Có thể xác nhận phiếu nhập (thay thế MANAGER)
- ✅ **Hoàn thành phiếu nhập/xuất**: Có thể hoàn thành phiếu (thay thế WAREHOUSE_KEEPER)
- ✅ **Kiểm kê**: Tạo, thực hiện, duyệt kiểm kê
- ✅ **Xem báo cáo**: Xem tất cả các báo cáo

### Mục đích sử dụng:
- Quản trị viên hệ thống
- Người có quyền cao nhất, có thể thực hiện mọi thao tác

---

## 2. MANAGER - Người quản lý kho

### Quyền truy cập menu:
- ✅ Dashboard
- ✅ Kho hàng
- ✅ Sản phẩm
- ✅ Danh mục
- ✅ Nhà cung cấp
- ✅ Phân xưởng
- ✅ Đơn đặt hàng
- ✅ Lệnh sản xuất
- ✅ Phiếu nhập
- ✅ Phiếu xuất
- ✅ Kiểm kê
- ✅ Thẻ kho
- ✅ Báo cáo
- ❌ Đại lý (chỉ SALES)
- ❌ Người dùng (chỉ ADMIN)

### Quyền thực hiện:
- ✅ **Quản lý kho hàng**: Tạo, sửa, xóa kho
- ✅ **Quản lý danh mục**: Tạo, sửa, xóa danh mục
- ✅ **Quản lý nhà cung cấp**: Tạo, sửa, xóa nhà cung cấp
- ✅ **Quản lý phân xưởng**: Tạo, sửa, xóa phân xưởng
- ✅ **Tạo đơn đặt hàng**: Tạo đơn đặt hàng từ nhà cung cấp
- ✅ **Tạo lệnh sản xuất**: Có thể tạo lệnh sản xuất
- ✅ **Tạo phiếu nhập/xuất**: Có thể tạo phiếu cho tất cả loại kho
- ✅ **Xác nhận phiếu nhập**: Có thể xác nhận phiếu nhập (chuyển từ PENDING → CONFIRMED)
- ✅ **Kiểm kê**: Tạo, thực hiện, duyệt kiểm kê
- ✅ **Xem báo cáo**: Xem các báo cáo
- ❌ **Duyệt lệnh sản xuất**: Không có quyền (chỉ DIRECTOR/ADMIN)
- ❌ **Duyệt phiếu xuất**: Không có quyền (chỉ DIRECTOR/SALES/ADMIN)
- ❌ **Hoàn thành phiếu**: Không có quyền (chỉ WAREHOUSE_KEEPER/ADMIN)

### Mục đích sử dụng:
- Quản lý kho chính
- Điều phối hoạt động kho
- Xác nhận các phiếu nhập

---

## 3. WAREHOUSE_KEEPER - Thủ kho

### Quyền truy cập menu:
- ✅ Dashboard
- ✅ Sản phẩm
- ✅ Phiếu nhập
- ✅ Phiếu xuất
- ✅ Kiểm kê
- ✅ Thẻ kho
- ❌ Tất cả menu quản lý khác

### Quyền thực hiện:
- ✅ **Xem sản phẩm**: Xem danh sách sản phẩm, tồn kho
- ✅ **Tạo phiếu nhập/xuất**: Có thể tạo phiếu (nhưng cần được duyệt)
- ✅ **Hoàn thành phiếu nhập**: Hoàn thành phiếu nhập (cập nhật tồn kho thực tế)
- ✅ **Hoàn thành phiếu xuất**: Hoàn thành phiếu xuất (cập nhật tồn kho thực tế)
- ✅ **Kiểm kê**: Tạo và thực hiện kiểm kê
- ✅ **Xem thẻ kho**: Xem lịch sử giao dịch kho
- ❌ **Duyệt phiếu**: Không có quyền duyệt
- ❌ **Xác nhận phiếu nhập**: Không có quyền (chỉ MANAGER/ADMIN)
- ❌ **Quản lý kho/danh mục**: Không có quyền

### Mục đích sử dụng:
- Thủ kho thực tế
- Thực hiện các thao tác xuất/nhập kho
- Hoàn thành các phiếu đã được duyệt

---

## 4. ACCOUNTANT - Kế toán

### Quyền truy cập menu:
- ✅ Dashboard
- ✅ Sản phẩm
- ✅ Phiếu nhập
- ✅ Phiếu xuất
- ✅ Thẻ kho
- ✅ Báo cáo
- ❌ Tất cả menu quản lý khác

### Quyền thực hiện:
- ✅ **Xem sản phẩm**: Xem danh sách sản phẩm, tồn kho
- ✅ **Xem phiếu nhập/xuất**: Xem tất cả phiếu nhập/xuất
- ✅ **Xem thẻ kho**: Xem lịch sử giao dịch kho
- ✅ **Xem báo cáo**: Xem các báo cáo tài chính, tồn kho
- ❌ **Tạo/sửa phiếu**: Không có quyền
- ❌ **Duyệt phiếu**: Không có quyền
- ❌ **Quản lý**: Không có quyền quản lý

### Mục đích sử dụng:
- Kế toán viên
- Theo dõi, kiểm tra số liệu
- Lập báo cáo tài chính

---

## 5. SALES - Bộ phận kinh doanh

### Quyền truy cập menu:
- ✅ Dashboard
- ✅ Sản phẩm
- ✅ Đại lý
- ✅ Phiếu nhập (kho thành phẩm)
- ✅ Phiếu xuất (kho thành phẩm)
- ✅ Thẻ kho
- ❌ Tất cả menu quản lý khác

### Quyền thực hiện:
- ✅ **Quản lý đại lý**: Tạo, sửa, xóa đại lý
- ✅ **Tạo phiếu nhập**: Chỉ cho kho thành phẩm (nhập từ phân xưởng)
- ✅ **Tạo phiếu xuất**: Chỉ cho kho thành phẩm (xuất cho đại lý/khách hàng)
- ✅ **Duyệt phiếu xuất**: Duyệt phiếu xuất bán hàng (SALE type)
- ✅ **Xem thẻ kho**: Xem lịch sử giao dịch kho
- ❌ **Tạo phiếu cho kho nguyên liệu**: Không có quyền (chỉ SUPPLY)
- ❌ **Duyệt phiếu xuất sản xuất**: Không có quyền (chỉ DIRECTOR)
- ❌ **Quản lý kho/danh mục**: Không có quyền

### Mục đích sử dụng:
- Nhân viên kinh doanh
- Quản lý đại lý
- Xử lý đơn hàng, xuất kho thành phẩm

---

## 6. SUPPLY - Phòng cung ứng

### Quyền truy cập menu:
- ✅ Dashboard
- ✅ Sản phẩm
- ✅ Nhà cung cấp
- ✅ Phân xưởng
- ✅ Đơn đặt hàng
- ✅ Lệnh sản xuất
- ✅ Phiếu nhập (kho nguyên liệu/nhiên liệu/phụ tùng)
- ✅ Phiếu xuất (kho nguyên liệu/nhiên liệu/phụ tùng)
- ✅ Thẻ kho
- ❌ Tất cả menu quản lý khác

### Quyền thực hiện:
- ✅ **Quản lý nhà cung cấp**: Tạo, sửa, xóa nhà cung cấp
- ✅ **Quản lý phân xưởng**: Tạo, sửa, xóa phân xưởng
- ✅ **Tạo đơn đặt hàng**: Tạo đơn đặt hàng từ nhà cung cấp
- ✅ **Tạo lệnh sản xuất**: Có thể tạo lệnh sản xuất
- ✅ **Tạo phiếu nhập**: Chỉ cho kho nguyên liệu/nhiên liệu/phụ tùng (nhập từ nhà cung cấp)
- ✅ **Tạo phiếu xuất**: Chỉ cho kho nguyên liệu/nhiên liệu/phụ tùng (xuất theo lệnh sản xuất)
- ✅ **Xem thẻ kho**: Xem lịch sử giao dịch kho
- ❌ **Duyệt lệnh sản xuất**: Không có quyền (chỉ DIRECTOR/ADMIN)
- ❌ **Duyệt phiếu xuất**: Không có quyền (chỉ DIRECTOR/ADMIN)
- ❌ **Tạo phiếu cho kho thành phẩm**: Không có quyền (chỉ SALES)

### Mục đích sử dụng:
- Nhân viên phòng cung ứng
- Quản lý nhà cung cấp
- Xử lý đơn đặt hàng, nhập nguyên liệu
- Tạo lệnh sản xuất

---

## 7. DIRECTOR - Ban giám đốc

### Quyền truy cập menu:
- ✅ Dashboard
- ✅ Sản phẩm
- ✅ Lệnh sản xuất
- ✅ Phiếu nhập
- ✅ Phiếu xuất
- ✅ Thẻ kho
- ❌ Tất cả menu quản lý khác

### Quyền thực hiện:
- ✅ **Duyệt lệnh sản xuất**: Duyệt lệnh sản xuất (chuyển từ PENDING → APPROVED)
- ✅ **Duyệt phiếu xuất**: 
  - Duyệt phiếu xuất sản xuất (PRODUCTION type)
  - Duyệt phiếu xuất bán hàng (SALE type)
- ✅ **Xem tất cả phiếu**: Xem tất cả phiếu nhập/xuất
- ✅ **Xem thẻ kho**: Xem lịch sử giao dịch kho
- ❌ **Tạo phiếu**: Không có quyền tạo trực tiếp (phải qua SUPPLY/SALES)
- ❌ **Quản lý**: Không có quyền quản lý kho/danh mục

### Mục đích sử dụng:
- Ban giám đốc
- Duyệt các lệnh sản xuất quan trọng
- Duyệt các phiếu xuất lớn

---

## TÓM TẮT QUYỀN HẠN THEO CHỨC NĂNG

### Quản lý cơ bản (Kho, Danh mục, Sản phẩm):
- **ADMIN, MANAGER**: Đầy đủ quyền

### Quản lý đối tác:
- **Nhà cung cấp**: ADMIN, MANAGER, SUPPLY
- **Đại lý**: ADMIN, MANAGER, SALES
- **Phân xưởng**: ADMIN, MANAGER, SUPPLY

### Đơn đặt hàng:
- **Tạo**: ADMIN, MANAGER, SUPPLY
- **Xem**: Tất cả (ALL)

### Lệnh sản xuất:
- **Tạo**: ADMIN, MANAGER, SUPPLY, DIRECTOR
- **Duyệt**: ADMIN, DIRECTOR

### Phiếu nhập:
- **Tạo (kho thành phẩm)**: ADMIN, MANAGER, SALES
- **Tạo (kho nguyên liệu)**: ADMIN, MANAGER, SUPPLY
- **Xác nhận**: ADMIN, MANAGER
- **Hoàn thành**: ADMIN, WAREHOUSE_KEEPER

### Phiếu xuất:
- **Tạo (kho thành phẩm)**: ADMIN, MANAGER, SALES
- **Tạo (kho nguyên liệu)**: ADMIN, MANAGER, SUPPLY
- **Duyệt (sản xuất)**: ADMIN, DIRECTOR
- **Duyệt (bán hàng)**: ADMIN, DIRECTOR, SALES
- **Hoàn thành**: ADMIN, WAREHOUSE_KEEPER

### Kiểm kê:
- **Tạo/Thực hiện**: ADMIN, MANAGER, WAREHOUSE_KEEPER

### Báo cáo:
- **Xem**: ADMIN, MANAGER, ACCOUNTANT

---

## HƯỚNG DẪN TEST

### Test với từng role:

1. **ADMIN**: Đăng nhập và kiểm tra có thể truy cập tất cả menu và thực hiện tất cả thao tác
2. **MANAGER**: Kiểm tra có thể quản lý kho, xác nhận phiếu nhập, nhưng không duyệt lệnh sản xuất
3. **WAREHOUSE_KEEPER**: Kiểm tra chỉ thấy menu cơ bản, có thể hoàn thành phiếu nhưng không duyệt
4. **ACCOUNTANT**: Kiểm tra chỉ thấy menu xem, không thể tạo/sửa
5. **SALES**: Kiểm tra chỉ thấy menu liên quan đến kho thành phẩm và đại lý
6. **SUPPLY**: Kiểm tra chỉ thấy menu liên quan đến kho nguyên liệu và nhà cung cấp
7. **DIRECTOR**: Kiểm tra có thể duyệt lệnh sản xuất và phiếu xuất, nhưng không tạo trực tiếp

### Test quyền duyệt:
- Tạo lệnh sản xuất với SUPPLY → Chỉ DIRECTOR/ADMIN duyệt được
- Tạo phiếu xuất sản xuất với SUPPLY → Chỉ DIRECTOR/ADMIN duyệt được
- Tạo phiếu xuất bán hàng với SALES → SALES/DIRECTOR/ADMIN duyệt được

### Test quyền hoàn thành:
- Xác nhận phiếu nhập với MANAGER → Chuyển sang CONFIRMED
- Hoàn thành phiếu nhập với WAREHOUSE_KEEPER → Cập nhật tồn kho
