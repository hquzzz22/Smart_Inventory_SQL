import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { inventoryService } from "../services/inventoryService";
import { userService } from "../services/userService";
import { useAuth } from "../contexts/AuthContext";

function SheetDetail() {
  const { id } = useParams();
  const [sheet, setSheet] = useState(null);
  const [assets, setAssets] = useState([]);
  const [summary, setSummary] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAssets, setTotalAssets] = useState(0);
  const [viewMode, setViewMode] = useState("assets"); // assets | extra
  const pageSize = 50; // Số items mỗi trang
  const navigate = useNavigate();
  const { user } = useAuth();

  // Quét thừa
  const [extraScanned, setExtraScanned] = useState([]);
  const [extraSearch, setExtraSearch] = useState("");
  const [extraPage, setExtraPage] = useState(1);
  const [extraPagination, setExtraPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [extraTotal, setExtraTotal] = useState(0);
  const [extraLoading, setExtraLoading] = useState(false);
  const [extraExporting, setExtraExporting] = useState(false);

  // Đối chiếu tài sản thiếu
  const [missingMatches, setMissingMatches] = useState([]);
  const [missingSearch, setMissingSearch] = useState("");
  const [missingPage, setMissingPage] = useState(1);
  const [missingPagination, setMissingPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [missingLoading, setMissingLoading] = useState(false);
  const [missingError, setMissingError] = useState("");
  const [confirmAllLoading, setConfirmAllLoading] = useState(false);

  // ✅ Phân công user
  const [users, setUsers] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [isEditingAssignments, setIsEditingAssignments] = useState(false);
  const [savingAssignments, setSavingAssignments] = useState(false);

  useEffect(() => {
    loadSheet();
    loadSummary();
    setCurrentPage(1);
    loadAssets(1);
    loadExtraScanned(1);
    setMissingPage(1);
    loadMissingMatches(1);
    loadUsers();
  }, [id]);

  // Khi sheet được load, cập nhật selectedUserIds từ assignments
  useEffect(() => {
    if (sheet?.assignments && sheet.assignments.length > 0) {
      const assignedUserIds = sheet.assignments
        .map((a) => a.userId)
        .filter((id) => id);
      setSelectedUserIds(assignedUserIds);
    } else {
      setSelectedUserIds([]);
    }
  }, [sheet]);

  useEffect(() => {
    setCurrentPage(1); // Reset về trang 1 khi filter hoặc search thay đổi
    loadAssets(1);
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    loadAssets(currentPage);
  }, [currentPage]);

  useEffect(() => {
    setExtraPage(1);
    loadExtraScanned(1);
  }, [extraSearch]);

  useEffect(() => {
    loadExtraScanned(extraPage);
  }, [extraPage]);

  useEffect(() => {
    if (viewMode === "reconcile") {
      setMissingPage(1);
      loadMissingMatches(1);
    }
  }, [viewMode, missingSearch]);

  useEffect(() => {
    if (viewMode === "reconcile") {
      loadMissingMatches(missingPage);
    }
  }, [missingPage]);

  const loadSheet = async () => {
    try {
      const data = await inventoryService.getSheetById(id);
      setSheet(data);
    } catch (err) {
      setError("Không thể tải thông tin phiếu");
      console.error(err);
    }
  };

  const loadSummary = async () => {
    try {
      const data = await inventoryService.getSheetSummary(id);
      setSummary(data);
    } catch (err) {
      console.error("Error loading summary:", err);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      // Chỉ lấy user có role checker hoặc admin, và đang active
      const activeUsers = data.filter(
        (u) => (u.role === "checker" || u.role === "admin") && u.isActive
      );
      setUsers(activeUsers);
    } catch (err) {
      console.error("Error loading users:", err);
    }
  };

  // Filter users by search term (tìm theo username hoặc tên)
  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return users;
    const searchLower = userSearch.toLowerCase().trim();
    const searchTerms = searchLower.split(/\s+/).filter((t) => t.length > 0);

    return users.filter((u) => {
      const username = (u.username || "").toLowerCase();
      const fullName = (u.fullName || "").toLowerCase();

      // Tìm theo username
      if (username.includes(searchLower)) return true;

      // Tìm theo fullName (nếu có)
      if (fullName && fullName.includes(searchLower)) return true;

      // Tìm theo từng từ trong fullName (nếu có nhiều từ)
      if (fullName && searchTerms.length > 0) {
        const nameWords = fullName.split(/\s+/);
        const allTermsMatch = searchTerms.every((term) =>
          nameWords.some((word) => word.includes(term))
        );
        if (allTermsMatch) return true;
      }

      return false;
    });
  }, [users, userSearch]);

  const handleUserToggle = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSaveAssignments = async () => {
    try {
      setSavingAssignments(true);

      // Tạo danh sách assignments từ selectedUserIds
      const assignments = selectedUserIds
        .map((userId) => {
          const user = users.find((u) => u._id === userId);
          if (!user) return null;

          return {
            userId: user._id, // Mongoose sẽ tự convert string sang ObjectId
            username: user.username,
            fullName: user.fullName || user.username,
            areas: sheet?.areas || [],
            departments: sheet?.departments || [],
          };
        })
        .filter((a) => a !== null);

      console.log("Sending assignments:", {
        sheetId: id,
        assignmentsCount: assignments.length,
        assignments: assignments.map((a) => ({
          userId: a.userId,
          username: a.username,
        })),
      });

      await inventoryService.updateAssignments(id, assignments);

      // Reload sheet để cập nhật assignments
      await loadSheet();

      setIsEditingAssignments(false);
      alert("Cập nhật phân công thành công!");
    } catch (err) {
      alert(
        "Không thể cập nhật phân công: " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setSavingAssignments(false);
    }
  };

  const loadAssets = async (page = currentPage) => {
    try {
      setLoading(true);
      const params = {
        page: page,
        limit: pageSize,
      };
      if (searchTerm) params.search = searchTerm;
      if (statusFilter === "checked") params.status = "checked";
      if (statusFilter === "unchecked") params.status = "unchecked";

      const result = await inventoryService.getSheetAssets(id, params);
      setAssets(result.data || []);
      if (result.pagination) {
        setTotalPages(result.pagination.totalPages || 1);
        setTotalAssets(result.pagination.total || 0);
      }
    } catch (err) {
      setError("Không thể tải danh sách tài sản");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCheck = async (assetId, currentChecked) => {
    try {
      await inventoryService.updateCheck({
        sheetId: id,
        assetId,
        checked: !currentChecked,
        checkedBy: user?.username || user?.fullName,
      });

      setAssets(
        assets.map((asset) =>
          asset._id === assetId
            ? {
                ...asset,
                checked: !currentChecked,
                checkedBy: !currentChecked
                  ? user?.username || user?.fullName
                  : null,
                checkedAt: !currentChecked ? new Date().toISOString() : null,
              }
            : asset
        )
      );
      setSearchTerm("");

      loadSummary();
    } catch (err) {
      alert(
        "Không thể cập nhật trạng thái: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleExport = async (status) => {
    try {
      const blob = await inventoryService.exportSheetAssets(id, status);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sheet?.sheetCode || "export"}_${status || "all"}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert(
        "Không thể xuất file: " + (err.response?.data?.message || err.message)
      );
    }
  };

  // ===== Quét thừa =====
  const loadExtraScanned = async (page = extraPage) => {
    try {
      setExtraLoading(true);
      const params = {
        page,
        limit: 50,
      };
      if (extraSearch) params.search = extraSearch;
      const result = await inventoryService.getExtraScanned(id, params);
      setExtraScanned(result.data || []);
      if (result.pagination) {
        setExtraPagination({
          page: result.pagination.page || 1,
          totalPages: result.pagination.totalPages || 1,
          total: result.pagination.total || 0,
        });
        setExtraTotal(result.pagination.total || 0);
      }
    } catch (err) {
      console.error("Không thể tải danh sách quét thừa", err);
    } finally {
      setExtraLoading(false);
    }
  };

  // Đối chiếu tài sản thiếu
  const loadMissingMatches = async (page = missingPage) => {
    try {
      setMissingLoading(true);
      setMissingError("");
      const params = {
        page,
        limit: 50,
      };
      if (missingSearch) params.search = missingSearch;
      const result = await inventoryService.getMissingMatches(id, params);
      setMissingMatches(result.matches || []);
      if (result.pagination) {
        setMissingPagination({
          page: result.pagination.page || 1,
          totalPages: result.pagination.totalPages || 1,
          total: result.totalMissing ?? result.pagination.total ?? 0,
        });
      } else {
        setMissingPagination({
          page: 1,
          totalPages: 1,
          total: result.totalMissing ?? (result.matches || []).length,
        });
      }
    } catch (err) {
      console.error("Không thể tải danh sách tài sản thiếu & quét thừa", err);
      setMissingError(
        err.response?.data?.message ||
          "Không thể tải dữ liệu đối chiếu tài sản thiếu"
      );
    } finally {
      setMissingLoading(false);
    }
  };

  const handleDeleteExtra = async (assetId) => {
    if (!window.confirm("Bạn chắc chắn xóa bản ghi quét thừa này?")) return;
    try {
      await inventoryService.deleteExtraScanned(id, assetId);
      loadExtraScanned(extraPage);
    } catch (err) {
      alert("Không thể xóa: " + (err.response?.data?.message || err.message));
    }
  };

  // const handleDeleteAllExtra = async () => {
  //   if (
  //     !window.confirm(
  //       "Bạn chắc chắn xóa TẤT CẢ bản ghi quét thừa của phiếu này?"
  //     )
  //   )
  //     return;
  //   try {
  //     await inventoryService.deleteAllExtraScanned(id);
  //     loadExtraScanned(1);
  //   } catch (err) {
  //     alert(
  //       "Không thể xóa tất cả: " + (err.response?.data?.message || err.message)
  //     );
  //   }
  // };

  const handleExportExtra = async () => {
    try {
      setExtraExporting(true);
      // Lấy tất cả quét thừa (set limit lớn)
      const result = await inventoryService.getExtraScanned(id, {
        page: 1,
        limit: 5000,
        search: extraSearch || undefined,
      });
      const rows = (result.data || []).map((item, idx) => ({
        STT: idx + 1,
        EPC: item.epc || "",
        MaTaiSan: item.assetCode || "",
        TenTaiSan: item.assetName || "",
        NhaMay: item.factoryShortName || "",
        KhuVuc: item.area || "",
        BoPhan: item.departmentCode || "",
        BoPhanTen: item.departmentName || "",
        QuetBoi: item.scannedBy || "",
        ThoiGianQuet: item.scannedAt
          ? new Date(item.scannedAt).toLocaleString()
          : "",
        GhiChu: item.note || "",
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "QuetThua");
      const fileName = `${sheet?.sheetCode || "sheet"}_quet-thua.xlsx`;
      XLSX.writeFile(wb, fileName);
    } catch (err) {
      alert(
        "Không thể xuất quét thừa: " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setExtraExporting(false);
    }
  };

  const handleLockToggle = async () => {
    try {
      if (sheet.status === "locked") {
        await inventoryService.unlockSheet(id);
        setSheet({ ...sheet, status: "in_progress" });
      } else {
        if (
          !window.confirm(
            "Bạn có chắc muốn khóa phiếu này? Sau khi khóa sẽ không thể kiểm kê thêm."
          )
        ) {
          return;
        }
        await inventoryService.lockSheet(id);
        setSheet({ ...sheet, status: "locked" });
      }
    } catch (err) {
      alert(
        "Không thể thay đổi trạng thái phiếu: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const handleConfirmMatchAll = async () => {
    if (
      !window.confirm(
        "Xác nhận TẤT CẢ tài sản thiếu có đối chiếu (tìm thấy trong quét thừa của phiếu khác) là đã kiểm kê cho phiếu hiện tại?"
      )
    ) {
      return;
    }

    try {
      setConfirmAllLoading(true);
      const result = await inventoryService.confirmMatchAll(id, missingSearch);

      alert(
        `Hoàn tất xác nhận hàng loạt.\n` +
          `Tổng thiếu: ${result.totalMissing}\n` +
          `Có đối chiếu: ${result.matchedMissing}\n` +
          `Đã xác nhận: ${result.confirmed}\n` +
          `Bỏ qua (không có đối chiếu): ${result.skipped}`
      );

      // Reload dữ liệu: summary, quét thừa, đối chiếu
      await loadSummary();
      await loadExtraScanned(extraPage);
      await loadMissingMatches(missingPage);
    } catch (err) {
      alert(
        "Không thể xác nhận hàng loạt: " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setConfirmAllLoading(false);
    }
  };

  const handleConfirmMatch = async (missingAssetId) => {
    if (
      !window.confirm(
        "Xác nhận tài sản này đã được kiểm kê cho phiếu hiện tại? Bản ghi quét thừa ở các phiếu khác sẽ được giữ lại để các phiếu cùng khu vực cũng có thể xác nhận."
      )
    ) {
      return;
    }

    try {
      await inventoryService.confirmMatch(id, { missingAssetId });
      // Reload dữ liệu: summary, quét thừa, đối chiếu
      await loadSummary();
      await loadExtraScanned(extraPage);
      await loadMissingMatches(missingPage);
    } catch (err) {
      alert(
        "Không thể xác nhận kiểm kê: " +
          (err.response?.data?.message || err.message)
      );
    }
  };

  const getProgress = () => {
    if (!summary || summary.totalAssets === 0) return 0;
    return Math.round((summary.totalChecked / summary.totalAssets) * 100);
  };

  if (!sheet) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-600">Đang tải...</div>
      </div>
    );
  }

  const isLocked = sheet.status === "locked";
  const canCheck =
    !isLocked && (user?.role === "checker" || user?.role === "admin");

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <button
            onClick={() => navigate("/")}
            className="self-start px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            ← Quay lại danh sách
          </button>
          {user?.role === "admin" && (
            <button
              onClick={handleLockToggle}
              className="self-start sm:self-auto px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              {isLocked ? "Mở khóa phiếu" : "Khóa phiếu"}
            </button>
          )}
        </div>

        {/* Sheet Info */}
        <div className="bg-white rounded-xl shadow-sm p-6 sm:p-8 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6 pb-6 border-b border-gray-200">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                {sheet.name}
              </h1>
              <p className="text-gray-600">Mã phiếu: {sheet.sheetCode}</p>
            </div>
            <span
              className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
                isLocked
                  ? "bg-red-100 text-red-800"
                  : "bg-blue-100 text-blue-800"
              }`}
            >
              {isLocked ? "Đã khóa" : "Đang kiểm kê"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Nhà máy
              </p>
              <p className="text-sm text-gray-900">
                {sheet.factoryShortName || "N/A"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Khu vực
              </p>
              <p className="text-sm text-gray-900">
                {sheet.areas?.join(", ") || "Không có"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Bộ phận
              </p>
              <p className="text-sm text-gray-900">
                {sheet.departments?.join(", ") || "Không có"}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Người tạo
              </p>
              <p className="text-sm text-gray-900">
                {sheet.createdBy || "N/A"}
              </p>
            </div>
          </div>

          {sheet.note && (
            <div className="p-4 bg-indigo-50 border-l-4 border-indigo-500 rounded">
              <p className="text-sm text-gray-700">
                <strong>Ghi chú:</strong> {sheet.note}
              </p>
            </div>
          )}

          {/* ✅ Phân công người kiểm kê */}
          <div className="mt-6 pt-6 border-t border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Phân công người kiểm kê
            </h3>

            {user?.role === "admin" && !isEditingAssignments && (
              <button
                onClick={() => setIsEditingAssignments(true)}
                className="mb-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
              >
                Cập nhật phân công
              </button>
            )}

            {isEditingAssignments && user?.role === "admin" ? (
              <div className="space-y-4">
                {/* Hướng dẫn và tìm kiếm */}
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm text-gray-700 flex-1">
                    Chọn user có vai trò{" "}
                    <span className="font-semibold">checker</span> hoặc{" "}
                    <span className="font-semibold">admin</span> được phép kiểm
                    kê phiếu này.
                  </p>
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Tìm theo username hoặc họ"
                    className="w-64 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* Danh sách checkbox chọn user */}
                <div className="border border-gray-200 rounded-lg bg-white overflow-hidden">
                  <div className="max-h-64 overflow-y-auto">
                    {filteredUsers.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-8">
                        {userSearch
                          ? `Không tìm thấy user nào với "${userSearch}"`
                          : "Không có user nào"}
                      </p>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {filteredUsers.map((u) => (
                          <label
                            key={u._id}
                            className="flex items-start gap-3 p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={selectedUserIds.includes(u._id)}
                              onChange={() => handleUserToggle(u._id)}
                              disabled={savingAssignments}
                              className="mt-1 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                            />
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-gray-900">
                                {u.username}
                              </p>
                              <p className="text-xs text-gray-600 mt-0.5">
                                {u.fullName || u.username} •{" "}
                                {u.role.charAt(0).toUpperCase() +
                                  u.role.slice(1)}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Nút lưu và hủy */}
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => {
                      setIsEditingAssignments(false);
                      // Reset về assignments hiện tại
                      if (sheet?.assignments && sheet.assignments.length > 0) {
                        const assignedUserIds = sheet.assignments
                          .map((a) => a.userId)
                          .filter((id) => id);
                        setSelectedUserIds(assignedUserIds);
                      } else {
                        setSelectedUserIds([]);
                      }
                    }}
                    disabled={savingAssignments}
                    className="px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleSaveAssignments}
                    disabled={savingAssignments}
                    className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {savingAssignments ? "Đang lưu..." : "Lưu phân công"}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Hiển thị danh sách user được phân công */}
                {sheet.assignments && sheet.assignments.length > 0 ? (
                  <div className="border border-gray-200 rounded-lg bg-white overflow-hidden">
                    <div className="max-h-64 overflow-y-auto">
                      <div className="divide-y divide-gray-100">
                        {sheet.assignments.map((assignment, index) => (
                          <div
                            key={index}
                            className="flex items-start gap-3 p-4 hover:bg-gray-50"
                          >
                            <div className="w-4 h-4 mt-1 flex items-center justify-center">
                              <div className="w-4 h-4 border-2 border-indigo-600 rounded bg-indigo-600"></div>
                            </div>
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-gray-900">
                                {assignment.username}
                              </p>
                              <p className="text-xs text-gray-600 mt-0.5">
                                {assignment.fullName || assignment.username} •{" "}
                                {assignment.areas?.length > 0 ||
                                assignment.departments?.length > 0
                                  ? "Checker"
                                  : "Checker"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-sm text-gray-500 text-center">
                      Chưa có user nào được phân công. Tất cả user có quyền đều
                      có thể kiểm kê phiếu này.
                    </p>
                  </div>
                )}

                {/* Footer text */}
                <p className="text-xs text-gray-500 mt-4">
                  Với user checker, nếu không có trong danh sách này thì sẽ
                  không thể cập nhật trạng thái kiểm kê trong phiếu.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="mb-6">
            <div className="grid grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
              <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-6 text-white">
                <div className="text-3xl sm:text-4xl font-bold mb-2">
                  {summary.totalAssets}
                </div>
                <div className="text-sm opacity-90">Tổng tài sản</div>
              </div>
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
                <div className="text-3xl sm:text-4xl font-bold mb-2">
                  {summary.totalChecked}
                </div>
                <div className="text-sm opacity-90">Đã kiểm kê</div>
              </div>
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
                <div className="text-3xl sm:text-4xl font-bold mb-2">
                  {summary.totalUnchecked}
                </div>
                <div className="text-sm opacity-90">Chưa kiểm kê</div>
              </div>
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                <div className="text-3xl sm:text-4xl font-bold mb-2">
                  {getProgress()}%
                </div>
                <div className="text-sm opacity-90">Tiến độ</div>
              </div>

              <div className="bg-gradient-to-r from-slate-500 to-slate-600 rounded-xl p-4 text-white">
                <div className="text-3xl sm:text-4xl font-bold mb-2">
                  {extraTotal}
                </div>
                <div className="text-sm opacity-90">
                  Quét thừa (EPC không thuộc phiếu)
                </div>
              </div>

              {/* ✅ NÚT MỚI: Xác nhận tất cả */}
              {/* {canCheck && (
                <button
                  onClick={handleConfirmMatchAll}
                  disabled={
                    confirmAllLoading ||
                    missingLoading ||
                    missingMatches.length === 0
                  }
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {confirmAllLoading ? (
                    <>
                      <svg
                        className="animate-spin h-4 w-4"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8v8z"
                        ></path>
                      </svg>
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    "Xác nhận tất cả (có đối chiếu)"
                  )}
                </button>
              )} */}
            </div>
            {/* <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
              <div className="bg-gradient-to-r from-slate-500 to-slate-600 rounded-xl p-4 text-white">
                <div className="text-2xl font-bold">{extraTotal}</div>
                <div className="text-sm opacity-90">
                  Quét thừa (EPC không thuộc phiếu)
                </div>
              </div>
            </div> */}
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-300"
                style={{ width: `${getProgress()}%` }}
              />
            </div>
          </div>
        )}

        {/* Toggle Assets / Extra */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode("assets")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                viewMode === "assets"
                  ? "bg-white text-indigo-600 shadow"
                  : "text-gray-700 hover:bg-white"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 3.75H6.912a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H15M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859M12 3v8.25m0 0-3-3m3 3 3-3"
                />
              </svg>
              Tài sản trong phiếu
            </button>
            <button
              onClick={() => setViewMode("extra")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                viewMode === "extra"
                  ? "bg-white text-indigo-600 shadow"
                  : "text-gray-700 hover:bg-white"
              }`}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="size-6"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5m6 4.125 2.25 2.25m0 0 2.25 2.25M12 13.875l2.25-2.25M12 13.875l-2.25 2.25M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"
                />
              </svg>
              Tài sản ngoài phiếu
            </button>
            <button
              onClick={() => setViewMode("reconcile")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                viewMode === "reconcile"
                  ? "bg-white text-indigo-600 shadow"
                  : "text-gray-700 hover:bg-white"
              }`}
            >
              Đối chiếu thiếu
            </button>
          </div>
        </div>

        {/* Assets Section */}
        {viewMode === "assets" && (
          <div className="bg-white rounded-xl shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                Danh sách tài sản
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleExport()}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors"
                >
                  Xuất tất cả
                </button>
                <button
                  onClick={() => handleExport("checked")}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors"
                >
                  Xuất đã kiểm
                </button>
                <button
                  onClick={() => handleExport("unchecked")}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors"
                >
                  Xuất chưa kiểm
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col lg:flex-row gap-4 mb-6">
              <input
                type="text"
                placeholder="Tìm kiếm theo mã, tên tài sản..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />

              <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
                <button
                  onClick={() => setStatusFilter("all")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    statusFilter === "all"
                      ? "bg-white text-indigo-600 shadow"
                      : "text-gray-700 hover:bg-white"
                  }`}
                >
                  Tất cả
                </button>
                <button
                  onClick={() => setStatusFilter("checked")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    statusFilter === "checked"
                      ? "bg-white text-indigo-600 shadow"
                      : "text-gray-700 hover:bg-white"
                  }`}
                >
                  Đã kiểm
                </button>
                <button
                  onClick={() => setStatusFilter("unchecked")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    statusFilter === "unchecked"
                      ? "bg-white text-indigo-600 shadow"
                      : "text-gray-700 hover:bg-white"
                  }`}
                >
                  Chưa kiểm
                </button>

                <button
                  onClick={() => setViewMode("extra")}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                    viewMode === "extra"
                      ? "bg-white text-indigo-600 shadow"
                      : "text-gray-700 hover:bg-white"
                  }`}
                >
                  Quét thừa
                </button>
              </div>
            </div>

            {/* Assets Table */}
            {loading ? (
              <div className="text-center py-12 text-gray-600">Đang tải...</div>
            ) : error ? (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
                {error}
              </div>
            ) : assets.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                Không tìm thấy tài sản nào
              </div>
            ) : (
              <div className="overflow-x-auto -mx-6 sm:mx-0">
                <div className="inline-block min-w-full align-middle">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Mã tài sản
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Tên tài sản
                        </th>
                        <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Khu vực
                        </th>
                        <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Bộ phận
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Trạng thái
                        </th>
                        {canCheck && (
                          <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Thao tác
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {assets.map((asset) => (
                        <tr
                          key={asset._id}
                          className={
                            asset.checked ? "bg-green-50" : "hover:bg-gray-50"
                          }
                        >
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-semibold text-indigo-600">
                            {asset.assetCode}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {asset.assetName}
                          </td>
                          <td className="hidden md:table-cell px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {asset.area}
                          </td>
                          <td className="hidden lg:table-cell px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {asset.departmentName || asset.departmentCode}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                                asset.checked
                                  ? "bg-green-100 text-green-800"
                                  : "bg-yellow-100 text-yellow-800"
                              }`}
                            >
                              {asset.checked ? "Đã kiểm kê" : "Chưa kiểm kê"}
                            </span>
                          </td>
                          {canCheck && (
                            <td className="px-6 py-4 whitespace-nowrap">
                              <button
                                onClick={() =>
                                  handleCheck(asset._id, asset.checked)
                                }
                                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                                  asset.checked
                                    ? "bg-orange-500 text-white hover:bg-orange-600"
                                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                                }`}
                              >
                                {asset.checked ? "Bỏ kiểm" : "Kiểm kê"}
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pagination Controls */}
            {!loading && assets.length > 0 && totalPages > 1 && (
              <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (currentPage > 1) {
                        setCurrentPage(currentPage - 1);
                      }
                    }}
                    disabled={currentPage === 1}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      currentPage === 1
                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                        : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                  >
                    ← Trước
                  </button>
                  <span className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-semibold text-gray-700">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => {
                      if (currentPage < totalPages) {
                        setCurrentPage(currentPage + 1);
                      }
                    }}
                    disabled={currentPage === totalPages}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                      currentPage === totalPages
                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                        : "bg-indigo-600 text-white hover:bg-indigo-700"
                    }`}
                  >
                    Sau →
                  </button>
                </div>
                <div className="text-sm text-gray-600">
                  Hiển thị {(currentPage - 1) * pageSize + 1} -{" "}
                  {Math.min(currentPage * pageSize, totalAssets)} trong tổng số{" "}
                  {totalAssets} tài sản
                </div>
              </div>
            )}
          </div>
        )}

        {/* Extra Scanned Section */}
        {viewMode === "extra" && (
          <div className="bg-white rounded-xl shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                Tài sản quét thừa (EPC không thuộc phiếu)
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleExportExtra}
                  disabled={extraExporting}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {extraExporting ? "Đang xuất..." : "Xuất Excel quét thừa"}
                </button>
                {/* <button
                onClick={handleDeleteAllExtra}
                className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors"
              >
                Xóa tất cả quét thừa
              </button> */}
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col lg:flex-row gap-4 mb-6">
              <input
                type="text"
                placeholder="Tìm kiếm theo mã, tên tài sản hoặc EPC..."
                value={extraSearch}
                onChange={(e) => setExtraSearch(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* Table */}
            {extraLoading ? (
              <div className="flex justify-center py-10">
                <div className="flex items-center gap-2 text-gray-600">
                  <svg
                    className="animate-spin h-5 w-5 text-indigo-600"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z"
                    ></path>
                  </svg>
                  <span>Đang tải danh sách quét thừa...</span>
                </div>
              </div>
            ) : extraScanned.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                Chưa có tài sản quét thừa.
              </div>
            ) : (
              <div className="border border-gray-200 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          #
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          EPC
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Mã tài sản
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Tên tài sản
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Nhà máy
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Khu vực
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Bộ phận
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Quét bởi
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Thời gian quét
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Thao tác
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200 text-sm">
                      {extraScanned.map((item, idx) => (
                        <tr
                          key={`${item._id}-${idx}`}
                          className="hover:bg-gray-50"
                        >
                          <td className="px-4 py-3 text-gray-700">
                            {(extraPagination.page - 1) * 50 + idx + 1}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-gray-700">
                            {item.epc || "—"}
                          </td>
                          <td className="px-4 py-3 text-indigo-600 font-semibold">
                            {item.assetCode || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-700">
                            {item.assetName || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {item.factoryShortName || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {item.area || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {item.departmentCode || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {item.scannedBy || "—"}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {item.scannedAt
                              ? new Date(item.scannedAt).toLocaleString()
                              : "—"}
                          </td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <button
                              onClick={() => handleDeleteExtra(item._id)}
                              className="text-red-500 hover:text-red-600 font-semibold text-sm"
                            >
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pagination Controls */}
            {!extraLoading &&
              extraScanned.length > 0 &&
              extraPagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (extraPage > 1) setExtraPage(extraPage - 1);
                      }}
                      disabled={extraPage === 1}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        extraPage === 1
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      ← Trước
                    </button>
                    <span className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-semibold text-gray-700">
                      {extraPage} / {extraPagination.totalPages}
                    </span>
                    <button
                      onClick={() => {
                        if (extraPage < extraPagination.totalPages) {
                          setExtraPage(extraPage + 1);
                        }
                      }}
                      disabled={extraPage === extraPagination.totalPages}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        extraPage === extraPagination.totalPages
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      Sau →
                    </button>
                  </div>
                  <div className="text-sm text-gray-600">
                    Hiển thị {(extraPagination.page - 1) * 50 + 1} -{" "}
                    {Math.min(extraPagination.page * 50, extraPagination.total)}{" "}
                    trong tổng số {extraPagination.total} quét thừa
                  </div>
                </div>
              )}
          </div>
        )}

        {/* Reconcile Missing Assets Section */}
        {viewMode === "reconcile" && (
          <div className="bg-white rounded-xl shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-1">
                  Đối chiếu tài sản thiếu
                </h2>
                <p className="text-sm text-gray-600">
                  Tổng số tài sản thiếu:{" "}
                  <span className="font-semibold text-indigo-600">
                    {missingPagination.total || 0}
                  </span>
                </p>
              </div>

              {canCheck && (
                <button
                  onClick={handleConfirmMatchAll}
                  disabled={
                    confirmAllLoading ||
                    missingLoading ||
                    missingMatches.length === 0
                  }
                  className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Chỉ xác nhận những tài sản thiếu có đối chiếu (foundInSheets)"
                >
                  {confirmAllLoading
                    ? "Đang xử lý..."
                    : "Xác nhận tất cả (có đối chiếu)"}
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="flex flex-col lg:flex-row gap-4 mb-6">
              <input
                type="text"
                placeholder="Tìm theo mã, tên tài sản hoặc EPC..."
                value={missingSearch}
                onChange={(e) => setMissingSearch(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            {/* Content */}
            {missingLoading ? (
              <div className="flex justify-center py-10">
                <div className="flex items-center gap-2 text-gray-600">
                  <svg
                    className="animate-spin h-5 w-5 text-indigo-600"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z"
                    ></path>
                  </svg>
                  <span>Đang tải dữ liệu đối chiếu...</span>
                </div>
              </div>
            ) : missingError ? (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
                {missingError}
              </div>
            ) : missingMatches.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                Không có tài sản thiếu trong phiếu này.
              </div>
            ) : (
              <div className="space-y-4">
                {missingMatches.map((item, idx) => {
                  const ma = item.missingAsset;
                  const found = item.foundInSheets || [];
                  const hasMatch = found.length > 0;

                  return (
                    <div
                      key={ma._id || idx}
                      className="border border-gray-200 rounded-lg overflow-hidden"
                    >
                      <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-gray-200">
                        {/* Missing asset info */}
                        <div className="p-4 sm:p-5 bg-gray-50">
                          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                            Tài sản thiếu trong phiếu
                          </p>
                          <div className="space-y-1">
                            <p className="text-sm font-mono font-semibold text-indigo-600">
                              {ma.assetCode || "—"}
                            </p>
                            <p className="text-sm text-gray-900">
                              {ma.assetName || "—"}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              Khu vực phiếu:{" "}
                              <span className="font-medium">
                                {ma.area || "—"}
                              </span>
                            </p>
                            <p className="text-xs text-gray-600">
                              Bộ phận phiếu:{" "}
                              <span className="font-medium">
                                {ma.departmentName || ma.departmentCode || "—"}
                              </span>
                            </p>
                          </div>
                        </div>

                        {/* Found in other sheets */}
                        <div className="p-4 sm:p-5">
                          <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                              Tìm thấy trong phiếu khác
                            </p>
                            {hasMatch && canCheck && (
                              <button
                                onClick={() => handleConfirmMatch(ma._id)}
                                className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors"
                              >
                                Xác nhận kiểm kê cho phiếu này
                              </button>
                            )}
                          </div>

                          {found.length === 0 ? (
                            <p className="text-xs text-gray-500">
                              Không tìm thấy tài sản này trong danh sách quét
                              thừa của các phiếu khác.
                            </p>
                          ) : (
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                              {found.map((f, i) => (
                                <div
                                  key={`${f.sheetId}-${i}`}
                                  className="border border-indigo-200 rounded-lg px-4 py-3 bg-indigo-50"
                                >
                                  {/* Thông tin phiếu nguồn */}
                                  <div className="mb-2 pb-2 border-b border-indigo-200">
                                    <p className="text-xs font-semibold text-indigo-700 uppercase tracking-wide mb-1">
                                      Quét thừa ở phiếu:
                                    </p>
                                    <p className="text-sm font-bold text-indigo-900">
                                      {f.sheetCode || "N/A"}
                                    </p>
                                    <p className="text-xs text-indigo-700">
                                      {f.sheetName || "—"}
                                    </p>
                                  </div>

                                  {/* Phạm vi kiểm kê của phiếu nguồn */}
                                  {(f.sourceSheetAreas?.length > 0 ||
                                    f.sourceSheetDepartments?.length > 0) && (
                                    <div className="mb-2 pb-2 border-b border-indigo-200">
                                      <p className="text-xs font-semibold text-gray-600 mb-1">
                                        Phiếu này kiểm kê:
                                      </p>
                                      {f.sourceSheetAreas?.length > 0 && (
                                        <p className="text-xs text-gray-700">
                                          Khu vực:{" "}
                                          <span className="font-medium">
                                            {f.sourceSheetAreas.join(", ")}
                                          </span>
                                        </p>
                                      )}
                                      {f.sourceSheetDepartments?.length > 0 && (
                                        <p className="text-xs text-gray-700">
                                          Bộ phận:{" "}
                                          <span className="font-medium">
                                            {f.sourceSheetDepartments.join(
                                              ", "
                                            )}
                                          </span>
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  {/* Vị trí hiện tại của tài sản */}
                                  <div className="mb-2">
                                    <p className="text-xs font-semibold text-gray-600 mb-1">
                                      Tài sản hiện tại đang ở:
                                    </p>
                                    <p className="text-xs text-gray-700">
                                      Khu vực:{" "}
                                      <span className="font-medium text-gray-900">
                                        {f.areaCurrent || "—"}
                                      </span>
                                    </p>
                                    <p className="text-xs text-gray-700">
                                      Bộ phận:{" "}
                                      <span className="font-medium text-gray-900">
                                        {f.departmentNameCurrent ||
                                          f.departmentCodeCurrent ||
                                          "—"}
                                      </span>
                                    </p>
                                  </div>

                                  {/* Thông tin quét */}
                                  <div className="text-xs text-gray-600 space-y-0.5">
                                    {f.epc && (
                                      <p>
                                        EPC:{" "}
                                        <span className="font-mono text-gray-800">
                                          {f.epc}
                                        </span>
                                      </p>
                                    )}
                                    <p>
                                      Quét bởi:{" "}
                                      <span className="font-medium">
                                        {f.scannedBy || "—"}
                                      </span>
                                    </p>
                                    {f.scannedAt && (
                                      <p>
                                        Thời gian:{" "}
                                        <span className="font-medium">
                                          {new Date(f.scannedAt).toLocaleString(
                                            "vi-VN"
                                          )}
                                        </span>
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {!missingLoading &&
              missingMatches.length > 0 &&
              missingPagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (missingPage > 1) setMissingPage(missingPage - 1);
                      }}
                      disabled={missingPage === 1}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        missingPage === 1
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      ← Trước
                    </button>
                    <span className="px-4 py-2 bg-gray-100 rounded-lg text-sm font-semibold text-gray-700">
                      {missingPage} / {missingPagination.totalPages}
                    </span>
                    <button
                      onClick={() => {
                        if (missingPage < missingPagination.totalPages) {
                          setMissingPage(missingPage + 1);
                        }
                      }}
                      disabled={missingPage === missingPagination.totalPages}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                        missingPage === missingPagination.totalPages
                          ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                          : "bg-indigo-600 text-white hover:bg-indigo-700"
                      }`}
                    >
                      Sau →
                    </button>
                  </div>
                  <div className="text-sm text-gray-600">
                    Hiển thị {(missingPagination.page - 1) * 50 + 1} -{" "}
                    {Math.min(
                      missingPagination.page * 50,
                      missingPagination.total
                    )}{" "}
                    trong tổng số {missingPagination.total} tài sản thiếu
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
}

export default SheetDetail;
