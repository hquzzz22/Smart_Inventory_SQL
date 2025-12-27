const express = require("express");
const cors = require("cors");
const assetRoutes = require("./routes/asset.routes");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const inventorySheetRoutes = require("./routes/inventorySheet.routes");
const inventoryCheckRoutes = require("./routes/inventoryCheck.routes");
const importRoutes = require("./routes/import.routes"); // ✅ MỚI
const auditLogRoutes = require("./routes/auditLog.routes"); // ✅ MỚI

const app = express();

// Cấu hình CORS - chỉ cho phép frontend và Android app
const allowedOrigins = [
  // Frontend React (development)
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:5174",
  // Frontend React (production) - thay đổi URL này theo domain thực tế của bạn
  process.env.FRONTEND_URL || "http://localhost:5173",
  // Android app không cần CORS (native app), nhưng có thể thêm nếu cần
].filter(Boolean); // Loại bỏ các giá trị null/undefined

const corsOptions = {
  origin: function (origin, callback) {
    // Cho phép requests không có origin (như mobile apps, Postman, curl)
    if (!origin) {
      return callback(null, true);
    }

    // Loại bỏ dấu "/" ở cuối nếu có (để đảm bảo matching chính xác)
    const normalizedOrigin = origin.replace(/\/$/, "");

    // Kiểm tra xem origin có trong whitelist không
    const isAllowed = allowedOrigins.some((allowed) => {
      const normalizedAllowed = allowed.replace(/\/$/, "");
      return normalizedOrigin === normalizedAllowed;
    });

    if (isAllowed) {
      callback(null, true);
    } else {
      console.warn(`CORS blocked origin: ${origin}`);
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true, // Cho phép gửi cookies/credentials
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());

// Route test
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Backend is running" });
});

// Routes chính
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/inventory-sheets", inventorySheetRoutes);
app.use("/api/inventory-checks", inventoryCheckRoutes);
app.use("/api/import", importRoutes); // ✅ MỚI
app.use("/api/audit-logs", auditLogRoutes); // ✅ MỚI

module.exports = app;
