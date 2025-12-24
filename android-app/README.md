# Ứng dụng Android - Kiểm Kê Tài Sản

Ứng dụng Android native được phát triển bằng Kotlin và Android Studio để quản lý tài sản, kết nối với backend API hiện có.

## Yêu cầu

- Android Studio Hedgehog (2023.1.1) hoặc mới hơn
- JDK 8 hoặc cao hơn
- Android SDK 24+ (Android 7.0+)
- Backend API đang chạy (mặc định: `http://localhost:8000/api`)

## Cài đặt

1. **Mở project trong Android Studio:**
   - Mở Android Studio
   - Chọn `File > Open` và chọn thư mục `android-app`

2. **Cấu hình API URL:**
   - Mở file `app/src/main/java/com/assetinventory/data/api/RetrofitClient.kt`
   - Thay đổi `BASE_URL`:
     - Cho Android Emulator: `http://10.0.2.2:8000/api/` (đã cấu hình sẵn)
     - Cho thiết bị thật: Thay bằng IP máy tính của bạn, ví dụ: `http://192.168.1.100:8000/api/`

3. **Sync Gradle:**
   - Android Studio sẽ tự động sync, hoặc click `Sync Now` nếu có thông báo

4. **Chạy ứng dụng:**
   - Kết nối thiết bị Android hoặc khởi động Android Emulator
   - Click nút `Run` (Shift + F10) hoặc chọn `Run > Run 'app'`

## Cấu trúc Project

```
android-app/
├── app/
│   ├── src/
│   │   └── main/
│   │       ├── java/com/assetinventory/
│   │       │   ├── data/
│   │       │   │   ├── api/          # API service và Retrofit client
│   │       │   │   └── models/        # Data models (Asset, User, etc.)
│   │       │   ├── ui/
│   │       │   │   ├── auth/          # Login Activity
│   │       │   │   ├── main/          # Main Activity
│   │       │   │   └── assets/        # Asset management screens
│   │       │   └── utils/             # Utilities (PreferencesHelper)
│   │       ├── res/
│   │       │   ├── layout/            # XML layouts
│   │       │   ├── values/            # Strings, colors, themes
│   │       │   └── menu/              # Menu resources
│   │       └── AndroidManifest.xml
│   └── build.gradle.kts
├── build.gradle.kts
└── settings.gradle.kts
```

## Tính năng

- ✅ Đăng nhập/Đăng xuất
- ✅ Danh sách tài sản với tìm kiếm
- ✅ Thêm/Sửa/Xóa tài sản
- ✅ Pull to refresh
- ✅ Material Design UI
- ✅ Lưu trữ token và thông tin user

## API Endpoints sử dụng

- `POST /api/auth/login` - Đăng nhập
- `GET /api/assets` - Lấy danh sách tài sản
- `POST /api/assets` - Tạo tài sản mới
- `PUT /api/assets/{id}` - Cập nhật tài sản
- `DELETE /api/assets/{id}` - Xóa tài sản
- `GET /api/assets/factories` - Lấy danh sách nhà máy

## Lưu ý

1. **Network Security:**
   - Ứng dụng đã bật `usesCleartextTraffic="true"` để kết nối với localhost
   - Khi deploy production, nên sử dụng HTTPS

2. **IP Address:**
   - Trên Emulator: Sử dụng `10.0.2.2` để trỏ đến `localhost` của máy host
   - Trên thiết bị thật: Cần thay bằng IP thực của máy tính chạy backend

3. **Permissions:**
   - Ứng dụng yêu cầu quyền `INTERNET` và `ACCESS_NETWORK_STATE`

## Troubleshooting

**Lỗi kết nối API:**
- Kiểm tra backend đang chạy
- Kiểm tra IP/URL trong `RetrofitClient.kt`
- Kiểm tra firewall trên máy tính

**Lỗi build:**
- Sync lại Gradle: `File > Sync Project with Gradle Files`
- Clean và Rebuild: `Build > Clean Project`, sau đó `Build > Rebuild Project`

## Phát triển tiếp

Các tính năng có thể thêm:
- [ ] Đăng ký tài khoản
- [ ] Quản lý người dùng
- [ ] Quét QR code/EPC
- [ ] Xuất Excel
- [ ] Offline mode với Room Database
- [ ] Push notifications

## Tác giả

Phát triển cho hệ thống Kiểm Kê Tài Sản


























































