const InventorySheet = require("../models/inventorySheet.model");
const AuditLog = require("../models/auditLog.model");
const mongoose = require("mongoose");
const User = require("../models/user.model");

const Asset = require("../models/asset.model");
const InventoryCheck = require("../models/inventoryCheck.model");
const ExtraScanned = require("../models/extraScanned.model");
const XLSX = require("xlsx");

/**
 * POST /api/inventory-sheets
 * Tạo phiếu kiểm kê mới
 * name do người dùng đặt
 * areas: mảng khu vực
 * departments: mảng bộ phận
 */
// exports.createSheet = async (req, res) => {
//   try {
//     let { sheetCode, name, areas, departments, createdBy, note } = req.body;

//     // name bắt buộc (bạn tự đặt tên phiếu)
//     if (!name || !name.trim()) {
//       return res.status(400).json({ message: "name (tên phiếu) là bắt buộc" });
//     }

//     // sheetCode cũng nên có (để sau này tra cứu, in ấn)
//     if (!sheetCode || !sheetCode.trim()) {
//       return res
//         .status(400)
//         .json({ message: "sheetCode (mã phiếu) là bắt buộc" });
//     }

//     // Chuẩn hóa areas & departments về dạng mảng
//     if (!Array.isArray(areas)) {
//       areas = areas ? [areas] : [];
//     }
//     if (!Array.isArray(departments)) {
//       departments = departments ? [departments] : [];
//     }

//     // Loại bỏ phần tử rỗng, null
//     areas = areas.map((a) => (a || "").trim()).filter((a) => a !== "");
//     departments = departments
//       .map((d) => (d || "").trim())
//       .filter((d) => d !== "");

//     // Bắt buộc phải có ít nhất 1 khu vực hoặc 1 bộ phận
//     if (areas.length === 0 && departments.length === 0) {
//       return res.status(400).json({
//         message: "Phiếu phải có ít nhất 1 khu vực hoặc 1 bộ phận",
//       });
//     }

//     const sheet = new InventorySheet({
//       sheetCode: sheetCode.trim(),
//       name: name.trim(),
//       areas,
//       departments,
//       createdBy: createdBy || null,
//       note: note || null,
//       status: "in_progress", // hoặc 'draft' nếu bạn muốn tạo nháp trước
//     });

//     await sheet.save();

//     res.status(201).json(sheet);
//   } catch (err) {
//     console.error("createSheet error:", err);
//     // bắt lỗi trùng sheetCode (unique)
//     if (err.code === 11000) {
//       return res.status(400).json({
//         message: "sheetCode đã tồn tại, vui lòng dùng mã khác",
//       });
//     }
//     res.status(500).json({ message: "Server error", error: err.message });
//   }
// };

