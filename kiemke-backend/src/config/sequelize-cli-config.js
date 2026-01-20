require('dotenv').config();

module.exports = {
  development: {
    username: process.env.MYSQL_USER || process.env.DB_USER || 'root',
    password: (process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '').trim() || '',
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME || 'smart_inventory',
    host: process.env.MYSQL_HOST || process.env.DB_HOST || 'localhost',
    port: process.env.MYSQL_PORT || process.env.DB_PORT || 3306,
    dialect: 'mysql',
    timezone: '+07:00',
  },
  production: {
    username: process.env.MYSQL_USER || process.env.DB_USER || 'root',
    password: (process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || '').trim() || '',
    database: process.env.MYSQL_DATABASE || process.env.DB_NAME || 'smart_inventory',
    host: process.env.MYSQL_HOST || process.env.DB_HOST || 'localhost',
    port: process.env.MYSQL_PORT || process.env.DB_PORT || 3306,
    dialect: 'mysql',
    timezone: '+07:00',
  },
};










