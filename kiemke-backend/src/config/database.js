const { Sequelize } = require("sequelize");

// Lấy thông tin kết nối từ environment variables
const dbName = process.env.MYSQL_DATABASE || process.env.DB_NAME || "smart_inventory";
const dbUser = process.env.MYSQL_USER || process.env.DB_USER || "root";
// Xử lý password: nếu không có hoặc rỗng thì dùng chuỗi rỗng "" (cho XAMPP root không mật khẩu)
const dbPassword = (process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "").trim();
const dbHost = process.env.MYSQL_HOST || process.env.DB_HOST || "localhost";
const dbPort = process.env.MYSQL_PORT || process.env.DB_PORT || 3306;

// Tạo instance Sequelize
const sequelize = new Sequelize(
  dbName,
  dbUser,
  dbPassword || "", // Chuỗi rỗng nếu không có mật khẩu (XAMPP mặc định)
  {
    host: dbHost,
    port: parseInt(dbPort),
    dialect: "mysql",
    logging: process.env.NODE_ENV === "development" ? console.log : false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      timestamps: true,
      underscored: false,
      freezeTableName: true, // Giữ nguyên tên table (không thêm 's')
    },
    timezone: "+07:00", // Timezone cho Việt Nam
  }
);

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    console.log(`✅ MySQL Connected successfully`);
    console.log(`📊 Database: ${dbName}`);
    console.log(`👤 User: ${dbUser}`);
    console.log(
      `🔐 Password: ${
        dbPassword && dbPassword.length > 0 ? "***" : "(empty - XAMPP default)"
      }`
    );
  } catch (error) {
    console.error(`❌ Database Connection Error: ${error.message}`);
    console.error(`💡 Check your MySQL configuration:`);
    console.error(`   - Database: ${dbName}`);
    console.error(`   - User: ${dbUser}`);
    console.error(`   - Host: ${dbHost}:${dbPort}`);
    console.error(`   - Make sure MySQL is running in XAMPP`);
    process.exit(1);
  }
};

// Graceful shutdown
process.on("SIGINT", async () => {
  await sequelize.close();
  console.log("🛑 MySQL connection closed through app termination");
  process.exit(0);
});

module.exports = { sequelize, connectDB };
