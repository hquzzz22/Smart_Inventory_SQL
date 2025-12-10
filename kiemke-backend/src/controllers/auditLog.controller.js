const AuditLog = require("../models/auditLog.model");
const Asset = require("../models/asset.model");
const InventorySheet = require("../models/inventorySheet.model");

/**
 * GET /api/audit-logs
 * Lấy danh sách audit logs với filter
 * Query params:
 *  - entityType: asset | inventorySheet | inventoryCheck | user
 *  - entityId: ID của entity
 *  - action: create | update | delete | check | uncheck | lock | unlock
 *  - performedBy: username
 *  - fromDate, toDate: lọc theo thời gian
 *  - page, limit: phân trang
 */
exports.getAuditLogs = async (req, res) => {
  try {
    const {
      entityType,
      entityId,
      action,
      performedBy,
      fromDate,
      toDate,
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    if (entityType) query.entityType = entityType;
    if (entityId) query.entityId = entityId;
    if (action) query.action = action;
    if (performedBy) query.performedBy = performedBy;

    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate)
        query.createdAt.$gte = new Date(fromDate + "T00:00:00.000Z");
      if (toDate) query.createdAt.$lte = new Date(toDate + "T23:59:59.999Z");
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments(query),
    ]);

    res.json({
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getAuditLogs error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/audit-logs/asset/:assetId
 * Lấy lịch sử thay đổi của 1 tài sản
 */
exports.getAssetHistory = async (req, res) => {
  try {
    const { assetId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Kiểm tra tài sản có tồn tại không
    const asset = await Asset.findById(assetId);
    if (!asset) {
      return res.status(404).json({ message: "Không tìm thấy tài sản" });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [logs, total] = await Promise.all([
      AuditLog.find({
        entityType: "asset",
        entityId: assetId,
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments({
        entityType: "asset",
        entityId: assetId,
      }),
    ]);

    res.json({
      asset: {
        _id: asset._id,
        assetCode: asset.assetCode,
        assetName: asset.assetName,
      },
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getAssetHistory error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/audit-logs/sheet/:sheetId
 * Lấy lịch sử thay đổi của 1 phiếu kiểm kê
 */
exports.getSheetHistory = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Kiểm tra phiếu có tồn tại không
    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Lấy cả lịch sử của phiếu và các lần kiểm kê trong phiếu
    const [logs, total] = await Promise.all([
      AuditLog.find({
        $or: [
          {
            entityType: "inventorySheet",
            entityId: sheetId,
          },
          {
            entityType: "inventoryCheck",
            "metadata.sheetCode": sheet.sheetCode,
          },
        ],
      })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      AuditLog.countDocuments({
        $or: [
          {
            entityType: "inventorySheet",
            entityId: sheetId,
          },
          {
            entityType: "inventoryCheck",
            "metadata.sheetCode": sheet.sheetCode,
          },
        ],
      }),
    ]);

    res.json({
      sheet: {
        _id: sheet._id,
        sheetCode: sheet.sheetCode,
        name: sheet.name,
      },
      logs,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getSheetHistory error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/audit-logs/stats
 * Thống kê audit logs
 */
exports.getAuditStats = async (req, res) => {
  try {
    const { fromDate, toDate } = req.query;

    const matchQuery = {};
    if (fromDate || toDate) {
      matchQuery.createdAt = {};
      if (fromDate)
        matchQuery.createdAt.$gte = new Date(fromDate + "T00:00:00.000Z");
      if (toDate)
        matchQuery.createdAt.$lte = new Date(toDate + "T23:59:59.999Z");
    }

    const [
      actionStats,
      entityTypeStats,
      userStats,
      recentActivities,
      totalLogs,
    ] = await Promise.all([
      // Thống kê theo action
      AuditLog.aggregate([
        { $match: matchQuery },
        { $group: { _id: "$action", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Thống kê theo entityType
      AuditLog.aggregate([
        { $match: matchQuery },
        { $group: { _id: "$entityType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),

      // Top 10 users hoạt động nhiều nhất
      AuditLog.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: "$performedBy",
            count: { $sum: 1 },
            lastActivity: { $max: "$createdAt" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // 20 hoạt động gần nhất
      AuditLog.find(matchQuery).sort({ createdAt: -1 }).limit(20).lean(),

      // Tổng số logs
      AuditLog.countDocuments(matchQuery),
    ]);

    res.json({
      summary: {
        total: totalLogs,
        byAction: actionStats,
        byEntityType: entityTypeStats,
      },
      topUsers: userStats,
      recentActivities,
    });
  } catch (err) {
    console.error("getAuditStats error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * DELETE /api/audit-logs/cleanup
 * Xóa logs cũ hơn X ngày (chỉ admin)
 */
exports.cleanupOldLogs = async (req, res) => {
  try {
    const { daysOld = 90 } = req.body;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(daysOld));

    const result = await AuditLog.deleteMany({
      createdAt: { $lt: cutoffDate },
    });

    res.json({
      message: `Đã xóa ${result.deletedCount} logs cũ hơn ${daysOld} ngày`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error("cleanupOldLogs error:", err);
    res.status(500).json({ message: "Server error" });
  }
};