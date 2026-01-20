require("dotenv").config();
const app = require("./src/app");
const { connectDB } = require("./src/config/database");

const PORT = process.env.PORT || 5000;

// Kết nối Database
connectDB();

// Start Server
const server = app.listen(PORT, () => {
  console.log(`\n🚀 Server is running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || "development"}`);
  console.log(`🌐 API URL: http://localhost:${PORT}/api`);
  console.log(`📝 Health Check: http://localhost:${PORT}/health\n`);
});

// Xử lý unhandled promise rejections
process.on("unhandledRejection", (err) => {
  console.error(`❌ Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

// Xử lý uncaught exceptions
process.on("uncaughtException", (err) => {
  console.error(`❌ Uncaught Exception: ${err.message}`);
  process.exit(1);
});
