# Ứng dụng Android - Hệ thống Kiểm Kê Tài Sản

Ứng dụng Android native được phát triển bằng **Kotlin** và **Android Studio** để quản lý và kiểm kê tài sản, tích hợp với máy quét UHF RFID và kết nối với backend API.

## 📋 Mục lục

- [Yêu cầu hệ thống](#yêu-cầu-hệ-thống)
- [Cài đặt](#cài-đặt)
- [Cấu hình](#cấu-hình)
- [Cấu trúc Project](#cấu-trúc-project)
- [Tính năng](#tính-năng)
- [API Endpoints](#api-endpoints)
- [Hướng dẫn sử dụng](#hướng-dẫn-sử-dụng)
- [Troubleshooting](#troubleshooting)
- [Phát triển tiếp](#phát-triển-tiếp)

---

## 🔧 Yêu cầu hệ thống

### Phần mềm

- **Android Studio**: Hedgehog (2023.1.1) hoặc mới hơn
- **JDK**: 8 hoặc cao hơn
- **Android SDK**:
  - Minimum SDK: 24 (Android 7.0 Nougat)
  - Target SDK: 34 (Android 14)
  - Compile SDK: 34

### Phần cứng (để test)

- **Android Emulator**: Android 7.0+ hoặc
- **Thiết bị Android thật**: Android 7.0+ với USB Debugging enabled
- **Máy quét UHF RFID**: Hỗ trợ AutoID SDK (tùy chọn, để test tính năng quét)

### Backend

- Backend API đang chạy và có thể truy cập được
- Mặc định: `http://localhost:8000/api` (hoặc IP máy tính của bạn)

---

## 📦 Cài đặt

### Bước 1: Mở project trong Android Studio

1. Mở **Android Studio**
2. Chọn `File > Open`
3. Chọn thư mục `android-app`
4. Đợi Android Studio sync project và download dependencies

### Bước 2: Cấu hình API URL

Mở file `app/src/main/java/com/assetinventory/data/api/RetrofitClient.kt`:

```kotlin
private const val BASE_URL = "http://YOUR_IP:8000/api/"
```

**Cấu hình theo môi trường:**

- **Android Emulator**:

  ```kotlin
  private const val BASE_URL = "http://10.0.2.2:8000/api/"
  ```

  > `10.0.2.2` là địa chỉ đặc biệt để emulator trỏ đến `localhost` của máy host

- **Thiết bị thật**:

  ```kotlin
  private const val BASE_URL = "http://192.168.x.x:8000/api/"
  ```

  > Thay `192.168.x.x` bằng IP thực của máy tính chạy backend

  **Cách tìm IP máy tính:**

  - Windows: Mở Command Prompt, gõ `ipconfig`, tìm `IPv4 Address`
  - Mac/Linux: Mở Terminal, gõ `ifconfig` hoặc `ip addr`, tìm IP của adapter mạng

### Bước 3: Sync Gradle

- Android Studio sẽ tự động sync khi mở project
- Nếu có thông báo, click `Sync Now` hoặc `File > Sync Project with Gradle Files`

### Bước 4: Build và chạy ứng dụng

1. **Kết nối thiết bị:**

   - Kết nối thiết bị Android qua USB và bật USB Debugging, hoặc
   - Khởi động Android Emulator từ Android Studio

2. **Chạy ứng dụng:**

   - Click nút `Run` (▶️) trên toolbar
   - Hoặc nhấn `Shift + F10` (Windows/Linux) / `Ctrl + R` (Mac)
   - Hoặc chọn `Run > Run 'app'`

3. **Chọn thiết bị:**
   - Chọn thiết bị từ danh sách hiển thị
   - Click `OK` để build và cài đặt ứng dụng

---

## ⚙️ Cấu hình

### Network Security

Ứng dụng đã được cấu hình để cho phép kết nối HTTP (cleartext traffic) trong `AndroidManifest.xml`:

```xml
<application
    android:usesCleartextTraffic="true"
    ...>
```

> **Lưu ý**: Khi deploy production, nên sử dụng HTTPS và tắt `usesCleartextTraffic`

### Permissions

Ứng dụng yêu cầu các quyền sau (đã khai báo trong `AndroidManifest.xml`):

- `INTERNET` - Kết nối mạng
- `ACCESS_NETWORK_STATE` - Kiểm tra trạng thái mạng
- `BLUETOOTH` - Kết nối máy quét UHF (nếu sử dụng)
- `BLUETOOTH_ADMIN` - Quản lý Bluetooth

### UHF Scanner SDK

Ứng dụng tích hợp **AutoID UHF Scanner SDK** từ file `libs/autoid-scanner-sdk.jar` để hỗ trợ quét RFID tags.

---

## 📁 Cấu trúc Project

```
android-app/
├── app/
│   ├── src/
│   │   └── main/
│   │       ├── java/com/assetinventory/
│   │       │   ├── data/
│   │       │   │   ├── api/              # API service và Retrofit client
│   │       │   │   │   ├── ApiService.kt      # Định nghĩa API endpoints
│   │       │   │   │   └── RetrofitClient.kt  # Cấu hình Retrofit
│   │       │   │   └── models/            # Data models
│   │       │   │       ├── Asset.kt
│   │       │   │       ├── InventorySheet.kt
│   │       │   │       ├── User.kt
│   │       │   │       └── ...
│   │       │   ├── ui/
│   │       │   │   ├── auth/              # Màn hình đăng nhập
│   │       │   │   │   └── LoginActivity.kt
│   │       │   │   ├── main/              # Main Activity
│   │       │   │   │   └── MainActivity.kt
│   │       │   │   ├── assets/           # Quản lý tài sản
│   │       │   │   │   ├── AssetListFragment.kt
│   │       │   │   │   ├── AssetAdapter.kt
│   │       │   │   │   └── AssetFormDialogFragment.kt
│   │       │   │   └── sheets/           # Quản lý phiếu kiểm kê
│   │       │   │       ├── SheetListFragment.kt
│   │       │   │       ├── SheetDetailFragment.kt
│   │       │   │       ├── CreateSheetFragment.kt
│   │       │   │       ├── ExtraScannedFragment.kt
│   │       │   │       └── ...
│   │       │   └── utils/                # Utilities
│   │       │       ├── PreferencesHelper.kt
│   │       │       └── UhfScannerManager.kt
│   │       ├── res/
│   │       │   ├── layout/               # XML layouts
│   │       │   ├── values/               # Strings, colors, themes
│   │       │   └── menu/                 # Menu resources
│   │       └── AndroidManifest.xml
│   ├── libs/
│   │   └── autoid-scanner-sdk.jar        # UHF Scanner SDK
│   └── build.gradle.kts
├── build.gradle.kts
├── settings.gradle.kts
└── README.md
```

---

## ✨ Tính năng

### 🔐 Authentication (Xác thực)

- ✅ Đăng nhập với username/password
- ✅ Đăng ký tài khoản mới
- ✅ Lưu trữ token và thông tin user (SharedPreferences)
- ✅ Tự động đăng xuất khi token hết hạn (401)
- ✅ Đăng xuất thủ công

### 📦 Quản lý Tài sản (Asset Management)

- ✅ **Danh sách tài sản** với pagination
- ✅ **Tìm kiếm** tài sản theo mã, tên
- ✅ **Lọc** theo nhà máy, khu vực, bộ phận
- ✅ **Thêm** tài sản mới
- ✅ **Sửa** thông tin tài sản
- ✅ **Xóa** tài sản
- ✅ **Pull to refresh** để làm mới danh sách
- ✅ Hiển thị thông tin chi tiết: mã tài sản, tên, nhà máy, khu vực, bộ phận

### 📋 Quản lý Phiếu Kiểm Kê (Inventory Sheets)

- ✅ **Danh sách phiếu kiểm kê** với tìm kiếm và lọc
- ✅ **Tạo phiếu kiểm kê mới** với:
  - Mã phiếu, tên phiếu
  - Chọn nhà máy, khu vực, bộ phận
  - Gán người kiểm kê cho từng khu vực/bộ phận
  - Ghi chú
- ✅ **Xem chi tiết phiếu kiểm kê**:
  - Tổng quan: tổng số, đã kiểm, chưa kiểm, tỷ lệ hoàn thành
  - Danh sách tài sản với trạng thái (đã kiểm/chưa kiểm)
  - Lọc theo trạng thái
  - Tìm kiếm tài sản trong phiếu
- ✅ **Khóa/Mở khóa phiếu** (Lock/Unlock)
- ✅ **Xóa phiếu** (chỉ khi chưa khóa)
- ✅ **Quét RFID** để kiểm kê tài sản:
  - Quét đơn lẻ bằng trigger button
  - Quét hàng loạt (batch scan)
  - Hiển thị kết quả quét real-time
- ✅ **Quản lý tài sản quét thừa** (Extra Scanned):
  - Xem danh sách tài sản quét thừa
  - Xóa từng tài sản hoặc xóa tất cả

### 🔍 Quét UHF RFID

- ✅ **Tích hợp AutoID UHF Scanner SDK**
- ✅ **Quét đơn lẻ**: Nhấn trigger để quét một tag
- ✅ **Quét hàng loạt**: Quét nhiều tags liên tiếp
- ✅ **Xử lý kết quả quét**:
  - Tự động tìm tài sản theo EPC code
  - Cập nhật trạng thái kiểm kê
  - Hiển thị thông báo thành công/lỗi
  - Quản lý tài sản không tìm thấy (extra scanned)
- ✅ **Hỗ trợ hardware trigger** trên máy quét chuyên dụng

### 🎨 Giao diện người dùng

- ✅ **Material Design** UI components
- ✅ **Bottom Navigation** để chuyển đổi giữa các màn hình
- ✅ **Swipe to Refresh** để làm mới dữ liệu
- ✅ **RecyclerView** với adapter tối ưu
- ✅ **Dialog** cho form nhập liệu
- ✅ **Toast messages** cho thông báo
- ✅ **Loading indicators** khi tải dữ liệu
- ✅ **Error handling** với thông báo rõ ràng

---

## 🌐 API Endpoints

### Authentication

- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `GET /api/auth/me` - Lấy thông tin user hiện tại

### Assets (Tài sản)

- `GET /api/assets` - Lấy danh sách tài sản (có pagination, search, filter)
- `GET /api/assets/{id}` - Lấy chi tiết tài sản
- `POST /api/assets` - Tạo tài sản mới
- `PUT /api/assets/{id}` - Cập nhật tài sản
- `DELETE /api/assets/{id}` - Xóa tài sản
- `GET /api/assets/factories` - Lấy danh sách nhà máy
- `GET /api/assets/meta/{factory}` - Lấy metadata (areas, departments) theo nhà máy
- `GET /api/assets/meta` - Lấy tất cả metadata
- `GET /api/assets/export` - Xuất Excel (tùy chọn)

### Inventory Sheets (Phiếu kiểm kê)

- `GET /api/inventory-sheets` - Lấy danh sách phiếu
- `GET /api/inventory-sheets/search` - Tìm kiếm phiếu (filter)
- `GET /api/inventory-sheets/{id}` - Lấy chi tiết phiếu
- `POST /api/inventory-sheets` - Tạo phiếu mới
- `PATCH /api/inventory-sheets/{id}/lock` - Khóa phiếu
- `PATCH /api/inventory-sheets/{id}/unlock` - Mở khóa phiếu
- `DELETE /api/inventory-sheets/{id}` - Xóa phiếu
- `GET /api/inventory-sheets/{sheetId}/summary` - Lấy tổng quan phiếu
- `GET /api/inventory-sheets/{sheetId}/assets` - Lấy danh sách tài sản trong phiếu
- `GET /api/inventory-sheets/{sheetId}/assets/grouped` - Lấy tài sản nhóm theo trạng thái

### Inventory Checks (Kiểm kê)

- `POST /api/inventory-checks` - Cập nhật trạng thái kiểm kê
- `POST /api/inventory-checks/batch-by-epc` - Kiểm kê hàng loạt theo EPC

### Extra Scanned (Tài sản quét thừa)

- `GET /api/inventory-sheets/{sheetId}/extra-scanned` - Lấy danh sách tài sản quét thừa
- `DELETE /api/inventory-sheets/{sheetId}/extra-scanned/{assetId}` - Xóa một tài sản quét thừa
- `DELETE /api/inventory-sheets/{sheetId}/extra-scanned` - Xóa tất cả tài sản quét thừa

### Users (Người dùng)

- `GET /api/users` - Lấy danh sách users (admin only)

---

## 📱 Hướng dẫn sử dụng

### Đăng nhập

1. Mở ứng dụng
2. Nhập **username** và **password**
3. Click **Đăng nhập**
4. Nếu thành công, sẽ chuyển đến màn hình chính

### Quản lý Tài sản

1. Chọn tab **"Tài sản"** ở bottom navigation
2. **Tìm kiếm**: Nhập từ khóa vào ô tìm kiếm
3. **Lọc**: Chọn nhà máy, khu vực, bộ phận từ dropdown
4. **Thêm tài sản**: Click nút **+** (FAB), điền form và lưu
5. **Sửa/Xóa**: Click vào tài sản để xem chi tiết và thao tác

### Tạo Phiếu Kiểm Kê

1. Chọn tab **"Phiếu kiểm kê"** ở bottom navigation
2. Click nút **+** (FAB) để tạo phiếu mới
3. Điền thông tin:
   - Mã phiếu (bắt buộc)
   - Tên phiếu (bắt buộc)
   - Chọn nhà máy
   - Chọn khu vực và bộ phận
   - Gán người kiểm kê (tùy chọn)
   - Ghi chú (tùy chọn)
4. Click **Tạo phiếu**

### Kiểm kê Tài sản

1. Chọn một phiếu kiểm kê từ danh sách
2. Màn hình chi tiết hiển thị:
   - Tổng quan: số lượng đã kiểm/chưa kiểm
   - Danh sách tài sản
3. **Quét RFID**:
   - Nhấn **trigger button** trên máy quét (hoặc nút quét trên màn hình)
   - Ứng dụng sẽ tự động tìm và đánh dấu tài sản đã kiểm
   - Tài sản quét thừa sẽ được lưu vào "Extra Scanned"
4. **Quét hàng loạt**: Chọn chế độ batch scan để quét nhiều tags liên tiếp
5. **Lọc**: Chọn "Chưa kiểm" để chỉ hiển thị tài sản chưa kiểm
6. **Tìm kiếm**: Nhập mã tài sản để tìm nhanh

### Quản lý Extra Scanned

1. Trong màn hình chi tiết phiếu, click **"Tài sản quét thừa"**
2. Xem danh sách các tài sản không thuộc phiếu nhưng đã được quét
3. **Xóa**: Swipe left hoặc click nút xóa để xóa từng item
4. **Xóa tất cả**: Click nút "Xóa tất cả" (nếu có)

### Khóa/Mở khóa Phiếu

1. Trong màn hình chi tiết phiếu
2. Click nút **"Khóa phiếu"** để khóa (không thể chỉnh sửa sau khi khóa)
3. Click **"Mở khóa phiếu"** để mở khóa lại (chỉ admin)

---

## 🔧 Troubleshooting

### Lỗi kết nối API

**Triệu chứng**: Không thể đăng nhập hoặc load dữ liệu

**Giải pháp**:

1. ✅ Kiểm tra backend đang chạy:

   ```bash
   # Test trên trình duyệt hoặc Postman
   http://YOUR_IP:8000/api/assets/factories
   ```

2. ✅ Kiểm tra IP/URL trong `RetrofitClient.kt`:

   - Emulator: `http://10.0.2.2:8000/api/`
   - Thiết bị thật: `http://192.168.x.x:8000/api/` (IP máy tính)

3. ✅ Kiểm tra firewall trên máy tính:

   - Cho phép port 8000 trong Windows Firewall
   - Đảm bảo backend chấp nhận kết nối từ mạng LAN

4. ✅ Kiểm tra thiết bị và máy tính cùng mạng WiFi:

   - Thiết bị Android và máy tính phải cùng một mạng LAN

5. ✅ Kiểm tra log trong Android Studio Logcat:
   - Tìm các lỗi network hoặc HTTP
   - Kiểm tra response code và error message

### Lỗi build

**Triệu chứng**: Project không build được

**Giải pháp**:

1. ✅ Sync lại Gradle:

   - `File > Sync Project with Gradle Files`

2. ✅ Clean và Rebuild:

   - `Build > Clean Project`
   - `Build > Rebuild Project`

3. ✅ Invalidate Caches:

   - `File > Invalidate Caches / Restart`

4. ✅ Kiểm tra JDK version:
   - `File > Project Structure > SDK Location`
   - Đảm bảo JDK 8+ được cấu hình

### Lỗi UHF Scanner

**Triệu chứng**: Không quét được RFID tags

**Giải pháp**:

1. ✅ Kiểm tra máy quét đã kết nối:

   - Bluetooth đã bật
   - Máy quét đã pair với thiết bị

2. ✅ Kiểm tra SDK:

   - File `libs/autoid-scanner-sdk.jar` tồn tại
   - Đã được thêm vào dependencies trong `build.gradle.kts`

3. ✅ Kiểm tra permissions:

   - BLUETOOTH và BLUETOOTH_ADMIN đã được cấp

4. ✅ Kiểm tra log:
   - Xem Logcat để tìm lỗi từ scanner SDK

### Lỗi Authentication

**Triệu chứng**: Tự động đăng xuất hoặc không lưu được token

**Giải pháp**:

1. ✅ Kiểm tra SharedPreferences:

   - Token và user info được lưu đúng

2. ✅ Kiểm tra API response:

   - Token được trả về từ backend
   - Format token đúng (Bearer token)

3. ✅ Kiểm tra 401 Unauthorized:
   - Token hết hạn → cần đăng nhập lại
   - Token không hợp lệ → kiểm tra backend

---

## 🚀 Phát triển tiếp

Các tính năng có thể thêm trong tương lai:

### Tính năng đề xuất

- [ ] **Offline mode**: Lưu dữ liệu local với Room Database
- [ ] **Sync**: Đồng bộ dữ liệu khi có kết nối mạng
- [ ] **Export**: Xuất Excel từ ứng dụng
- [ ] **Barcode Scanner**: Quét barcode thay vì chỉ RFID
- [ ] **Camera**: Chụp ảnh tài sản
- [ ] **GPS**: Ghi nhận vị trí khi kiểm kê
- [ ] **Push Notifications**: Thông báo về phiếu kiểm kê mới
- [ ] **Multi-language**: Hỗ trợ đa ngôn ngữ
- [ ] **Dark mode**: Chế độ tối
- [ ] **Statistics**: Thống kê và báo cáo
- [ ] **User Management**: Quản lý người dùng (admin)
- [ ] **Audit Log**: Xem lịch sử thay đổi

### Cải thiện kỹ thuật

- [ ] **Unit Tests**: Viết test cho các components
- [ ] **UI Tests**: Test tự động giao diện
- [ ] **Code Coverage**: Đảm bảo coverage > 80%
- [ ] **CI/CD**: Tự động build và deploy
- [ ] **ProGuard**: Tối ưu kích thước APK
- [ ] **Performance**: Tối ưu hiệu suất và memory

---

## 📝 Lưu ý quan trọng

1. **Network Security**:

   - Ứng dụng hiện tại cho phép HTTP (cleartext traffic) để dễ dàng test
   - **Khi deploy production**, bắt buộc phải:
     - Sử dụng HTTPS
     - Tắt `usesCleartextTraffic` trong `AndroidManifest.xml`
     - Cấu hình Network Security Config

2. **API Base URL**:

   - Luôn kiểm tra và cập nhật `BASE_URL` trong `RetrofitClient.kt` trước khi build
   - Không commit IP cá nhân vào Git

3. **UHF Scanner SDK**:

   - SDK được cung cấp dưới dạng JAR file local
   - Đảm bảo file `autoid-scanner-sdk.jar` tồn tại trong `libs/`
   - Liên hệ nhà cung cấp SDK để có bản mới nhất

4. **Permissions**:

   - Một số tính năng yêu cầu runtime permissions (Android 6.0+)
   - Cần implement permission request nếu thêm tính năng mới

5. **Testing**:
   - Test trên nhiều thiết bị và Android versions khác nhau
   - Test với cả emulator và thiết bị thật
   - Test với các điều kiện mạng khác nhau (WiFi, 4G, offline)

---

## 👥 Tác giả

Phát triển cho **Hệ thống Kiểm Kê Tài Sản SHINGTAK**

---

## 📄 License

[Thêm thông tin license nếu có]

---

## 📞 Hỗ trợ

Nếu gặp vấn đề hoặc có câu hỏi, vui lòng liên hệ :

- ZALO : 0983154304
- Liên hệ team phát triển
- Xem documentation của backend API

---

**Phiên bản**: 1.0  
**Cập nhật lần cuối**: 2024
