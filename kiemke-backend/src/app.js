const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const app = express();

// Security Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS Configuration
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "http://localhost:5174",
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Cho phép requests không có origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);

      // Cho phép các origins trong danh sách
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        // Trong development, cho phép tất cả origins
        if (process.env.NODE_ENV === "development") {
          callback(null, true);
        } else {
          callback(new Error("Not allowed by CORS"));
        }
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body Parser Middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Logging Middleware
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Rate Limiting - Chỉ áp dụng trong production
if (process.env.NODE_ENV === "production") {
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 phút
    max: 500, // Giới hạn 500 requests (tăng lên để phù hợp với frontend)
    message: "Quá nhiều yêu cầu từ IP này, vui lòng thử lại sau.",
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  });
  app.use("/api", limiter);
}

// Health Check Endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server đang hoạt động bình thường",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// API Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/warehouses", require("./routes/warehouseRoutes"));
app.use("/api/categories", require("./routes/categoryRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/suppliers", require("./routes/supplierRoutes"));
app.use("/api/agents", require("./routes/agentRoutes"));
app.use("/api/workshops", require("./routes/workshopRoutes"));
app.use("/api/purchase-orders", require("./routes/purchaseOrderRoutes"));
app.use("/api/production-orders", require("./routes/productionOrderRoutes"));
app.use("/api/goods-receipts", require("./routes/goodsReceiptRoutes"));
app.use("/api/goods-issues", require("./routes/goodsIssueRoutes"));
app.use("/api/inventory", require("./routes/inventoryRoutes"));
app.use("/api/stock-taking", require("./routes/stockTakingRoutes"));
app.use("/api/reports", require("./routes/reportRoutes"));
app.use("/api/inventory-reports", require("./routes/inventoryReportRoutes"));

// 404 Handler - phải đặt trước error handler
app.use(notFound);

// Error Handler Middleware - phải đặt cuối cùng
app.use(errorHandler);

module.exports = app;