// ✅ CẬP NHẬT: Tạo phiếu + ghi audit log + phân công user
exports.createSheet = async (req, res) => {
  try {
    let {
      sheetCode,
      name,
      factoryShortName,
      areas,
      departments,
      createdBy,
      note,
      assignments, // ✅ MỚI: Danh sách phân công user
    } = req.body;

    // Validation cơ bản
    if (!name || !name.trim()) {
      return res.status(400).json({ message: "name (tên phiếu) là bắt buộc" });
    }

    if (!sheetCode || !sheetCode.trim()) {
      return res
        .status(400)
        .json({ message: "sheetCode (mã phiếu) là bắt buộc" });
    }

    if (!factoryShortName || !factoryShortName.trim()) {
      return res.status(400).json({ message: "factoryShortName là bắt buộc" });
    }

    // Chuẩn hóa areas & departments về dạng mảng
    if (!Array.isArray(areas)) {
      areas = areas ? [areas] : [];
    }
    if (!Array.isArray(departments)) {
      departments = departments ? [departments] : [];
    }

    // Loại bỏ phần tử rỗng, null
    areas = areas.map((a) => (a || "").trim()).filter((a) => a !== "");
    departments = departments
      .map((d) => (d || "").trim())
      .filter((d) => d !== "");

    // Bắt buộc phải có ít nhất 1 khu vực hoặc 1 bộ phận
    if (areas.length === 0 && departments.length === 0) {
      return res.status(400).json({
        message: "Phiếu phải có ít nhất 1 khu vực hoặc 1 bộ phận",
      });
    }

    // ✅ Xử lý phân công user
    let processedAssignments = [];
    if (assignments && Array.isArray(assignments) && assignments.length > 0) {
      for (const assignment of assignments) {
        const {
          userId,
          areas: assignedAreas,
          departments: assignedDepartments,
        } = assignment;

        if (!userId || !mongoose.isValidObjectId(userId)) {
          return res.status(400).json({
            message: "userId không hợp lệ trong assignments",
          });
        }

        // Kiểm tra user có tồn tại không
        const user = await User.findById(userId);
        if (!user || !user.isActive) {
          return res.status(400).json({
            message: `User với ID ${userId} không tồn tại hoặc đã bị vô hiệu hóa`,
          });
        }

        // Chuẩn hóa areas và departments của assignment
        let normalizedAreas = [];
        let normalizedDepartments = [];

        if (assignedAreas && Array.isArray(assignedAreas)) {
          normalizedAreas = assignedAreas
            .map((a) => (a || "").trim())
            .filter((a) => a !== "");
        } else if (assignedAreas) {
          normalizedAreas = [assignedAreas.toString().trim()].filter(
            (a) => a !== ""
          );
        }

        if (assignedDepartments && Array.isArray(assignedDepartments)) {
          normalizedDepartments = assignedDepartments
            .map((d) => (d || "").trim())
            .filter((d) => d !== "");
        } else if (assignedDepartments) {
          normalizedDepartments = [
            assignedDepartments.toString().trim(),
          ].filter((d) => d !== "");
        }

        // Phải có ít nhất 1 khu vực hoặc 1 bộ phận được phân công
        if (
          normalizedAreas.length === 0 &&
          normalizedDepartments.length === 0
        ) {
          return res.status(400).json({
            message: `Assignment cho user ${user.username} phải có ít nhất 1 khu vực hoặc 1 bộ phận`,
          });
        }

        // Kiểm tra areas/departments được phân công có thuộc phiếu không
        const validAreas = normalizedAreas.filter((a) => areas.includes(a));
        const validDepartments = normalizedDepartments.filter((d) =>
          departments.includes(d)
        );

        if (validAreas.length === 0 && validDepartments.length === 0) {
          return res.status(400).json({
            message: `Khu vực/bộ phận được phân công cho user ${user.username} không thuộc phiếu này`,
          });
        }

        processedAssignments.push({
          userId: user._id,
          username: user.username,
          fullName: user.fullName || user.username,
          areas: normalizedAreas,
          departments: normalizedDepartments,
          assignedBy: req.user?.username || createdBy || "system",
          assignedAt: new Date(),
        });
      }
    }

    // ✅ Nếu checker tạo phiếu, tự động thêm checker đó vào assignments
    if (req.user && req.user.role === "checker") {
      const checkerId = req.user.id;
      // Kiểm tra xem checker đã có trong assignments chưa
      const alreadyAssigned = processedAssignments.some(
        (assignment) => assignment.userId.toString() === checkerId
      );

      if (!alreadyAssigned) {
        // Thêm checker vào assignments với toàn bộ areas và departments của phiếu
        processedAssignments.push({
          userId: new mongoose.Types.ObjectId(checkerId),
          username: req.user.username,
          fullName: req.user.fullName || req.user.username,
          areas: areas, // Toàn bộ areas của phiếu
          departments: departments, // Toàn bộ departments của phiếu
          assignedBy: req.user.username,
          assignedAt: new Date(),
        });
      }
    }

    // ✅ Đảm bảo createdBy được set đúng (ưu tiên từ req.user nếu có)
    const finalCreatedBy = req.user?.username || createdBy || null;

    const sheet = new InventorySheet({
      sheetCode: sheetCode.trim(),
      name: name.trim(),
      factoryShortName: factoryShortName.trim(),
      areas,
      departments,
      createdBy: finalCreatedBy,
      note: note || null,
      status: "in_progress",
      assignments: processedAssignments, // ✅ Lưu phân công
    });

    await sheet.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "create",
      performedBy: req.user?.username || createdBy || "system",
      performedByName: req.user?.fullName,
      changes: {
        new: sheet.toObject(),
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.status(201).json(sheet);
  } catch (err) {
    console.error("createSheet error:", err);
    if (err.code === 11000) {
      return res.status(400).json({
        message: "sheetCode đã tồn tại, vui lòng dùng mã khác",
      });
    }
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
/**
 * GET /api/inventory-sheets
 * Lấy danh sách phiếu kiểm kê
 * - Admin: thấy tất cả phiếu
 * - User khác: chỉ thấy phiếu được phân công
 */
exports.getSheets = async (req, res) => {
  try {
    let query = { isDeleted: false };

    // ✅ Nếu không phải admin, chỉ hiển thị phiếu được phân công (trong assignments)
    // Khi bỏ phân công, checker sẽ không thấy phiếu đó nữa, dù họ có tạo nó hay không
    if (req.user && req.user.role !== "admin") {
      const userId = req.user.id;
      const userIdObjectId = new mongoose.Types.ObjectId(userId);

      // Chỉ hiển thị phiếu được phân công (có trong assignments)
      query["assignments.userId"] = userIdObjectId;
    }

    const sheets = await InventorySheet.find(query).sort({
      createdAt: -1,
    });
    res.json(sheets);
  } catch (err) {
    console.error("getSheets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/inventory-sheets/:id
 * Lấy chi tiết 1 phiếu
 * - Admin: xem được tất cả phiếu
 * - User khác: chỉ xem được phiếu được phân công
 */
exports.getSheetById = async (req, res) => {
  try {
    const sheet = await InventorySheet.findById(req.params.id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    // ✅ Kiểm tra quyền truy cập: nếu không phải admin, phải được phân công (có trong assignments)
    // Khi bỏ phân công, checker sẽ không xem được phiếu đó nữa, dù họ có tạo nó hay không
    if (req.user && req.user.role !== "admin") {
      const userId = req.user.id;
      const isAssigned =
        sheet.assignments?.some(
          (assignment) => assignment.userId.toString() === userId
        ) || false;

      if (!isAssigned) {
        return res.status(403).json({
          message: "Bạn không có quyền xem phiếu kiểm kê này",
        });
      }
    }

    res.json(sheet);
  } catch (err) {
    console.error("getSheetById error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ... các hàm createSheet, getSheets, getSheetById ở trên ...

/**
 * GET /api/inventory-sheets/:sheetId/assets
 * Lấy danh sách tài sản thuộc phiếu (lọc theo areas + departments trong phiếu)
 * Hỗ trợ search theo MTS (assetCode), tên tài sản, EPC
 * Query:
 *   - search: chuỗi tìm kiếm
 *   - onlyUnchecked=1: chỉ trả tài sản chưa kiểm kê
 */
exports.getSheetAssets = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search, onlyUnchecked, status, page, limit } = req.query;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    // Pagination
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50; // Mặc định 50 items mỗi trang
    const skip = (pageNum - 1) * limitNum;

    // 1. Lấy phiếu
    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // 2. Match theo areas + departments của phiếu
    const orConds = [];
    if (sheet.areas && sheet.areas.length > 0) {
      orConds.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      orConds.push({ departmentCode: { $in: sheet.departments } });
    }
    if (orConds.length === 0) {
      return res.json({
        data: [],
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: 0,
          totalAfterFilter: 0,
          hasMore: false,
          totalPages: 1,
        },
      });
    }

    const matchStage = { $and: [{ $or: orConds }] };

    // 3. Search (assetCode / assetName / epc)
    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      matchStage.$and.push({
        $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
      });
    }

    const sheetObjectId = new mongoose.Types.ObjectId(sheetId);
    const wantUnchecked =
      String(onlyUnchecked) === "1" || status === "unchecked";
    const wantChecked = status === "checked";

    // 4. Aggregate: join InventoryCheck để filter checked/unchecked + phân trang đúng
    const pipeline = [
      { $match: matchStage },
      {
        $lookup: {
          from: "inventoryChecks",
          let: { aid: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$assetId", "$$aid"] },
                    { $eq: ["$sheetId", sheetObjectId] },
                  ],
                },
              },
            },
            { $project: { checked: 1, checkedBy: 1, checkedAt: 1, note: 1 } },
          ],
          as: "check",
        },
      },
      { $addFields: { check: { $arrayElemAt: ["$check", 0] } } },
      {
        $addFields: {
          checked: { $ifNull: ["$check.checked", false] },
          checkedBy: "$check.checkedBy",
          checkedAt: "$check.checkedAt",
          note: "$check.note",
          departmentName: "$departmentNameZh",
        },
      },
      {
        $project: {
          _id: 1,
          assetCode: 1,
          assetName: 1,
          area: 1,
          departmentCode: 1,
          departmentName: 1,
          epc: 1,
          checked: 1,
          checkedBy: 1,
          checkedAt: 1,
          note: 1,
        },
      },
    ];

    if (wantChecked) pipeline.push({ $match: { checked: true } });
    else if (wantUnchecked) pipeline.push({ $match: { checked: false } });

    pipeline.push({ $sort: { assetCode: 1 } });
    pipeline.push({
      $facet: {
        data: [{ $skip: skip }, { $limit: limitNum }],
        total: [{ $count: "count" }],
      },
    });

    const agg = await Asset.aggregate(pipeline);
    const data = agg?.[0]?.data || [];
    const total = agg?.[0]?.total?.[0]?.count || 0;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const hasMore = pageNum < totalPages;

    res.json({
      data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalAfterFilter: total,
        hasMore,
        totalPages,
      },
    });
  } catch (err) {
    console.error("getSheetAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ... createSheet, getSheets, getSheetById, getSheetAssets ở trên ...

/**
 * GET /api/inventory-sheets/:sheetId/assets/grouped
 * Trả về 2 nhóm tài sản: đã kiểm kê & chưa kiểm kê
 */
exports.getSheetAssetsGrouped = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search } = req.query;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Điều kiện lọc tài sản theo phiếu (y chang getSheetAssets)
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        checked: [],
        unchecked: [],
        totalChecked: 0,
        totalUnchecked: 0,
      });
    }

    // Search theo MTS / tên / EPC (optional)
    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      assetQuery.$and = [
        {
          $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
        },
      ];
    }

    const assets = await Asset.find(assetQuery).lean();
    if (assets.length === 0) {
      return res.json({
        checked: [],
        unchecked: [],
        totalChecked: 0,
        totalUnchecked: 0,
      });
    }

    const assetIds = assets.map((a) => a._id);

    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
    })
      .select(
        "assetId checked checkedBy checkedAt note sourceType sourceSheetCodes"
      )
      .lean();

    const checkMap = {};
    checks.forEach((c) => {
      checkMap[c.assetId.toString()] = c;
    });

    // Gộp & chia nhóm
    const checked = [];
    const unchecked = [];

    assets.forEach((a) => {
      const check = checkMap[a._id.toString()];
      const item = {
        _id: a._id,
        assetCode: a.assetCode,
        assetName: a.assetName,
        area: a.area,
        departmentCode: a.departmentCode,
        departmentName: a.departmentNameZh,
        epc: a.epc,
        checked: !!(check && check.checked),
        checkedBy: check ? check.checkedBy : null,
        checkedAt: check ? check.checkedAt : null,
      };

      if (item.checked) {
        checked.push(item);
      } else {
        unchecked.push(item);
      }
    });

    res.json({
      checked,
      unchecked,
      totalChecked: checked.length,
      totalUnchecked: unchecked.length,
    });
  } catch (err) {
    console.error("getSheetAssetsGrouped error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ MỚI: Báo cáo theo phiếu (tổng tài sản trong phạm vi + breakdown theo nguồn kiểm kê)
exports.getSheetReport = async (req, res) => {
  try {
    const { sheetId } = req.params;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Giữ nguyên logic phạm vi như các API khác: area OR department
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        totalAssets: 0,
        checkedTotal: 0,
        uncheckedTotal: 0,
        bySource: { manual: 0, scanner: 0, reconcile: 0 },
      });
    }

    // Lấy danh sách assetId thuộc phiếu để tính total/unchecked chính xác
    const assets = await Asset.find(assetQuery).select("_id").lean();
    const assetIds = assets.map((a) => a._id);

    if (assetIds.length === 0) {
      return res.json({
        totalAssets: 0,
        checkedTotal: 0,
        uncheckedTotal: 0,
        bySource: { manual: 0, scanner: 0, reconcile: 0 },
      });
    }

    const agg = await InventoryCheck.aggregate([
      {
        $match: {
          sheetId: sheet._id,
          assetId: { $in: assetIds },
          checked: true,
        },
      },
      {
        $group: {
          _id: "$sourceType",
          count: { $sum: 1 },
        },
      },
    ]);

    const bySource = { manual: 0, scanner: 0, reconcile: 0 };
    for (const row of agg) {
      if (row._id === "manual") bySource.manual = row.count;
      else if (row._id === "scanner") bySource.scanner = row.count;
      else if (row._id === "reconcile") bySource.reconcile = row.count;
      // Nếu dữ liệu cũ chưa có sourceType thì coi là manual
      else if (!row._id || row._id === null) bySource.manual += row.count;
    }

    const checkedTotal =
      bySource.manual + bySource.scanner + bySource.reconcile;
    const totalAssets = assetIds.length;
    const uncheckedTotal = Math.max(0, totalAssets - checkedTotal);

    res.json({
      totalAssets,
      checkedTotal,
      uncheckedTotal,
      bySource,
    });
  } catch (err) {
    console.error("getSheetReport error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getSheetSummary = async (req, res) => {
  try {
    const { sheetId } = req.params;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Điều kiện lọc tài sản giống getSheetAssets
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        totalAssets: 0,
        totalChecked: 0,
        totalUnchecked: 0,
        totalExtraScanned: 0, // ✅ MỚI: Số lượng quét thừa
      });
    }

    const assets = await Asset.find(assetQuery).select("_id").lean();
    const assetIds = assets.map((a) => a._id);

    if (assetIds.length === 0) {
      return res.json({
        totalAssets: 0,
        totalChecked: 0,
        totalUnchecked: 0,
        totalExtraScanned: 0,
      });
    }

    // Đếm số tài sản đã có dòng check trong InventoryCheck với checked = true
    const checkedCount = await InventoryCheck.countDocuments({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
      checked: true,
    });

    // ✅ MỚI: Đếm số lượng quét thừa từ collection ExtraScanned
    const extraScannedCount = await ExtraScanned.countDocuments({
      sheetId: sheet._id,
    });

    const totalAssets = assetIds.length;
    const totalChecked = checkedCount;
    const totalUnchecked = totalAssets - totalChecked;

    res.json({
      totalAssets,
      totalChecked,
      totalUnchecked,
      totalExtraScanned: extraScannedCount, // ✅ MỚI
    });
  } catch (err) {
    console.error("getSheetSummary error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/inventory-sheets/:sheetId/export?status=checked|unchecked
 * Xuất Excel danh sách tài sản trong phiếu:
 *  - status=checked   -> chỉ tài sản đã kiểm kê
 *  - status=unchecked -> chỉ tài sản chưa kiểm kê
 *  - không truyền     -> tất cả
 */
exports.exportSheetAssets = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { status } = req.query; // "checked" | "unchecked" | undefined

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // 1. Điều kiện lọc tài sản giống getSheetAssets
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      // Hiện tại phiếu lưu mã bộ phận (YSG92, YS11, ...)
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.status(400).json({
        message: "Phiếu không có cấu hình khu vực/bộ phận",
      });
    }

    // 2. Lấy tất cả tài sản thuộc phiếu
    const assets = await Asset.find(assetQuery).lean();
    if (assets.length === 0) {
      return res.status(400).json({
        message: "Không có tài sản nào trong phiếu để xuất",
      });
    }

    const assetIds = assets.map((a) => a._id);

    // 3. Lấy trạng thái kiểm kê cho các tài sản đó
    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
    }).lean();

    const checkMap = {};
    checks.forEach((c) => {
      checkMap[c.assetId.toString()] = c;
    });

    // 4. Gộp dữ liệu & lọc theo status (nếu có)
    let rows = assets.map((a) => {
      const check = checkMap[a._id.toString()];
      const checked = !!(check && check.checked);

      return {
        "Mã tài sản": a.assetCode || "",
        "Tên tài sản": a.assetName || "",
        "Khu vực": a.area || "",
        "Mã bộ phận": a.departmentCode || "",
        "Tên bộ phận": a.departmentNameZh || "",
        "Trạng thái kiểm kê": checked ? "Đã kiểm kê" : "Chưa kiểm kê",
        "Người kiểm kê": check && check.checkedBy ? check.checkedBy : "",
        "Thời gian kiểm kê":
          check && check.checkedAt
            ? new Date(check.checkedAt).toLocaleString("vi-VN")
            : "",
        "Nguồn kiểm kê":
          checked && check && check.sourceType
            ? check.sourceType === "manual"
              ? "Thủ công"
              : check.sourceType === "scanner"
              ? "Scanner"
              : check.sourceType === "reconcile"
              ? "Đối chiếu thiếu"
              : check.sourceType
            : "",
        "Phiếu nguồn đối chiếu":
          checked &&
          check &&
          check.sourceType === "reconcile" &&
          check.sourceSheetCodes?.length
            ? check.sourceSheetCodes.join(", ")
            : "",
        "Nguồn gốc/ghi chú": checked && check && check.note ? check.note : "",
      };
    });

    if (status === "checked") {
      rows = rows.filter((r) => r["Trạng thái kiểm kê"] === "Đã kiểm kê");
    } else if (status === "unchecked") {
      rows = rows.filter((r) => r["Trạng thái kiểm kê"] === "Chưa kiểm kê");
    }

    if (rows.length === 0) {
      return res
        .status(400)
        .json({ message: "Không có dữ liệu phù hợp để xuất" });
    }

    // 5. Tạo file Excel
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "KiemKe");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    const safeCode = (sheet.sheetCode || "PHIEU").replace(
      /[^a-zA-Z0-9-_]/g,
      "_"
    );

    let suffix = "";
    if (status === "checked") suffix = "_DA_KIEM_KE";
    else if (status === "unchecked") suffix = "_CHUA_KIEM_KE";

    const filename = `${safeCode}${suffix}.xlsx`;

    // 6. Gửi file về client
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);
  } catch (err) {
    console.error("exportSheetAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/inventory-sheets/:id/lock
 * Khóa phiếu -> không cho kiểm kê thêm
 */
// ✅ CẬP NHẬT: Khóa phiếu + ghi audit log
exports.lockSheet = async (req, res) => {
  try {
    const { id } = req.params;

    const sheet = await InventorySheet.findById(id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const oldStatus = sheet.status;
    sheet.status = "locked";
    await sheet.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "lock",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: { status: oldStatus },
        new: { status: "locked" },
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã khóa phiếu", sheet });
  } catch (err) {
    console.error("lockSheet error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/inventory-sheets/:id/unlock
 * Mở khóa phiếu
 */
// ✅ CẬP NHẬT: Mở khóa phiếu + ghi audit log
exports.unlockSheet = async (req, res) => {
  try {
    const { id } = req.params;

    const sheet = await InventorySheet.findById(id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const oldStatus = sheet.status;
    sheet.status = "in_progress";
    await sheet.save();

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "unlock",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: { status: oldStatus },
        new: { status: "in_progress" },
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã mở khóa phiếu", sheet });
  } catch (err) {
    console.error("unlockSheet error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * DELETE /api/inventory-sheets/:id
 * Xóa mềm phiếu + xóa luôn dữ liệu kiểm kê của phiếu
 */
// ✅ CẬP NHẬT: Xóa phiếu + ghi audit log
//hàm này là hàm ko xóa hẳn
// exports.deleteSheet = async (req, res) => {
//   try {
//     const { id } = req.params;

//     const sheet = await InventorySheet.findById(id);
//     if (!sheet || sheet.isDeleted) {
//       return res.status(404).json({ message: "Không tìm thấy phiếu" });
//     }

//     const oldSheet = sheet.toObject();
//     sheet.isDeleted = true;
//     await sheet.save();

//     await InventoryCheck.deleteMany({ sheetId: sheet._id });

//     await AuditLog.create({
//       entityType: "inventorySheet",
//       entityId: sheet._id,
//       action: "delete",
//       performedBy: req.user?.username || "system",
//       performedByName: req.user?.fullName,
//       changes: {
//         old: oldSheet,
//       },
//       metadata: {
//         source: "web",
//         sheetCode: sheet.sheetCode,
//         sheetName: sheet.name,
//         ipAddress: req.ip,
//         userAgent: req.get("user-agent"),
//       },
//     });

//     res.json({ message: "Đã xóa phiếu (mềm)" });
//   } catch (err) {
//     console.error("deleteSheet error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// hàm này là hàm xóa hẳn

exports.deleteSheet = async (req, res) => {
  try {
    const { id } = req.params;

    const sheet = await InventorySheet.findById(id);
    if (!sheet) {
      // ← Bỏ điều kiện sheet.isDeleted
      return res.status(404).json({ message: "Không tìm thấy phiếu" });
    }

    const oldSheet = sheet.toObject();

    // ✅ XÓA THẬT KHỎI DATABASE
    await InventorySheet.deleteOne({ _id: sheet._id });

    // ✅ Xóa tất cả InventoryCheck của phiếu
    await InventoryCheck.deleteMany({ sheetId: sheet._id });

    // ✅ Xóa tất cả ExtraScanned của phiếu (quét thừa)
    const extraScannedResult = await ExtraScanned.deleteMany({
      sheetId: sheet._id,
    });

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "delete",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: oldSheet,
        deletedExtraScannedCount: extraScannedResult.deletedCount || 0,
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({
      message: "Đã xóa phiếu khỏi database",
      deletedExtraScannedCount: extraScannedResult.deletedCount || 0,
    });
  } catch (err) {
    console.error("deleteSheet error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * GET /api/inventory-sheets/search
 * Query:
 *  - factory
 *  - fromDate
 *  - toDate
 *  - keyword (search sheetCode + name)
 */
exports.searchSheets = async (req, res) => {
  try {
    const { factory, fromDate, toDate, keyword } = req.query;

    const query = {
      isDeleted: false,
    };

    // 🔹 Nếu không phải admin => chỉ được xem phiếu được phân công (giống getSheets)
    if (req.user && req.user.role !== "admin") {
      const userId = req.user.id;
      const userIdObjectId = new mongoose.Types.ObjectId(userId);
      query["assignments.userId"] = userIdObjectId;
    }

    // 🔹 lọc theo xưởng
    if (factory) {
      query.factoryShortName = factory;
    }

    // 🔹 lọc theo thời gian tạo phiếu
    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) {
        query.createdAt.$gte = new Date(fromDate + "T00:00:00.000Z");
      }
      if (toDate) {
        query.createdAt.$lte = new Date(toDate + "T23:59:59.999Z");
      }
    }

    // 🔹 tìm theo tên / mã
    if (keyword && keyword.trim()) {
      const regex = new RegExp(keyword.trim(), "i");
      query.$or = [{ sheetCode: regex }, { name: regex }];
    }

    const sheets = await InventorySheet.find(query).sort({ createdAt: -1 });

    res.json(sheets);
  } catch (err) {
    console.error("searchSheets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ MỚI: GET /api/inventory-sheets/:sheetId/extra-scanned
 * Lấy danh sách tài sản "quét thừa" từ collection ExtraScanned
 */
exports.getExtraScannedAssets = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search, page, limit } = req.query;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Pagination
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 50;
    const skip = (pageNum - 1) * limitNum;

    const sheetObjectId = new mongoose.Types.ObjectId(sheetId);
    const pipeline = [
      { $match: { sheetId: sheetObjectId } },
      { $sort: { scannedAt: -1 } },
      {
        $lookup: {
          from: "assets",
          localField: "assetId",
          foreignField: "_id",
          as: "asset",
        },
      },
      { $unwind: "$asset" },
      {
        $project: {
          _id: "$asset._id",
          assetCode: "$asset.assetCode",
          assetName: "$asset.assetName",
          area: "$asset.area",
          departmentCode: "$asset.departmentCode",
          departmentName: "$asset.departmentNameZh",
          epc: "$epc",
          factoryShortName: "$asset.factoryShortName",
          scannedBy: "$scannedBy",
          scannedAt: "$scannedAt",
          note: "$note",
        },
      },
    ];

    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      pipeline.push({
        $match: {
          $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
        },
      });
    }

    pipeline.push({
      $facet: {
        data: [{ $skip: skip }, { $limit: limitNum }],
        total: [{ $count: "count" }],
      },
    });

    const agg = await ExtraScanned.aggregate(pipeline);
    const data = agg?.[0]?.data || [];
    const total = agg?.[0]?.total?.[0]?.count || 0;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const hasMore = pageNum < totalPages;

    res.json({
      data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalAfterFilter: total,
        hasMore,
        totalPages,
      },
    });
  } catch (err) {
    console.error("getExtraScannedAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ MỚI: DELETE /api/inventory-sheets/:sheetId/extra-scanned/:assetId
 * Xóa một tài sản khỏi danh sách quét thừa
 */
exports.deleteExtraScanned = async (req, res) => {
  try {
    const { sheetId, assetId } = req.params;

    if (
      !mongoose.isValidObjectId(sheetId) ||
      !mongoose.isValidObjectId(assetId)
    ) {
      return res
        .status(400)
        .json({ message: "sheetId hoặc assetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    const deleted = await ExtraScanned.findOneAndDelete({
      sheetId: sheet._id,
      assetId: assetId,
    });

    if (!deleted) {
      return res
        .status(404)
        .json({ message: "Không tìm thấy bản ghi quét thừa" });
    }

    // Ghi audit log
    await AuditLog.create({
      entityType: "extraScanned",
      entityId: assetId,
      action: "delete",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: deleted.toObject(),
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã xóa khỏi danh sách quét thừa" });
  } catch (err) {
    console.error("deleteExtraScanned error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ MỚI: DELETE /api/inventory-sheets/:sheetId/extra-scanned
 * Xóa tất cả quét thừa của phiếu
 */
exports.deleteAllExtraScanned = async (req, res) => {
  try {
    const { sheetId } = req.params;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    const result = await ExtraScanned.deleteMany({
      sheetId: sheet._id,
    });

    // Ghi audit log
    await AuditLog.create({
      entityType: "extraScanned",
      entityId: sheet._id,
      action: "delete_all",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        deletedCount: result.deletedCount,
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({
      message: "Đã xóa tất cả quét thừa",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error("deleteAllExtraScanned error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * PATCH /api/inventory-sheets/:id/assignments
 * Cập nhật phân công user cho phiếu kiểm kê
 * Body: { assignments: [{ userId, username, fullName, areas, departments }] }
 */
exports.updateAssignments = async (req, res) => {
  try {
    const { id } = req.params;
    const { assignments } = req.body;

    console.log("updateAssignments called:", {
      id,
      assignmentsCount: assignments?.length,
      user: req.user?.username,
      role: req.user?.role,
    });

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "ID phiếu không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(id);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Chỉ admin mới được cập nhật phân công
    if (req.user?.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Chỉ admin mới được cập nhật phân công" });
    }

    // Validate assignments
    if (!Array.isArray(assignments)) {
      return res.status(400).json({ message: "assignments phải là một mảng" });
    }

    // Xử lý assignments tương tự như createSheet
    const processedAssignments = [];
    for (const assignment of assignments) {
      if (!assignment.userId || !assignment.username) {
        console.warn("Assignment missing userId or username:", assignment);
        continue; // Bỏ qua assignment không hợp lệ
      }

      // Validate userId là ObjectId hợp lệ
      let userIdObj;
      try {
        // Convert string userId sang ObjectId nếu cần
        userIdObj = mongoose.isValidObjectId(assignment.userId)
          ? new mongoose.Types.ObjectId(assignment.userId)
          : null;
        if (!userIdObj) {
          console.warn(`Invalid userId in assignment: ${assignment.userId}`);
          continue;
        }
      } catch (err) {
        console.warn(`Error converting userId: ${assignment.userId}`, err);
        continue;
      }

      // Lấy thông tin user từ database
      const user = await User.findById(userIdObj);
      if (!user) {
        console.warn(`User not found: ${assignment.userId}`);
        continue;
      }
      if (!user.isActive) {
        console.warn(`User is not active: ${assignment.userId}`);
        continue;
      }

      // Chỉ cho phép checker hoặc admin
      if (user.role !== "checker" && user.role !== "admin") {
        console.warn(`User role not allowed: ${user.role}`);
        continue;
      }

      // Lấy areas và departments từ sheet nếu không được chỉ định
      const assignedAreas = assignment.areas || sheet.areas || [];
      const assignedDepartments =
        assignment.departments || sheet.departments || [];

      processedAssignments.push({
        userId: user._id,
        username: user.username,
        fullName: user.fullName || user.username,
        areas: assignedAreas,
        departments: assignedDepartments,
        assignedBy: req.user?.username || "system",
        assignedAt: new Date(),
      });
    }

    console.log("Processed assignments:", processedAssignments.length);

    // Lưu assignments cũ để ghi log
    const oldAssignments = sheet.assignments || [];

    // Cập nhật assignments
    sheet.assignments = processedAssignments;

    try {
      await sheet.save();
      console.log(
        "Sheet saved successfully with assignments:",
        processedAssignments.length
      );
    } catch (saveError) {
      console.error("Error saving sheet:", saveError);
      // Nếu lỗi validation, trả về thông báo chi tiết hơn
      if (saveError.name === "ValidationError") {
        return res.status(400).json({
          message: "Lỗi validation khi lưu phân công",
          errors: saveError.errors,
        });
      }
      throw saveError; // Re-throw để catch bên ngoài xử lý
    }

    // Ghi audit log (không làm fail request nếu audit log lỗi)
    try {
      await AuditLog.create({
        entityType: "inventorySheet",
        entityId: sheet._id,
        action: "update_assignments",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          old: { assignments: oldAssignments },
          new: { assignments: processedAssignments },
        },
        metadata: {
          source: "web",
          sheetCode: sheet.sheetCode,
          sheetName: sheet.name,
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });
    } catch (auditError) {
      console.error("Error creating audit log (non-fatal):", auditError);
      // Không throw error, chỉ log để không làm fail request
    }

    res.json(sheet);
  } catch (err) {
    console.error("updateAssignments error:", err);
    console.error("Error details:", {
      id: req.params.id,
      assignments: req.body.assignments,
      user: req.user?.username,
      stack: err.stack,
    });
    res.status(500).json({
      message: "Server error",
      error: err.message,
      details: process.env.NODE_ENV === "development" ? err.stack : undefined,
    });
  }
};

/**
 * ✅ MỚI: GET /api/inventory-sheets/:sheetId/missing-assets
 * Trả về danh sách tài sản thuộc phạm vi phiếu nhưng CHƯA được kiểm kê (checked = true)
 * Dùng nội bộ cho UI đối chiếu tài sản thiếu.
 */
exports.getMissingAssets = async (req, res) => {
  try {
    const { sheetId } = req.params;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // Điều kiện lọc tài sản giống các hàm getSheetAssets / getSheetSummary
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        missingAssets: [],
        totalMissing: 0,
      });
    }

    // Optional search theo mã / tên / EPC
    const { search } = req.query;
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      assetQuery.$and = [
        {
          $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
        },
      ];
    }

    const assets = await Asset.find(assetQuery).lean();
    if (assets.length === 0) {
      return res.json({
        missingAssets: [],
        totalMissing: 0,
      });
    }

    const assetIds = assets.map((a) => a._id);

    // Tìm những asset đã được kiểm kê (checked = true) trong phiếu này
    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
      checked: true,
    })
      .select("assetId")
      .lean();

    const checkedSet = new Set(checks.map((c) => c.assetId.toString()));

    const missingAssets = assets.filter(
      (a) => !checkedSet.has(a._id.toString())
    );

    res.json({
      missingAssets: missingAssets.map((a) => ({
        _id: a._id,
        assetCode: a.assetCode,
        assetName: a.assetName,
        area: a.area,
        departmentCode: a.departmentCode,
        departmentName: a.departmentNameZh,
        epc: a.epc,
        factoryShortName: a.factoryShortName,
      })),
      totalMissing: missingAssets.length,
    });
  } catch (err) {
    console.error("getMissingAssets error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ MỚI: GET /api/inventory-sheets/:sheetId/missing-matches
 * Tìm các tài sản thiếu của phiếu này và xem chúng đang xuất hiện như "quét thừa"
 * ở các phiếu khác (từ collection ExtraScanned).
 *
 * - KHÔNG thay đổi dữ liệu, chỉ đọc để hiển thị cho UI.
 */
exports.getMissingMatches = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search, page, limit } = req.query;

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    // 1. Lấy danh sách tài sản thuộc phạm vi phiếu
    const assetQuery = { $or: [] };

    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        matches: [],
        totalMissing: 0,
        pagination: {
          page: 1,
          limit: 0,
          total: 0,
          totalPages: 1,
        },
      });
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      assetQuery.$and = [
        {
          $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
        },
      ];
    }

    const allAssets = await Asset.find(assetQuery).lean();
    if (allAssets.length === 0) {
      return res.json({
        matches: [],
        totalMissing: 0,
        pagination: {
          page: 1,
          limit: 0,
          total: 0,
          totalPages: 1,
        },
      });
    }

    const assetIds = allAssets.map((a) => a._id);

    // 2. Tìm những asset đã được kiểm kê (checked = true) trong phiếu này
    const checks = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
      checked: true,
    })
      .select("assetId")
      .lean();

    const checkedSet = new Set(checks.map((c) => c.assetId.toString()));

    const missingAssets = allAssets.filter(
      (a) => !checkedSet.has(a._id.toString())
    );

    if (missingAssets.length === 0) {
      return res.json({
        matches: [],
        totalMissing: 0,
        pagination: {
          page: 1,
          limit: 0,
          total: 0,
          totalPages: 1,
        },
      });
    }

    // Pagination ở cấp "tài sản thiếu"
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 50;
    const totalMissing = missingAssets.length;
    const totalPages = Math.max(1, Math.ceil(totalMissing / limitNum));
    const safePage = Math.min(Math.max(pageNum, 1), totalPages);
    const start = (safePage - 1) * limitNum;
    const end = start + limitNum;
    const pagedMissingAssets = missingAssets.slice(start, end);

    const pagedMissingIds = pagedMissingAssets.map((a) => a._id);
    const currentSheetId = new mongoose.Types.ObjectId(sheet._id);

    // 3. Tìm các bản ghi quét thừa (ExtraScanned) của các tài sản thiếu này ở CÁC PHIẾU KHÁC
    // QUAN TRỌNG: Chỉ lấy ExtraScanned từ các phiếu KHÁC phiếu hiện tại
    // Sử dụng $ne với ObjectId để đảm bảo chính xác
    const extraRecords = await ExtraScanned.find({
      assetId: { $in: pagedMissingIds },
      sheetId: { $ne: currentSheetId },
    })
      .lean()
      .exec();

    // Debug log để kiểm tra - LOG CHI TIẾT
    const allSheetIdsInExtra = extraRecords.map((e) => e.sheetId.toString());
    const uniqueSheetIds = [...new Set(allSheetIdsInExtra)];
    console.log("=== getMissingMatches DEBUG ===");
    console.log("Current Sheet:", {
      id: currentSheetId.toString(),
      code: sheet.sheetCode,
      name: sheet.name,
    });
    console.log("Total ExtraScanned records found:", extraRecords.length);
    console.log("All sheetIds in ExtraScanned:", allSheetIdsInExtra);
    console.log(
      "Unique sheetIds (should NOT include current):",
      uniqueSheetIds
    );
    console.log(
      "Is current sheetId in results?",
      uniqueSheetIds.includes(currentSheetId.toString())
    );
    console.log("==============================");

    // Nếu không có quét thừa nào, vẫn trả về danh sách tài sản thiếu (foundInSheets = [])
    if (!extraRecords || extraRecords.length === 0) {
      const matches = pagedMissingAssets.map((a) => ({
        missingAsset: {
          _id: a._id,
          assetCode: a.assetCode,
          assetName: a.assetName,
          area: a.area,
          departmentCode: a.departmentCode,
          departmentName: a.departmentNameZh,
          epc: a.epc,
          factoryShortName: a.factoryShortName,
        },
        foundInSheets: [],
      }));

      return res.json({
        matches,
        totalMissing,
        pagination: {
          page: safePage,
          limit: limitNum,
          total: totalMissing,
          totalPages,
        },
      });
    }

    // 4. Lấy thông tin phiếu nguồn B/C/... và thông tin asset để hiển thị khu vực hiện tại
    // Lọc lại để đảm bảo không lấy phiếu hiện tại (double check)
    const currentSheetIdStr = currentSheetId.toString();
    const sourceSheetIds = [
      ...new Set(
        extraRecords
          .map((e) => {
            const sheetIdStr = e.sheetId.toString();
            // Kiểm tra và log nếu có sheetId trùng với phiếu hiện tại
            if (sheetIdStr === currentSheetIdStr) {
              console.warn(
                `⚠️ WARNING: Found ExtraScanned with current sheetId! assetId: ${e.assetId}, sheetId: ${sheetIdStr}`
              );
            }
            return sheetIdStr;
          })
          .filter((id) => id !== currentSheetIdStr) // Loại bỏ phiếu hiện tại
      ),
    ].map((id) => new mongoose.Types.ObjectId(id));

    console.log(
      "Filtered sourceSheetIds (after removing current):",
      sourceSheetIds.map((id) => id.toString())
    );

    // Chỉ lấy thông tin các phiếu còn tồn tại (không bị xóa)
    // Điều này đảm bảo không hiển thị quét thừa của các phiếu đã bị xóa
    const sourceSheets = await InventorySheet.find({
      _id: { $in: sourceSheetIds },
      isDeleted: { $ne: true },
    })
      .select("_id sheetCode name factoryShortName areas departments")
      .lean();

    console.log(
      "Found sourceSheets (existing, not deleted):",
      sourceSheets.map((s) => ({
        id: s._id.toString(),
        code: s.sheetCode,
        name: s.name,
      }))
    );

    // Kiểm tra xem có ExtraScanned nào thuộc phiếu đã bị xóa không
    const foundSheetIds = new Set(sourceSheets.map((s) => s._id.toString()));
    const missingSheetIds = sourceSheetIds
      .map((id) => id.toString())
      .filter((id) => !foundSheetIds.has(id));
    if (missingSheetIds.length > 0) {
      console.warn(
        `⚠️ WARNING: Found ExtraScanned for deleted/non-existent sheets: ${missingSheetIds.join(
          ", "
        )}`
      );
      console.warn(
        "   These ExtraScanned records should have been deleted when their sheets were deleted."
      );
      console.warn("   They will be filtered out from the results.");
    }

    // Kiểm tra xem có phiếu nào trong sourceSheets trùng với phiếu hiện tại không
    const hasCurrentSheet = sourceSheets.some(
      (s) => s._id.toString() === currentSheetIdStr
    );
    if (hasCurrentSheet) {
      console.error(
        "❌ ERROR: Current sheet found in sourceSheets! This should not happen!"
      );
    }

    const sheetMap = {};
    sourceSheets.forEach((s) => {
      sheetMap[s._id.toString()] = s;
    });

    const assetIdSetForExtra = [
      ...new Set(extraRecords.map((e) => e.assetId.toString())),
    ].map((id) => new mongoose.Types.ObjectId(id));

    const assetsForExtra = await Asset.find({
      _id: { $in: assetIdSetForExtra },
    })
      .select(
        "_id assetCode assetName area departmentCode departmentNameZh factoryShortName epc"
      )
      .lean();

    const assetMap = {};
    assetsForExtra.forEach((a) => {
      assetMap[a._id.toString()] = a;
    });

    // 5. Group extraRecords theo assetId
    const extraByAssetId = {};
    extraRecords.forEach((e) => {
      const key = e.assetId.toString();
      if (!extraByAssetId[key]) {
        extraByAssetId[key] = [];
      }
      extraByAssetId[key].push(e);
    });

    const matches = pagedMissingAssets.map((a) => {
      const key = a._id.toString();
      const extras = extraByAssetId[key] || [];

      const foundInSheets = extras
        .filter((ex) => {
          // Double check: Loại bỏ nếu sheetId trùng với phiếu hiện tại
          const exSheetIdStr = ex.sheetId.toString();
          const isCurrentSheet = exSheetIdStr === currentSheetIdStr;
          if (isCurrentSheet) {
            console.warn(
              `⚠️ Filtering out ExtraScanned with current sheetId: ${exSheetIdStr} for asset: ${ex.assetId}`
            );
          }
          return !isCurrentSheet;
        })
        .map((ex) => {
          const exSheetIdStr = ex.sheetId.toString();
          const srcSheet = sheetMap[exSheetIdStr];
          const exAsset = assetMap[ex.assetId.toString()];

          // Nếu không tìm thấy thông tin phiếu, log warning chi tiết
          if (!srcSheet) {
            console.warn(
              `⚠️ getMissingMatches: Không tìm thấy thông tin phiếu cho sheetId: ${exSheetIdStr}`
            );
            console.warn(
              `   Available sheetIds in sheetMap: ${Object.keys(sheetMap).join(
                ", "
              )}`
            );
          }

          return {
            sheetId: ex.sheetId,
            sheetCode: srcSheet ? srcSheet.sheetCode : null,
            sheetName: srcSheet ? srcSheet.name : null,
            factoryShortName: srcSheet ? srcSheet.factoryShortName : null,
            // Thông tin phạm vi kiểm kê của phiếu nguồn (để biết quét thừa ở đâu)
            sourceSheetAreas: srcSheet ? srcSheet.areas || [] : [],
            sourceSheetDepartments: srcSheet ? srcSheet.departments || [] : [],
            extraScannedId: ex._id,
            scannedBy: ex.scannedBy || null,
            scannedAt: ex.scannedAt || null,
            // Thông tin vị trí hiện tại của tài sản (theo master Asset)
            areaCurrent: exAsset ? exAsset.area : null,
            departmentCodeCurrent: exAsset ? exAsset.departmentCode : null,
            departmentNameCurrent: exAsset ? exAsset.departmentNameZh : null,
            assetCode: exAsset ? exAsset.assetCode : null,
            assetName: exAsset ? exAsset.assetName : null,
            epc: exAsset ? exAsset.epc : ex.epc,
          };
        });

      return {
        missingAsset: {
          _id: a._id,
          assetCode: a.assetCode,
          assetName: a.assetName,
          area: a.area,
          departmentCode: a.departmentCode,
          departmentName: a.departmentNameZh,
          epc: a.epc,
          factoryShortName: a.factoryShortName,
        },
        foundInSheets,
      };
    });

    res.json({
      matches,
      totalMissing,
      pagination: {
        page: safePage,
        limit: limitNum,
        total: totalMissing,
        totalPages,
      },
    });
  } catch (err) {
    console.error("getMissingMatches error:", err);
    res.status(500).json({ message: "Server error" });
  }
};

/**
 * ✅ MỚI: POST /api/inventory-sheets/:sheetId/confirm-match
 * Xác nhận rằng 1 tài sản thiếu của phiếu này đã được kiểm kê,
 * dựa trên việc nó xuất hiện trong danh sách quét thừa của các phiếu khác.
 *
 * QUAN TRỌNG:
 * - Chỉ tạo/cập nhật InventoryCheck cho sheet hiện tại (checked = true).
 * - KHÔNG thay đổi khu vực/bộ phận của tài sản trong master Asset.
 * - KHÔNG xóa ExtraScanned của tài sản đó ở các phiếu khác (để các phiếu khác cùng khu vực cũng có thể xác nhận).
 * - ExtraScanned chỉ bị xóa khi xóa phiếu (trong deleteSheet).
 */
// ✅ MỚI: Xác nhận tất cả tài sản thiếu có đối chiếu (found trong ExtraScanned của các phiếu khác)
// POST /api/inventory-sheets/:sheetId/confirm-match-all
// Body (optional): { search?: string }
exports.confirmMatchAll = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { search } = req.body || {};

    if (!mongoose.isValidObjectId(sheetId)) {
      return res.status(400).json({ message: "sheetId không hợp lệ" });
    }

    const sheet = await InventorySheet.findById(sheetId);
    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    if (sheet.status === "locked") {
      return res
        .status(400)
        .json({ message: "Phiếu đã bị khóa, không thể xác nhận kiểm kê" });
    }

    // ✅ Kiểm tra quyền giống confirmMatch/updateCheck
    if (sheet.assignments && sheet.assignments.length > 0) {
      const currentUserId = req.user?._id?.toString();
      const currentUsername = req.user?.username;

      if (req.user?.role !== "admin") {
        const isAssigned = sheet.assignments.some(
          (assignment) =>
            assignment.userId?.toString() === currentUserId ||
            assignment.username === currentUsername
        );

        if (!isAssigned) {
          return res.status(403).json({
            message:
              "Bạn không có trong danh sách phân công, không thể xác nhận kiểm kê cho phiếu này",
          });
        }
      }
    }

    // 1) Lấy danh sách tài sản thuộc phạm vi phiếu
    const assetQuery = { $or: [] };
    if (sheet.areas && sheet.areas.length > 0) {
      assetQuery.$or.push({ area: { $in: sheet.areas } });
    }
    if (sheet.departments && sheet.departments.length > 0) {
      assetQuery.$or.push({ departmentCode: { $in: sheet.departments } });
    }

    if (assetQuery.$or.length === 0) {
      return res.json({
        totalMissing: 0,
        matchedMissing: 0,
        confirmed: 0,
        skipped: 0,
        results: [],
      });
    }

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), "i");
      assetQuery.$and = [
        {
          $or: [{ assetCode: regex }, { assetName: regex }, { epc: regex }],
        },
      ];
    }

    const allAssets = await Asset.find(assetQuery)
      .select("_id assetCode assetName area departmentCode epc")
      .lean();

    if (!allAssets.length) {
      return res.json({
        totalMissing: 0,
        matchedMissing: 0,
        confirmed: 0,
        skipped: 0,
        results: [],
      });
    }

    const assetIds = allAssets.map((a) => a._id);

    // 2) Lấy những asset đã checked=true trong phiếu => loại ra để còn missing
    const checkedDocs = await InventoryCheck.find({
      sheetId: sheet._id,
      assetId: { $in: assetIds },
      checked: true,
    })
      .select("assetId")
      .lean();

    const checkedSet = new Set(checkedDocs.map((c) => c.assetId.toString()));
    const missingAssets = allAssets.filter(
      (a) => !checkedSet.has(a._id.toString())
    );

    if (!missingAssets.length) {
      return res.json({
        totalMissing: 0,
        matchedMissing: 0,
        confirmed: 0,
        skipped: 0,
        results: [],
      });
    }

    // 3) Chỉ lấy missing có match: tồn tại ExtraScanned ở các phiếu khác
    const currentSheetObjectId = new mongoose.Types.ObjectId(sheet._id);

    const extraRecords = await ExtraScanned.find({
      assetId: { $in: missingAssets.map((a) => a._id) },
      sheetId: { $ne: currentSheetObjectId },
    })
      .select("assetId sheetId")
      .lean();

    if (!extraRecords.length) {
      return res.json({
        totalMissing: missingAssets.length,
        matchedMissing: 0,
        confirmed: 0,
        skipped: missingAssets.length,
        results: [],
        message: "Không có tài sản thiếu nào có đối chiếu từ phiếu khác",
      });
    }

    // Group sheetIds theo assetId
    const sourceSheetIdsByAsset = new Map(); // assetIdStr -> Set(sheetIdStr)
    for (const ex of extraRecords) {
      const aid = ex.assetId.toString();
      const sid = ex.sheetId.toString();
      if (!sourceSheetIdsByAsset.has(aid))
        sourceSheetIdsByAsset.set(aid, new Set());
      sourceSheetIdsByAsset.get(aid).add(sid);
    }

    const matchedMissingAssets = missingAssets.filter((a) =>
      sourceSheetIdsByAsset.has(a._id.toString())
    );

    // Load info phiếu nguồn (sheetCode/name) 1 lần
    const allSourceSheetIds = [
      ...new Set(extraRecords.map((e) => e.sheetId.toString())),
    ].map((id) => new mongoose.Types.ObjectId(id));

    const sourceSheets = await InventorySheet.find({
      _id: { $in: allSourceSheetIds },
    })
      .select("_id sheetCode name")
      .lean();

    const sourceSheetMap = new Map(
      sourceSheets.map((s) => [s._id.toString(), s])
    );

    const now = new Date();

    const results = [];
    let confirmed = 0;
    let skipped = 0;

    for (const a of matchedMissingAssets) {
      const aidStr = a._id.toString();
      const sourceSet = sourceSheetIdsByAsset.get(aidStr) || new Set();
      const sourceLabels = [...sourceSet]
        .map((sid) => {
          const s = sourceSheetMap.get(sid);
          return s ? `${s.sheetCode}${s.name ? ` (${s.name})` : ""}` : sid;
        })
        .join(", ");

      const matchNote = `Đối chiếu từ phiếu: ${
        sourceLabels || "(không xác định)"
      }`;

      try {
        const oldCheck = await InventoryCheck.findOne({
          sheetId: sheet._id,
          assetId: a._id,
        });

        const checkDoc = await InventoryCheck.findOneAndUpdate(
          { sheetId: sheet._id, assetId: a._id },
          {
            sheetId: sheet._id,
            assetId: a._id,
            checked: true,
            checkedBy: req.user?.username || "system",
            checkedAt: now,
            sourceType: "reconcile",
            sourceSheetCodes: [...sourceSet]
              .map((sid) => sourceSheetMap.get(sid)?.sheetCode || sid)
              .filter(Boolean),
            note: matchNote,
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // audit log (non-fatal)
        try {
          await AuditLog.create({
            entityType: "inventoryMatch",
            entityId: checkDoc._id,
            action: "confirm_match_all",
            performedBy: req.user?.username || "system",
            performedByName: req.user?.fullName,
            changes: {
              old: oldCheck ? oldCheck.toObject() : null,
              new: checkDoc.toObject(),
              sourceSheets: [...sourceSet],
            },
            metadata: {
              source: "web",
              sheetId: sheet._id.toString(),
              sheetCode: sheet.sheetCode,
              sheetName: sheet.name,
              assetId: a._id.toString(),
              assetCode: a.assetCode,
              assetName: a.assetName,
              note: "Xác nhận hàng loạt từ đối chiếu thiếu",
              ipAddress: req.ip,
              userAgent: req.get("user-agent"),
            },
          });
        } catch (auditErr) {
          console.error(
            "AuditLog error in confirmMatchAll (non-fatal):",
            auditErr
          );
        }

        results.push({
          assetId: a._id.toString(),
          assetCode: a.assetCode,
          success: true,
          note: matchNote,
        });
        confirmed++;
      } catch (err) {
        results.push({
          assetId: a._id.toString(),
          assetCode: a.assetCode,
          success: false,
          message: err.message || "Lỗi khi xác nhận",
        });
      }
    }

    // missingAssets nhưng không có match
    skipped = missingAssets.length - matchedMissingAssets.length;

    return res.json({
      totalMissing: missingAssets.length,
      matchedMissing: matchedMissingAssets.length,
      confirmed,
      skipped,
      results,
    });
  } catch (err) {
    console.error("confirmMatchAll error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.confirmMatch = async (req, res) => {
  try {
    const { sheetId } = req.params;
    const { missingAssetId, note } = req.body;

    if (
      !mongoose.isValidObjectId(sheetId) ||
      !mongoose.isValidObjectId(missingAssetId)
    ) {
      return res
        .status(400)
        .json({ message: "sheetId hoặc missingAssetId không hợp lệ" });
    }

    const [sheet, asset] = await Promise.all([
      InventorySheet.findById(sheetId),
      Asset.findById(missingAssetId),
    ]);

    if (!sheet || sheet.isDeleted) {
      return res.status(404).json({ message: "Không tìm thấy phiếu kiểm kê" });
    }

    if (!asset) {
      return res.status(404).json({ message: "Không tìm thấy tài sản" });
    }

    if (sheet.status === "locked") {
      return res.status(400).json({
        message: "Phiếu đã bị khóa, không thể xác nhận kiểm kê",
      });
    }

    // Đảm bảo tài sản này thuộc phạm vi phiếu (areas/departments)
    const inAreas =
      sheet.areas && sheet.areas.length > 0
        ? sheet.areas.includes(asset.area)
        : false;
    const inDepartments =
      sheet.departments && sheet.departments.length > 0
        ? sheet.departments.includes(asset.departmentCode)
        : false;

    if (!inAreas && !inDepartments) {
      return res.status(400).json({
        message:
          "Tài sản không thuộc phạm vi khu vực/bộ phận của phiếu, không thể xác nhận",
      });
    }

    // Kiểm tra quyền giống updateCheck / batchCheckByEpc:
    if (sheet.assignments && sheet.assignments.length > 0) {
      const currentUserId = req.user?._id?.toString();
      const currentUsername = req.user?.username;

      if (req.user?.role !== "admin") {
        const isAssigned = sheet.assignments.some(
          (assignment) =>
            assignment.userId?.toString() === currentUserId ||
            assignment.username === currentUsername
        );

        if (!isAssigned) {
          return res.status(403).json({
            message:
              "Bạn không có trong danh sách phân công, không thể xác nhận kiểm kê cho phiếu này",
          });
        }
      }
    }

    const now = new Date();

    // Lấy giá trị cũ (nếu có) cho audit log
    const oldCheck = await InventoryCheck.findOne({
      sheetId,
      assetId: asset._id,
    });

    // Tạo/cập nhật InventoryCheck cho phiếu hiện tại
    // ✅ Ghi chú nguồn gốc: nếu client không truyền note thì tự động lấy danh sách phiếu nguồn (kiểu 1)
    // NOTE: Phiếu nguồn là các phiếu có ExtraScanned của tài sản này (sheetId != phiếu hiện tại)
    const extraForNote = await ExtraScanned.find({
      assetId: asset._id,
      sheetId: { $ne: sheet._id },
    })
      .select("sheetId")
      .lean();

    const sourceSheetIds = [
      ...new Set(extraForNote.map((e) => e.sheetId.toString())),
    ].map((id) => new mongoose.Types.ObjectId(id));

    const sourceSheetsForNote = sourceSheetIds.length
      ? await InventorySheet.find({ _id: { $in: sourceSheetIds } })
          .select("sheetCode name")
          .lean()
      : [];

    const sourceLabel = sourceSheetsForNote.length
      ? sourceSheetsForNote
          .map((s) => `${s.sheetCode}${s.name ? ` (${s.name})` : ""}`)
          .join(", ")
      : "(không xác định)";

    const matchNote =
      (typeof note === "string" && note.trim()) ||
      `Đối chiếu từ phiếu: ${sourceLabel}`;

    const checkDoc = await InventoryCheck.findOneAndUpdate(
      { sheetId, assetId: asset._id },
      {
        sheetId,
        assetId: asset._id,
        checked: true,
        checkedBy: req.user?.username || "system",
        checkedAt: now,
        sourceType: "reconcile",
        sourceSheetCodes: sourceSheetsForNote
          .map((s) => s.sheetCode)
          .filter(Boolean),
        note: matchNote,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Lấy thông tin ExtraScanned của tài sản này ở các phiếu KHÁC để ghi log (KHÔNG xóa)
    // Giữ lại để các phiếu khác cùng khu vực cũng có thể xác nhận
    const extraRecords = await ExtraScanned.find({
      assetId: asset._id,
      sheetId: { $ne: sheet._id },
    })
      .select("sheetId scannedBy scannedAt")
      .lean();

    // Ghi audit log cho hành động xác nhận kiểm kê
    try {
      await AuditLog.create({
        entityType: "inventoryMatch",
        entityId: checkDoc._id,
        action: "confirm_match",
        performedBy: req.user?.username || "system",
        performedByName: req.user?.fullName,
        changes: {
          old: oldCheck ? oldCheck.toObject() : null,
          new: checkDoc.toObject(),
          extraScannedFound: extraRecords, // Ghi lại thông tin ExtraScanned (không xóa)
        },
        metadata: {
          source: "web",
          sheetId: sheet._id.toString(),
          sheetCode: sheet.sheetCode,
          sheetName: sheet.name,
          assetId: asset._id.toString(),
          assetCode: asset.assetCode,
          assetName: asset.assetName,
          note: "ExtraScanned được giữ lại để các phiếu khác cùng khu vực cũng có thể xác nhận",
          ipAddress: req.ip,
          userAgent: req.get("user-agent"),
        },
      });
    } catch (auditErr) {
      console.error("AuditLog error in confirmMatch (non-fatal):", auditErr);
    }

    res.json({
      success: true,
      message:
        "Đã xác nhận kiểm kê cho phiếu, không thay đổi khu vực/bộ phận của tài sản. Bản ghi quét thừa ở các phiếu khác được giữ lại để các phiếu cùng khu vực cũng có thể xác nhận.",
      check: checkDoc,
      extraScannedFoundCount: extraRecords.length,
    });
  } catch (err) {
    console.error("confirmMatch error:", err);
    res.status(500).json({ message: "Server error" });
  }
};
