const moment = require("moment");
const { Op } = require("sequelize");

// Tạo mã tự động với prefix và số thứ tự (dùng Sequelize)
const generateCode = async (Model, prefix, length = 5) => {
  const date = moment().format("YYMMDD");
  const pattern = `${prefix}${date}%`;

  // Tìm mã cuối cùng trong ngày (dùng Sequelize)
  const lastDoc = await Model.findOne({
    where: {
      code: {
        [Op.like]: pattern,
      },
    },
    order: [["code", "DESC"]],
    attributes: ["code"],
  });

  let sequence = 1;

  if (lastDoc && lastDoc.code) {
    // Lấy số thứ tự từ mã cuối cùng
    const lastSequence = parseInt(lastDoc.code.slice(-length));
    if (!isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  // Format: PREFIX + YYMMDD + SEQUENCE
  const code = `${prefix}${date}${sequence.toString().padStart(length, "0")}`;

  return code;
};

// Tạo mã phiếu nhập kho: PNK + YYMMDD + 00001
const generateGoodsReceiptCode = async (GoodsReceipt) => {
  return await generateCode(GoodsReceipt, "PNK");
};

// Tạo mã phiếu xuất kho: PXK + YYMMDD + 00001
const generateGoodsIssueCode = async (GoodsIssue) => {
  return await generateCode(GoodsIssue, "PXK");
};

// Tạo mã đơn đặt hàng: DDH + YYMMDD + 00001
const generatePurchaseOrderCode = async (PurchaseOrder) => {
  return await generateCode(PurchaseOrder, "DDH");
};

// Tạo mã lệnh sản xuất: LSX + YYMMDD + 00001
const generateProductionOrderCode = async (ProductionOrder) => {
  return await generateCode(ProductionOrder, "LSX");
};

// Tạo mã phiếu kiểm kê: PKK + YYMMDD + 00001
const generateStockTakingCode = async (StockTaking) => {
  return await generateCode(StockTaking, "PKK");
};

// Tạo mã báo cáo: BC + TYPE + YYMMDD + 00001
const generateReportCode = async (InventoryReport, type) => {
  const typeMap = {
    DAILY: "D",
    WEEKLY: "W",
    MONTHLY: "M",
    QUARTERLY: "Q",
    YEARLY: "Y",
  };

  const prefix = `BC${typeMap[type] || "M"}`;
  return await generateCode(InventoryReport, prefix);
};

// Tạo mã kho: KHO + 001
const generateWarehouseCode = async (Warehouse) => {
  const lastWarehouse = await Warehouse.findOne()
    .sort({ code: -1 })
    .select("code");

  let sequence = 1;

  if (lastWarehouse && lastWarehouse.code.startsWith("KHO")) {
    const lastSequence = parseInt(lastWarehouse.code.slice(3));
    sequence = lastSequence + 1;
  }

  return `KHO${sequence.toString().padStart(3, "0")}`;
};

// Tạo mã sản phẩm: SP + 00001
const generateProductCode = async (Product) => {
  const lastProduct = await Product.findOne().sort({ code: -1 }).select("code");

  let sequence = 1;

  if (lastProduct && lastProduct.code.startsWith("SP")) {
    const lastSequence = parseInt(lastProduct.code.slice(2));
    sequence = lastSequence + 1;
  }

  return `SP${sequence.toString().padStart(5, "0")}`;
};

// Tạo mã nhà cung cấp: NCC + 001
const generateSupplierCode = async (Supplier) => {
  const lastSupplier = await Supplier.findOne()
    .sort({ code: -1 })
    .select("code");

  let sequence = 1;

  if (lastSupplier && lastSupplier.code.startsWith("NCC")) {
    const lastSequence = parseInt(lastSupplier.code.slice(3));
    sequence = lastSequence + 1;
  }

  return `NCC${sequence.toString().padStart(3, "0")}`;
};

// Tạo mã đại lý: DL + 001
const generateAgentCode = async (Agent) => {
  const lastAgent = await Agent.findOne().sort({ code: -1 }).select("code");

  let sequence = 1;

  if (lastAgent && lastAgent.code.startsWith("DL")) {
    const lastSequence = parseInt(lastAgent.code.slice(2));
    sequence = lastSequence + 1;
  }

  return `DL${sequence.toString().padStart(3, "0")}`;
};

// Tạo mã danh mục: DM + 001
const generateCategoryCode = async (Category) => {
  const lastCategory = await Category.findOne()
    .sort({ code: -1 })
    .select("code");

  let sequence = 1;

  if (lastCategory && lastCategory.code.startsWith("DM")) {
    const lastSequence = parseInt(lastCategory.code.slice(2));
    sequence = lastSequence + 1;
  }

  return `DM${sequence.toString().padStart(3, "0")}`;
};

module.exports = {
  generateCode,
  generateGoodsReceiptCode,
  generateGoodsIssueCode,
  generatePurchaseOrderCode,
  generateProductionOrderCode,
  generateStockTakingCode,
  generateReportCode,
  generateWarehouseCode,
  generateProductCode,
  generateSupplierCode,
  generateAgentCode,
  generateCategoryCode,
};
