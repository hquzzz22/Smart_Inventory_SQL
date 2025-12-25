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
            { $project: { checked: 1, checkedBy: 1, checkedAt: 1 } },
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
    }).lean();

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

    await InventoryCheck.deleteMany({ sheetId: sheet._id });

    // Ghi audit log
    await AuditLog.create({
      entityType: "inventorySheet",
      entityId: sheet._id,
      action: "delete",
      performedBy: req.user?.username || "system",
      performedByName: req.user?.fullName,
      changes: {
        old: oldSheet,
      },
      metadata: {
        source: "web",
        sheetCode: sheet.sheetCode,
        sheetName: sheet.name,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    });

    res.json({ message: "Đã xóa phiếu khỏi database" });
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
