const InventoryCard = require("../models/InventoryCard");
const { successResponse, errorResponse } = require("../utils/response");
const { HTTP_STATUS } = require("../config/constant");
const { asyncHandler } = require("../middleware/errorHandler");

const getCards = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, warehouse, product } = req.query;
  const query = {};
  if (warehouse) query.warehouse = warehouse;
  if (product) query.product = product;

  const cards = await InventoryCard.find(query)
    .populate("warehouse", "name code")
    .populate("product", "name code unit")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const total = await InventoryCard.countDocuments(query);
  return successResponse(res, {
    cards,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

const getCardById = asyncHandler(async (req, res) => {
  const card = await InventoryCard.findById(req.params.id)
    .populate("warehouse", "name code")
    .populate("product", "name code unit");
  if (!card) {
    return errorResponse(res, "Không tìm thấy thẻ kho", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, card);
});

const getCardByProduct = asyncHandler(async (req, res) => {
  const { productId, warehouseId } = req.params;
  const card = await InventoryCard.findOne({
    product: productId,
    warehouse: warehouseId,
  })
    .populate("warehouse", "name code")
    .populate("product", "name code unit");
  if (!card) {
    return errorResponse(res, "Không tìm thấy thẻ kho", HTTP_STATUS.NOT_FOUND);
  }
  return successResponse(res, card);
});

// Lấy lịch sử giao dịch của một sản phẩm trong kho
const getTransactionHistory = asyncHandler(async (req, res) => {
  const { productId, warehouseId } = req.params;
  const { startDate, endDate } = req.query;

  const Product = require("../models/Product");
  const product = await Product.findById(productId)
    .populate("category", "name code")
    .populate("warehouse", "name code type");

  if (!product) {
    return errorResponse(res, "Không tìm thấy sản phẩm", HTTP_STATUS.NOT_FOUND);
  }

  // Lấy lịch sử giao dịch
  const history = await InventoryCard.getTransactionHistory(
    productId,
    warehouseId,
    startDate,
    endDate
  );

  // Tính tổng nhập, tổng xuất, tồn đầu kỳ, tồn cuối kỳ
  let openingBalance = 0;
  let totalReceipt = 0;
  let totalIssue = 0;
  let closingBalance = 0;

  if (history.length > 0) {
    // Tồn đầu kỳ = balance của giao dịch đầu tiên - quantityIn + quantityOut
    const firstTransaction = history[0];
    openingBalance =
      firstTransaction.balance -
      firstTransaction.quantityIn +
      firstTransaction.quantityOut;

    // Tồn cuối kỳ = balance của giao dịch cuối cùng
    const lastTransaction = history[history.length - 1];
    closingBalance = lastTransaction.balance;

    // Tính tổng nhập và xuất
    history.forEach((transaction) => {
      totalReceipt += transaction.quantityIn || 0;
      totalIssue += transaction.quantityOut || 0;
    });
  } else {
    // Nếu không có lịch sử, lấy tồn hiện tại từ product
    closingBalance = product.currentStock || 0;
    openingBalance = closingBalance;
  }

  return successResponse(res, {
    product: {
      _id: product._id,
      code: product.code,
      name: product.name,
      unit: product.unit,
      price: product.price,
      minStock: product.minStock,
      maxStock: product.maxStock,
      currentStock: product.currentStock,
      model: product.model,
      description: product.description,
      category: product.category,
      warehouse: product.warehouse,
    },
    warehouse: await require("../models/Warehouse").findById(warehouseId),
    history,
    summary: {
      openingBalance,
      totalReceipt,
      totalIssue,
      closingBalance,
    },
  });
});

// Lấy danh sách thẻ kho tổng hợp (mỗi sản phẩm trong mỗi kho một dòng)
const getCardSummary = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    warehouse,
    product,
    startDate,
    endDate,
  } = req.query;

  const Product = require("../models/Product");
  const query = {};
  if (warehouse) query.warehouse = warehouse;
  if (product) query._id = product;

  const products = await Product.find(query)
    .populate("category", "name code")
    .populate("warehouse", "name code type")
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .sort({ createdAt: -1 });

  const cards = await Promise.all(
    products.map(async (product) => {
      const warehouseId = product.warehouse?._id || product.warehouse;
      if (!warehouseId) return null;

      // Lấy lịch sử giao dịch
      const history = await InventoryCard.getTransactionHistory(
        product._id,
        warehouseId,
        startDate,
        endDate
      );

      let openingBalance = 0;
      let totalReceipt = 0;
      let totalIssue = 0;
      let closingBalance = product.currentStock || 0;

      if (history.length > 0) {
        const firstTransaction = history[0];
        openingBalance =
          firstTransaction.balance -
          firstTransaction.quantityIn +
          firstTransaction.quantityOut;
        const lastTransaction = history[history.length - 1];
        closingBalance = lastTransaction.balance;

        history.forEach((transaction) => {
          totalReceipt += transaction.quantityIn || 0;
          totalIssue += transaction.quantityOut || 0;
        });
      } else {
        openingBalance = closingBalance;
      }

      return {
        product: {
          _id: product._id,
          code: product.code,
          name: product.name,
          unit: product.unit,
          price: product.price,
          minStock: product.minStock,
          maxStock: product.maxStock,
        },
        warehouse: product.warehouse,
        openingBalance,
        totalReceipt,
        totalIssue,
        closingBalance,
        transactionCount: history.length,
      };
    })
  );

  const filteredCards = cards.filter((card) => card !== null);
  const total = await Product.countDocuments(query);

  return successResponse(res, {
    cards: filteredCards,
    totalPages: Math.ceil(total / limit),
    currentPage: page,
    total,
  });
});

module.exports = {
  getCards,
  getCardById,
  getCardByProduct,
  getTransactionHistory,
  getCardSummary,
};
