const Asset = require("../models/asset.model");
const AuditLog = require("../models/auditLog.model");

// Lấy danh sách các nhà máy distinct
exports.getFactories = async (req, res) => {
  try {
    const factories = await Asset.distinct("factoryShortName", {
      factoryShortName: { $ne: null },
    });

    res.json({ factories });
  } catch (err) {
    console.error("getFactories error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Lấy danh sách tài sản với filter
exports.getAssets = async (req, res) => {
  try {
    const {
      area,
      departmentCode,
      search,
      factory,
      page = 1,
      limit = 50,
    } = req.query;

    const query = {};

    if (factory) {
      query.factoryShortName = factory;
    }

    if (area) {
      query.area = area;
    }

    if (departmentCode) {
      query.departmentCode = departmentCode;
    }

    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { assetCode: regex },
        { assetName: regex },
        { epc: regex },
        { partNumber: regex },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [assets, total] = await Promise.all([
      // IMPORTANT: sort by a stable unique field to avoid duplicates across pages
      // createdAt can be identical for many rows (e.g. imported in bulk), causing page overlap.
      Asset.find(query)
        .sort({ _id: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Asset.countDocuments(query),
    ]);

    res.json({
      assets,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ MỚI: Xuất Excel tất cả tài sản theo filter
exports.exportAssets = async (req, res) => {
  try {
    const { area, departmentCode, search, factory } = req.query;

    const query = {};

    if (factory) {
      query.factoryShortName = factory;
    }

    if (area) {
      query.area = area;
    }

    if (departmentCode) {
      query.departmentCode = departmentCode;
    }

    if (search) {
      const regex = new RegExp(search, "i");
      query.$or = [
        { assetCode: regex },
        { assetName: regex },
        { epc: regex },
        { partNumber: regex },
      ];
    }

    // Lấy TẤT CẢ dữ liệu theo filter (không phân trang)
    const assets = await Asset.find(query).sort({ _id: -1 }).lean();

    res.json({
      assets,
      total: assets.length,
    });
  } catch (err) {
    console.error("exportAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Lấy 1 tài sản theo ID
exports.getAssetById = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);

    if (!asset) {
      return res.status(404).json({ message: "Không tìm thấy tài sản" });
    }

    res.json(asset);
  } catch (err) {
    console.error("getAssetById error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Tạo 1 asset mới

// ✅ CẬP NHẬT: Tạo 1 asset mới + ghi audit log
exports.createAsset = async (req, res) => {
  try {
    const asset = new Asset(req.body);
    await asset.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "asset",
      entityId: asset._id,
      action: "create",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        new: asset.toObject(),
      },
      metadata: {
        source: "web",
        assetCode: asset.assetCode,
        assetName: asset.assetName,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.status(201).json(asset);
  } catch (err) {
    console.error("createAsset error:", err);
    res.status(400).json({ message: "Bad request", error: err.message });
  }
};

// ✅ CẬP NHẬT: Cập nhật tài sản + ghi audit log
exports.updateAsset = async (req, res) => {
  try {
    // Lấy giá trị cũ trước khi update
    const oldAsset = await Asset.findById(req.params.id).lean();

    if (!oldAsset) {
      return res.status(404).json({ message: "Không tìm thấy tài sản" });
    }

    const asset = await Asset.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    // So sánh và ghi lại những field thay đổi
    const changedFields = {};
    Object.keys(req.body).forEach((key) => {
      // Bỏ qua các field hệ thống
      if (
        key === "_id" ||
        key === "__v" ||
        key === "createdAt" ||
        key === "updatedAt"
      ) {
        return;
      }

      const oldValue = oldAsset[key];
      const newValue = req.body[key];

      // So sánh giá trị (xử lý null, undefined, empty string)
      const oldStr =
        oldValue === null || oldValue === undefined ? "" : String(oldValue);
      const newStr =
        newValue === null || newValue === undefined ? "" : String(newValue);

      if (oldStr !== newStr) {
        changedFields[key] = {
          old: oldValue,
          new: newValue,
        };
      }
    });

    // Chỉ ghi log nếu có thay đổi
    if (Object.keys(changedFields).length > 0) {
      await AuditLog.create({
        entityType: "asset",
        entityId: asset._id,
        action: "update",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          old: oldAsset,
          new: asset.toObject(),
          fields: changedFields,
        },
        metadata: {
          source: "web",
          assetCode: asset.assetCode,
          assetName: asset.assetName,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });

      console.log(`✅ Audit log created for asset ${asset.assetCode}:`, {
        changedFieldsCount: Object.keys(changedFields).length,
        fields: Object.keys(changedFields),
      });
    } else {
      console.log(`ℹ️ No changes detected for asset ${asset.assetCode}`);
    }

    res.json(asset);
  } catch (err) {
    console.error("updateAsset error:", err);
    res.status(400).json({ message: "Bad request", error: err.message });
  }
};

// ✅ CẬP NHẬT: Xóa tài sản + ghi audit log
exports.deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findByIdAndDelete(req.params.id);

    if (!asset) {
      return res.status(404).json({ message: "Không tìm thấy tài sản" });
    }

    // Ghi audit log
    await AuditLog.create({
      entityType: "asset",
      entityId: asset._id,
      action: "delete",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: asset.toObject(),
      },
      metadata: {
        source: "web",
        assetCode: asset.assetCode,
        assetName: asset.assetName,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã xóa tài sản thành công" });
  } catch (err) {
    console.error("deleteAsset error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Lấy danh sách khu vực & bộ phận distinct theo nhà máy
exports.getMetaByFactory = async (req, res) => {
  try {
    const { factory } = req.params;

    // Khu vực giữ nguyên
    const areas = await Asset.distinct("area", {
      factoryShortName: factory,
      area: { $ne: null },
    });

    // Lấy cặp (departmentCode, departmentNameZh) duy nhất theo nhà máy
    const deptPairs = await Asset.aggregate([
      {
        $match: {
          factoryShortName: factory,
          departmentCode: { $ne: null },
          departmentNameZh: { $ne: null },
        },
      },
      {
        $group: {
          _id: {
            code: "$departmentCode",
            name: "$departmentNameZh",
          },
        },
      },
      {
        $project: {
          _id: 0,
          code: "$_id.code",
          name: "$_id.name",
        },
      },
      {
        $sort: { code: 1 },
      },
    ]);

    res.json({
      areas,
      departments: deptPairs,
    });
  } catch (err) {
    console.error("getMetaByFactory error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Lấy danh sách khu vực & bộ phận distinct
exports.getMeta = async (req, res) => {
  try {
    const areas = await Asset.distinct("area");
    const deptCodes = await Asset.distinct("departmentCode");
    const deptNames = await Asset.distinct("departmentNameZh");

    res.json({
      areas: areas.filter((v) => v && v !== ""),
      departmentCodes: deptCodes.filter((v) => v && v !== ""),
      departmentNames: deptNames.filter((v) => v && v !== ""),
    });
  } catch (err) {
    console.error("getMeta error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
