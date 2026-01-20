// File này thiết lập tất cả các quan hệ (associations) giữa các models
const User = require("./User");
const Warehouse = require("./Warehouse");
const Product = require("./Product");
const Category = require("./Category");
const Supplier = require("./Supplier");
const Agent = require("./Agent");
const Workshop = require("./Workshop");
const PurchaseOrder = require("./PurchaseOrder");
const ProductionOrder = require("./ProductionOrder");
const GoodsReceipt = require("./GoodsReceipt");
const GoodsIssue = require("./GoodsIssue");
const InventoryCard = require("./InventoryCard");
const InventoryReport = require("./InventoryReport");
const StockTaking = require("./StockTaking");

// User associations
User.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
Warehouse.hasMany(User, { foreignKey: "warehouseId", as: "users" });

// Warehouse associations
Warehouse.belongsTo(User, { foreignKey: "managerId", as: "manager" });
Warehouse.belongsTo(User, { foreignKey: "keeperId", as: "keeper" });
Warehouse.hasMany(Product, { foreignKey: "warehouseId", as: "products" });

// Category associations
Category.belongsTo(Category, { foreignKey: "parentId", as: "parent" });
Category.hasMany(Category, { foreignKey: "parentId", as: "children" });
Category.hasMany(Product, { foreignKey: "categoryId", as: "products" });

// Product associations
Product.belongsTo(Category, { foreignKey: "categoryId", as: "category" });
Product.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });

// PurchaseOrder associations
PurchaseOrder.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });
PurchaseOrder.belongsTo(Agent, { foreignKey: "agentId", as: "agent" });
PurchaseOrder.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
PurchaseOrder.belongsTo(Warehouse, { foreignKey: "sourceWarehouseId", as: "sourceWarehouse" });
PurchaseOrder.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });
PurchaseOrder.belongsTo(User, { foreignKey: "approvedById", as: "approvedBy" });

// ProductionOrder associations
ProductionOrder.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
ProductionOrder.belongsTo(Workshop, { foreignKey: "workshopId", as: "workshop" });
ProductionOrder.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });
ProductionOrder.belongsTo(User, { foreignKey: "approvedById", as: "approvedBy" });
ProductionOrder.belongsTo(User, { foreignKey: "confirmedById", as: "confirmedBy" });

// GoodsReceipt associations
GoodsReceipt.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
GoodsReceipt.belongsTo(Supplier, { foreignKey: "supplierId", as: "supplier" });
GoodsReceipt.belongsTo(Workshop, { foreignKey: "workshopId", as: "workshop" });
GoodsReceipt.belongsTo(PurchaseOrder, { foreignKey: "purchaseOrderId", as: "purchaseOrder" });
GoodsReceipt.belongsTo(ProductionOrder, { foreignKey: "productionOrderId", as: "productionOrder" });
GoodsReceipt.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });
GoodsReceipt.belongsTo(User, { foreignKey: "confirmedById", as: "confirmedBy" });
GoodsReceipt.belongsTo(User, { foreignKey: "keeperId", as: "keeper" });

// GoodsIssue associations
GoodsIssue.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
GoodsIssue.belongsTo(Agent, { foreignKey: "agentId", as: "agent" });
GoodsIssue.belongsTo(ProductionOrder, { foreignKey: "productionOrderId", as: "productionOrder" });
GoodsIssue.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });
GoodsIssue.belongsTo(User, { foreignKey: "approvedById", as: "approvedBy" });
GoodsIssue.belongsTo(User, { foreignKey: "keeperId", as: "keeper" });

// InventoryCard associations
InventoryCard.belongsTo(Product, { foreignKey: "productId", as: "product" });
InventoryCard.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
InventoryCard.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });

// StockTaking associations
StockTaking.belongsTo(Warehouse, { foreignKey: "warehouseId", as: "warehouse" });
StockTaking.belongsTo(User, { foreignKey: "createdById", as: "createdBy" });
StockTaking.belongsTo(User, { foreignKey: "approvedById", as: "approvedBy" });

module.exports = {
  User,
  Warehouse,
  Product,
  Category,
  Supplier,
  Agent,
  Workshop,
  PurchaseOrder,
  ProductionOrder,
  GoodsReceipt,
  GoodsIssue,
  InventoryCard,
  InventoryReport,
  StockTaking,
};



















