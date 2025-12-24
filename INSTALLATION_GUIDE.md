# 📚 Hướng Dẫn Cài Đặt Toàn Bộ Dự Án - Hệ Thống Kiểm Kê Tài Sản

Hướng dẫn chi tiết từng bước để cài đặt và chạy toàn bộ hệ thống bao gồm Backend, Frontend và Android App.

---

## 📋 Mục Lục

1. [Yêu Cầu Hệ Thống](#yêu-cầu-hệ-thống)
2. [Cài Đặt Backend](#1-cài-đặt-backend)
3. [Cài Đặt Frontend](#2-cài-đặt-frontend)
4. [Cài Đặt Android App](#3-cài-đặt-android-app)
5. [Kiểm Tra Kết Nối](#kiểm-tra-kết-nối)
6. [Troubleshooting](#troubleshooting)

---

## 🔧 Yêu Cầu Hệ Thống

### Phần Mềm Cần Thiết

#### 1. Node.js và npm

- **Node.js**: Version 16.x trở lên (khuyến nghị 18.x hoặc 20.x)
- **npm**: Đi kèm với Node.js (hoặc yarn nếu bạn muốn)

**Cách kiểm tra:**

```bash
node --version
npm --version
```

**Cách cài đặt:**

- Windows/Mac: Tải từ [nodejs.org](https://nodejs.org/)
- Linux:
  ```bash
  curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
  sudo apt-get install -y nodejs
  ```

#### 2. MongoDB

- **MongoDB**: Version 5.0 trở lên (khuyến nghị 6.0+)

**Cách cài đặt:**

- Windows/Mac: Tải từ [mongodb.com](https://www.mongodb.com/try/download/community)
- Linux:
  ```bash
  # Ubuntu/Debian
  wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
  echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
  sudo apt-get update
  sudo apt-get install -y mongodb-org
  sudo systemctl start mongod
  sudo systemctl enable mongod
  ```

**Hoặc sử dụng MongoDB Atlas (Cloud):**

- Đăng ký tại [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
- Tạo cluster miễn phí
- Lấy connection string

#### 3. Git (Tùy chọn)

- Để clone repository hoặc quản lý version

#### 4. Android Studio (Chỉ cho Android App)

- **Android Studio**: Hedgehog (2023.1.1) hoặc mới hơn
- **JDK**: 8 hoặc cao hơn
- **Android SDK**: 24+ (Android 7.0+)

### Phần Cứng Cần Thiết (Cho Android App)

#### 5. Máy Quét UHF RFID - AutoID Utouch2

- **Thiết bị**: AutoID Utouch2 UHF RFID Scanner
- **Mục đích**: Quét thẻ EPC RFID để kiểm kê tài sản
- **Kết nối**: Bluetooth với thiết bị Android
- **SDK**: AutoID Scanner SDK (đã được tích hợp trong project)

**Thông tin thiết bị:**

- Hỗ trợ chuẩn UHF RFID (EPC Gen2)
- Khoảng cách quét: Tùy thuộc vào công suất và antenna
- Pin: Sạc qua USB-C hoặc pin rời
- Trigger button: Nút vật lý để kích hoạt quét

**Lưu ý:**

- Thiết bị cần được pair với Android qua Bluetooth trước khi sử dụng
- Đảm bảo thiết bị đã được sạc đầy pin
- Kiểm tra firmware của thiết bị đã được cập nhật lên phiên bản mới nhất

#### 6. Thẻ EPC RFID

- **Loại thẻ**: UHF RFID Tags (EPC Gen2)
- **Tần số**: 860-960 MHz (tùy theo khu vực)
- **Mục đích**: Gắn vào tài sản để nhận diện và kiểm kê

**Thông tin thẻ:**

- **EPC Code**: Mã duy nhất được lưu trên thẻ (ví dụ: `E2003412012300000123456789`)
- **Memory**: Thường có 96-bit hoặc 128-bit EPC memory
- **Khoảng cách đọc**: Tùy thuộc vào công suất reader và kích thước antenna

**Các loại thẻ phổ biến:**

- **Inlay tags**: Thẻ mỏng, dán được, giá rẻ
- **Hard tags**: Thẻ cứng, bền, chống nước
- **Metal tags**: Thẻ chuyên dụng cho kim loại
- **Custom tags**: Thẻ có logo hoặc thông tin in sẵn

**Lưu ý:**

- Đảm bảo thẻ EPC đã được ghi mã (EPC code) trước khi gắn vào tài sản
- Mỗi tài sản cần có một EPC code duy nhất
- EPC code sẽ được liên kết với mã tài sản (assetCode) trong hệ thống

**Cách sử dụng:**

1. Ghi EPC code vào thẻ RFID bằng máy ghi thẻ hoặc reader có chức năng ghi
2. Gắn thẻ vào tài sản (dán, đóng đinh, hoặc buộc)
3. Liên kết EPC code với mã tài sản trong hệ thống (qua web frontend)
4. Sử dụng AutoID Utouch2 để quét thẻ khi kiểm kê

---

## 1. Cài Đặt Backend

### Bước 1.1: Di chuyển vào thư mục Backend

```bash
cd kiemke-backend
```

### Bước 1.2: Cài đặt Dependencies

```bash
npm install
```

**Giải thích:** Lệnh này sẽ đọc file `package.json` và cài đặt tất cả các package cần thiết:

- express (Web framework)
- mongoose (MongoDB ODM)
- jsonwebtoken (JWT authentication)
- bcryptjs (Password hashing)
- cors (Cross-Origin Resource Sharing)
- dotenv (Environment variables)
- multer (File upload)
- xlsx (Excel processing)

**Thời gian:** Khoảng 1-3 phút tùy tốc độ mạng

### Bước 1.3: Cấu hình Environment Variables

Tạo file `.env` trong thư mục `kiemke-backend`:

```bash
# Windows (Command Prompt)
type nul > .env

# Windows (PowerShell)
New-Item -Path .env -ItemType File

# Mac/Linux
touch .env
```

Mở file `.env` và thêm các biến môi trường sau:

```env
# MongoDB Connection String
MONGODB_URI=mongodb://localhost:27017/asset-inventory

# Hoặc nếu dùng MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/asset-inventory?retryWrites=true&w=majority

# Server Port (mặc định: 8000)
PORT=8000

# JWT Secret Key (thay đổi thành chuỗi ngẫu nhiên mạnh trong production)
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production

# JWT Expiration (mặc định: 7d)
JWT_EXPIRES_IN=7d
```

**Lưu ý quan trọng:**

- Thay `your_super_secret_jwt_key_change_this_in_production` bằng một chuỗi ngẫu nhiên mạnh
- Nếu MongoDB chạy trên port khác, sửa port trong `MONGODB_URI`
- Nếu dùng MongoDB Atlas, thay connection string bằng URL từ Atlas dashboard

**Ví dụ MongoDB Atlas:**

```env
MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/asset-inventory?retryWrites=true&w=majority
```

### Bước 1.4: Khởi động MongoDB

**Nếu cài MongoDB local:**

**Windows:**

```bash
# MongoDB thường tự động chạy như một service
# Kiểm tra trong Services (services.msc) xem MongoDB đã chạy chưa
# Hoặc chạy thủ công:
"C:\Program Files\MongoDB\Server\6.0\bin\mongod.exe" --dbpath="C:\data\db"
```

**Mac:**

```bash
brew services start mongodb-community
# Hoặc
mongod --config /usr/local/etc/mongod.conf
```

**Linux:**

```bash
sudo systemctl start mongod
# Kiểm tra trạng thái:
sudo systemctl status mongod
```

**Kiểm tra MongoDB đã chạy:**

```bash
# Kết nối MongoDB shell
mongosh
# Hoặc phiên bản cũ:
mongo

# Nếu kết nối thành công, bạn sẽ thấy:
# MongoDB shell version...
# connecting to: mongodb://127.0.0.1:27017
# >
```

### Bước 1.5: Chạy Migrations (Tùy chọn)

Nếu có file migration để tạo indexes:

```bash
node src/migrations/addIndexes.js
```

**Lưu ý:** Bước này không bắt buộc, nhưng giúp tối ưu hiệu suất database.

### Bước 1.6: Khởi động Backend Server

**Chế độ Development (với auto-reload):**

```bash
npm run dev
```

**Chế độ Production:**

```bash
npm start
```

**Kết quả mong đợi:**

```
✅ MongoDB connected
🚀 Server listening on http://localhost:8000
```

### Bước 1.7: Kiểm tra Backend đã chạy

Mở trình duyệt hoặc dùng curl:

```bash
# Trong trình duyệt:
http://localhost:8000/api/health

# Hoặc dùng curl:
curl http://localhost:8000/api/health
```

**Kết quả mong đợi:**

```json
{
  "status": "ok",
  "message": "Backend is running"
}
```

**✅ Backend đã sẵn sàng!**

---

## 2. Cài Đặt Frontend

### Bước 2.1: Di chuyển vào thư mục Frontend

Mở terminal mới (giữ backend đang chạy) và:

```bash
cd asset-inventory-frontend
```

### Bước 2.2: Cài đặt Dependencies

```bash
npm install
```

**Giải thích:** Cài đặt các package:

- react, react-dom (React framework)
- react-router-dom (Routing)
- axios (HTTP client)
- vite (Build tool)
- tailwindcss (CSS framework)
- qrcode.react (QR code generation)
- lucide-react (Icons)
- xlsx, file-saver (Excel export)

**Lưu ý:** Nếu gặp lỗi về peer dependencies với React 19 và qrcode.react, đừng lo! File `.npmrc` đã được cấu hình với `legacy-peer-deps=true` để xử lý vấn đề này.

**Thời gian:** Khoảng 2-5 phút

### Bước 2.3: Cấu hình API URL (Tùy chọn)

Mặc định, frontend sẽ kết nối đến `http://localhost:8000/api`.

Nếu backend chạy trên port khác hoặc IP khác, tạo file `.env` trong thư mục `asset-inventory-frontend`:

```bash
# Windows
type nul > .env

# Mac/Linux
touch .env
```

Thêm vào file `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

**Lưu ý:**

- Với Vite, biến môi trường phải bắt đầu bằng `VITE_`
- Sau khi thay đổi `.env`, cần restart dev server

### Bước 2.4: Khởi động Frontend Development Server

```bash
npm run dev
```

**Kết quả mong đợi:**

```
  VITE v7.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Bước 2.5: Mở ứng dụng trong trình duyệt

Mở trình duyệt và truy cập:

```
http://localhost:5173
```

**✅ Frontend đã sẵn sàng!**

### Bước 2.6: Build cho Production (Tùy chọn)

Khi muốn build để deploy:

```bash
npm run build
```

File build sẽ được tạo trong thư mục `dist/`.

Để preview build:

```bash
npm run preview
```

---

## 3. Cài Đặt Android App

### Bước 3.1: Cài đặt Android Studio

1. **Tải Android Studio:**

   - Truy cập [developer.android.com/studio](https://developer.android.com/studio)
   - Tải phiên bản mới nhất
   - Cài đặt theo hướng dẫn

2. **Cấu hình Android Studio:**
   - Mở Android Studio
   - Chọn "More Actions" > "SDK Manager"
   - Cài đặt:
     - Android SDK Platform 34
     - Android SDK Build-Tools
     - Android Emulator
     - Android SDK Platform-Tools

### Bước 3.2: Mở Project Android

1. Mở Android Studio
2. Chọn `File > Open`
3. Chọn thư mục `android-app`
4. Đợi Android Studio sync project và download dependencies

**Lưu ý:** Lần đầu mở có thể mất 5-10 phút để download Gradle và dependencies.

### Bước 3.3: Cấu hình API URL cho Android

Mở file:

```
android-app/app/src/main/java/com/assetinventory/data/api/RetrofitClient.kt
```

Tìm dòng:

```kotlin
private const val BASE_URL = "http://192.168.11.116:8000/api/"
```

**Cấu hình theo môi trường:**

**Cho Android Emulator:**

```kotlin
private const val BASE_URL = "http://10.0.2.2:8000/api/"
```

> `10.0.2.2` là địa chỉ đặc biệt để emulator trỏ đến `localhost` của máy host

**Cho thiết bị Android thật:**

```kotlin
private const val BASE_URL = "http://YOUR_COMPUTER_IP:8000/api/"
```

**Cách tìm IP máy tính:**

**Windows:**

```bash
# Command Prompt
ipconfig
# Tìm "IPv4 Address" trong kết quả, ví dụ: 192.168.1.100
```

**Mac/Linux:**

```bash
# Terminal
ifconfig
# Hoặc
ip addr
# Tìm IP của adapter WiFi/Ethernet, ví dụ: 192.168.1.100
```

**Ví dụ:**

```kotlin
private const val BASE_URL = "http://192.168.1.100:8000/api/"
```

**Lưu ý quan trọng:**

- Thiết bị Android và máy tính phải cùng một mạng WiFi
- Đảm bảo firewall trên máy tính cho phép kết nối đến port 8000
- Nếu backend chạy trên port khác, thay đổi port trong URL

### Bước 3.4: Cấu hình Firewall (Windows)

Để thiết bị Android có thể kết nối đến backend:

1. Mở **Windows Defender Firewall**
2. Chọn **"Advanced settings"**
3. Click **"Inbound Rules"** > **"New Rule"**
4. Chọn **"Port"** > **"Next"**
5. Chọn **"TCP"** và nhập port **8000** > **"Next"**
6. Chọn **"Allow the connection"** > **"Next"**
7. Chọn tất cả profiles > **"Next"**
8. Đặt tên: "Backend API Port 8000" > **"Finish"**

### Bước 3.5: Sync Gradle

Android Studio sẽ tự động sync khi mở project. Nếu không:

1. Click **"Sync Now"** nếu có thông báo
2. Hoặc chọn `File > Sync Project with Gradle Files`

### Bước 3.6: Cấu hình và Kết nối AutoID Utouch2

**Lưu ý:** Bước này chỉ cần thiết nếu bạn muốn sử dụng tính năng quét RFID. Nếu chỉ test ứng dụng không cần quét, có thể bỏ qua bước này.

#### 3.6.1: Kiểm tra SDK đã được tích hợp

Đảm bảo file SDK đã có trong project:

```
android-app/app/libs/autoid-scanner-sdk.jar
```

Nếu file không tồn tại:

1. Liên hệ nhà cung cấp để lấy file SDK
2. Copy file vào thư mục `android-app/app/libs/`
3. Sync lại Gradle

#### 3.6.2: Kết nối AutoID Utouch2 với thiết bị Android

1. **Bật Bluetooth trên thiết bị Android:**

   - Mở `Settings > Bluetooth`
   - Bật Bluetooth

2. **Bật máy quét AutoID Utouch2:**

   - Nhấn và giữ nút nguồn để bật
   - Đợi đèn LED báo hiệu (thường là đèn xanh hoặc nhấp nháy)

3. **Pair máy quét với thiết bị:**

   - Trên thiết bị Android, vào `Settings > Bluetooth`
   - Tìm thiết bị có tên tương tự "Utouch2" hoặc "AutoID"
   - Click để pair
   - Nhập mã PIN nếu được yêu cầu (thường là `0000` hoặc `1234`)

4. **Kiểm tra kết nối:**
   - Trong ứng dụng Android, mở màn hình kiểm kê
   - Nhấn trigger button trên máy quét
   - Nếu kết nối thành công, ứng dụng sẽ nhận được tín hiệu quét

#### 3.6.3: Chuẩn bị Thẻ EPC RFID

1. **Ghi EPC Code vào thẻ:**

   - Sử dụng máy ghi thẻ RFID hoặc reader có chức năng ghi
   - Ghi một EPC code duy nhất vào mỗi thẻ
   - Ví dụ EPC code: `E2003412012300000123456789`

2. **Liên kết EPC với Tài sản:**

   - Đăng nhập vào web frontend (`http://localhost:5173`)
   - Vào trang "Quản lý tài sản"
   - Thêm hoặc sửa tài sản
   - Nhập EPC code vào trường tương ứng (nếu có)
   - Lưu thông tin

3. **Gắn thẻ vào tài sản:**
   - Dán thẻ vào vị trí dễ quét
   - Đảm bảo thẻ không bị che khuất
   - Tránh gắn trên kim loại (trừ khi dùng thẻ chuyên dụng cho kim loại)

#### 3.6.4: Sử dụng Quét RFID trong Ứng dụng

1. **Mở phiếu kiểm kê:**

   - Đăng nhập vào Android App
   - Chọn tab "Phiếu kiểm kê"
   - Chọn một phiếu kiểm kê

2. **Bắt đầu quét:**

   - Màn hình chi tiết phiếu sẽ hiển thị danh sách tài sản
   - Nhấn **trigger button** trên AutoID Utouch2
   - Máy quét sẽ đọc EPC code từ thẻ RFID

3. **Kết quả quét:**

   - Ứng dụng tự động tìm tài sản theo EPC code
   - Nếu tìm thấy: Đánh dấu tài sản đã kiểm
   - Nếu không tìm thấy: Lưu vào "Tài sản quét thừa"
   - Hiển thị thông báo thành công/lỗi

4. **Quét hàng loạt:**
   - Chọn chế độ "Batch Scan" trong ứng dụng
   - Nhấn trigger liên tục để quét nhiều thẻ
   - Ứng dụng sẽ xử lý tất cả các EPC codes

**Lưu ý quan trọng:**

- Đảm bảo máy quét đã được sạc đầy pin
- Giữ khoảng cách phù hợp giữa máy quét và thẻ (thường 5-15cm)
- Tránh quét trong môi trường có nhiều nhiễu sóng
- Nếu không quét được, kiểm tra:
  - Bluetooth đã kết nối
  - Thẻ EPC đã được ghi mã
  - EPC code đã được liên kết với tài sản trong hệ thống

### Bước 3.7: Chạy ứng dụng

**Trên Android Emulator:**

1. Tạo Emulator (nếu chưa có):

   - `Tools > Device Manager`
   - Click **"Create Device"**
   - Chọn device (ví dụ: Pixel 5)
   - Chọn system image (API 34)
   - Finish

2. Khởi động Emulator:
   - Chọn emulator từ dropdown
   - Click nút **Run** (▶️) hoặc `Shift + F10`

**Trên thiết bị thật:**

1. Bật **USB Debugging** trên thiết bị:

   - `Settings > About Phone`
   - Tap **"Build Number"** 7 lần để enable Developer Options
   - `Settings > Developer Options`
   - Bật **"USB Debugging"**

2. Kết nối thiết bị qua USB

3. Cho phép USB Debugging khi có popup trên thiết bị

4. Chọn thiết bị từ dropdown trong Android Studio

5. Click nút **Run** (▶️)

**✅ Android App đã sẵn sàng!**

---

## 🔍 Kiểm Tra Kết Nối

### Kiểm tra Backend ↔ Frontend

1. Mở trình duyệt: `http://localhost:5173`
2. Thử đăng nhập với tài khoản test
3. Nếu thành công → Backend và Frontend đã kết nối đúng

### Kiểm tra Backend ↔ Android App

1. Mở Android App
2. Thử đăng nhập
3. Nếu thành công → Backend và Android đã kết nối đúng

**Kiểm tra bằng cách test API trực tiếp:**

```bash
# Test từ máy tính
curl http://localhost:8000/api/health

# Test từ thiết bị Android (cần app như Postman hoặc dùng browser)
http://YOUR_COMPUTER_IP:8000/api/health
```

---

## 🐛 Troubleshooting

### Backend không khởi động được

**Lỗi: "MONGODB_URI không được cấu hình"**

- ✅ Kiểm tra file `.env` đã được tạo trong `kiemke-backend/`
- ✅ Kiểm tra có dòng `MONGODB_URI=...` trong file `.env`
- ✅ Đảm bảo không có khoảng trắng thừa: `MONGODB_URI = ...` (SAI) → `MONGODB_URI=...` (ĐÚNG)

**Lỗi: "MongoDB connection error"**

- ✅ Kiểm tra MongoDB đã chạy:

  ```bash
  # Windows
  services.msc → Tìm MongoDB → Kiểm tra Status

  # Mac/Linux
  sudo systemctl status mongod
  ```

- ✅ Kiểm tra connection string trong `.env` đúng chưa
- ✅ Nếu dùng MongoDB Atlas, kiểm tra IP whitelist và credentials

**Lỗi: "Port 8000 already in use"**

- ✅ Thay đổi port trong `.env`: `PORT=8001`
- ✅ Hoặc tìm và kill process đang dùng port 8000:

  ```bash
  # Windows
  netstat -ano | findstr :8000
  taskkill /PID <PID> /F

  # Mac/Linux
  lsof -ti:8000 | xargs kill
  ```

### Frontend không kết nối được Backend

**Lỗi: "Network Error" hoặc "CORS Error"**

- ✅ Kiểm tra backend đang chạy: `http://localhost:8000/api/health`
- ✅ Kiểm tra API URL trong `src/services/api.js` hoặc `.env`
- ✅ Kiểm tra CORS đã được enable trong backend (`app.js` có `app.use(cors())`)

**Lỗi: "npm install" bị lỗi với React 19**

- ✅ File `.npmrc` đã được cấu hình với `legacy-peer-deps=true`
- ✅ Nếu vẫn lỗi, thử:
  ```bash
  npm install --legacy-peer-deps
  ```

**Lỗi: "Vite không chạy được"**

- ✅ Kiểm tra Node.js version: `node --version` (cần >= 16)
- ✅ Xóa `node_modules` và cài lại:
  ```bash
  rm -rf node_modules package-lock.json
  npm install
  ```

### Android App không kết nối được Backend

**Lỗi: "Connection refused" hoặc "Unable to resolve host"**

- ✅ Kiểm tra `BASE_URL` trong `RetrofitClient.kt`:
  - Emulator: `http://10.0.2.2:8000/api/`
  - Thiết bị thật: `http://YOUR_IP:8000/api/` (IP máy tính)
- ✅ Kiểm tra thiết bị và máy tính cùng mạng WiFi
- ✅ Kiểm tra firewall đã cho phép port 8000
- ✅ Test từ browser trên thiết bị: `http://YOUR_IP:8000/api/health`

**Lỗi: "Build failed"**

- ✅ Sync lại Gradle: `File > Sync Project with Gradle Files`
- ✅ Clean project: `Build > Clean Project`
- ✅ Rebuild: `Build > Rebuild Project`
- ✅ Invalidate caches: `File > Invalidate Caches / Restart`

**Lỗi: "SDK not found"**

- ✅ Mở SDK Manager: `Tools > SDK Manager`
- ✅ Cài đặt Android SDK Platform 34 và Build Tools

### Các lỗi khác

**Backend chạy nhưng không có dữ liệu:**

- ✅ Kiểm tra MongoDB có database `asset-inventory` chưa
- ✅ Tạo user admin đầu tiên qua API register hoặc frontend

**Frontend hiển thị lỗi 401 Unauthorized:**

- ✅ Token đã hết hạn → Đăng nhập lại
- ✅ Kiểm tra token được lưu trong localStorage

**Android App crash khi quét RFID:**

- ✅ Kiểm tra UHF Scanner SDK đã được thêm vào `libs/autoid-scanner-sdk.jar`
- ✅ Kiểm tra permissions BLUETOOTH trong AndroidManifest.xml
- ✅ Kiểm tra máy quét đã kết nối và pair với thiết bị

**AutoID Utouch2 không kết nối được:**

- ✅ Kiểm tra Bluetooth đã bật trên thiết bị Android
- ✅ Kiểm tra máy quét đã được bật (đèn LED sáng)
- ✅ Thử pair lại: Xóa kết nối cũ và pair lại từ đầu
- ✅ Kiểm tra máy quét đã được sạc đầy pin
- ✅ Kiểm tra máy quét có tương thích với thiết bị Android không
- ✅ Thử reset máy quét (theo hướng dẫn của nhà sản xuất)

**Không quét được thẻ EPC:**

- ✅ Kiểm tra thẻ EPC đã được ghi mã chưa (dùng reader khác để đọc thử)
- ✅ Kiểm tra khoảng cách giữa máy quét và thẻ (thử gần hơn, 5-10cm)
- ✅ Kiểm tra thẻ không bị che khuất hoặc dán trên kim loại (trừ khi dùng thẻ chuyên dụng)
- ✅ Kiểm tra EPC code đã được liên kết với tài sản trong hệ thống chưa
- ✅ Thử quét thẻ khác để xác định lỗi do thẻ hay máy quét
- ✅ Kiểm tra môi trường không có nhiễu sóng (tránh gần thiết bị điện tử khác)

**Quét được nhưng không tìm thấy tài sản:**

- ✅ Kiểm tra EPC code từ thẻ có khớp với EPC code trong database không
- ✅ Kiểm tra tài sản đã được thêm vào phiếu kiểm kê chưa
- ✅ Kiểm tra EPC code có ký tự đặc biệt hoặc khoảng trắng không
- ✅ Xem log trong Android Studio Logcat để kiểm tra EPC code được đọc

---

## 📝 Checklist Cài Đặt

Sử dụng checklist này để đảm bảo đã cài đặt đầy đủ:

### Backend

- [ ] Node.js đã cài đặt (version >= 16)
- [ ] MongoDB đã cài đặt và chạy
- [ ] Đã chạy `npm install` trong `kiemke-backend/`
- [ ] File `.env` đã được tạo với `MONGODB_URI` và `JWT_SECRET`
- [ ] Backend server chạy thành công trên `http://localhost:8000`
- [ ] Test API health endpoint thành công

### Frontend

- [ ] Đã chạy `npm install` trong `asset-inventory-frontend/`
- [ ] File `.npmrc` tồn tại với `legacy-peer-deps=true`
- [ ] Frontend dev server chạy thành công trên `http://localhost:5173`
- [ ] Có thể mở ứng dụng trong trình duyệt
- [ ] Có thể đăng nhập và kết nối với backend

### Android App

- [ ] Android Studio đã cài đặt
- [ ] Android SDK đã được cấu hình
- [ ] Project đã được mở và sync thành công
- [ ] `BASE_URL` trong `RetrofitClient.kt` đã được cấu hình đúng
- [ ] Firewall đã được cấu hình (nếu dùng thiết bị thật)
- [ ] App có thể build và chạy trên emulator/thiết bị
- [ ] App có thể đăng nhập và kết nối với backend

### Phần Cứng (Cho tính năng Quét RFID)

- [ ] AutoID Utouch2 đã được mua và có sẵn
- [ ] Máy quét đã được sạc đầy pin
- [ ] Máy quét đã được pair với thiết bị Android qua Bluetooth
- [ ] File SDK `autoid-scanner-sdk.jar` đã có trong `libs/` folder
- [ ] Thẻ EPC RFID đã được chuẩn bị
- [ ] Thẻ EPC đã được ghi mã (EPC code)
- [ ] EPC code đã được liên kết với tài sản trong hệ thống
- [ ] Đã test quét thẻ thành công trong ứng dụng

---

## 🎉 Hoàn Thành!

Sau khi hoàn thành tất cả các bước trên, bạn đã có:

✅ **Backend API** chạy trên `http://localhost:8000`  
✅ **Frontend Web App** chạy trên `http://localhost:5173`  
✅ **Android App** có thể kết nối và sử dụng backend  
✅ **AutoID Utouch2** đã được kết nối và sẵn sàng quét RFID  
✅ **Thẻ EPC RFID** đã được chuẩn bị và liên kết với tài sản

**Bước tiếp theo:**

1. Tạo tài khoản admin đầu tiên qua frontend
2. Import dữ liệu tài sản (nếu có)
3. Ghi EPC code vào thẻ RFID và liên kết với tài sản
4. Gắn thẻ RFID vào tài sản thực tế
5. Tạo phiếu kiểm kê và bắt đầu sử dụng tính năng quét RFID!

---

## 📞 Hỗ Trợ

Nếu gặp vấn đề không được giải quyết trong phần Troubleshooting:

1. Kiểm tra logs:

   - Backend: Xem console output
   - Frontend: Xem browser console (F12)
   - Android: Xem Logcat trong Android Studio

2. Kiểm tra network:

   - Ping giữa các máy/thiết bị
   - Test API endpoints bằng Postman hoặc curl

3. Liên hệ team phát triển hoặc tạo issue trên repository

---

**Phiên bản hướng dẫn:** 1.0  
**Cập nhật lần cuối:** 2024
