import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { auditLogService } from "../services/auditLogService";
import { useAuth } from "../contexts/AuthContext";

function AuditLog() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Kiểm tra quyền admin - nếu không phải admin thì redirect về trang chủ
  useEffect(() => {
    if (user && user.role !== "admin") {
      navigate("/", { replace: true });
    }
  }, [user, navigate]);

  // Nếu không phải admin thì không render gì cả
  if (!user || user.role !== "admin") {
    return null;
  }

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Filters
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [performedBy, setPerformedBy] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadLogs = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 50,
      };

      if (entityType) params.entityType = entityType;
      if (action) params.action = action;
      if (performedBy) params.performedBy = performedBy;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;

      const data = await auditLogService.getAuditLogs(params);
      setLogs(data.logs || []);
      setPagination(data.pagination);
    } catch (err) {
      console.error("Error loading logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      loadLogs();
    }
  }, [currentPage, entityType, action, performedBy, fromDate, toDate, user]);

  const handleClearFilters = () => {
    setEntityType("");
    setAction("");
    setPerformedBy("");
    setFromDate("");
    setToDate("");
    setCurrentPage(1);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString("vi-VN");
  };

  const getEntityTypeBadge = (type) => {
    const badges = {
      asset: { text: "Tài sản", className: "bg-blue-100 text-blue-800" },
      inventorySheet: {
        text: "Phiếu KK",
        className: "bg-purple-100 text-purple-800",
      },
      inventoryCheck: {
        text: "Kiểm kê",
        className: "bg-green-100 text-green-800",
      },
      user: { text: "User", className: "bg-gray-100 text-gray-800" },
    };
    const badge = badges[type] || badges.asset;
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-semibold ${badge.className}`}
      >
        {badge.text}
      </span>
    );
  };

  const getActionBadge = (actionType) => {
    const badges = {
      create: {
        text: "Tạo mới",
        className: "bg-green-100 text-green-800",
        icon: "+",
      },
      update: {
        text: "Cập nhật",
        className: "bg-blue-100 text-blue-800",
        icon: "✎",
      },
      delete: { text: "Xóa", className: "bg-red-100 text-red-800", icon: "×" },
      check: {
        text: "Kiểm kê",
        className: "bg-emerald-100 text-emerald-800",
        icon: "✓",
      },
      uncheck: {
        text: "Bỏ kiểm",
        className: "bg-orange-100 text-orange-800",
        icon: "○",
      },
      lock: { text: "Khóa", className: "bg-red-100 text-red-800", icon: "🔒" },
      unlock: {
        text: "Mở khóa",
        className: "bg-green-100 text-green-800",
        icon: "🔓",
      },
    };
    const badge = badges[actionType] || badges.update;
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-semibold ${badge.className}`}
      >
        {badge.icon} {badge.text}
      </span>
    );
  };

  const activeFilterCount = [
    entityType,
    action,
    performedBy,
    fromDate,
    toDate,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            📜 Lịch Sử Thay Đổi
          </h1>
          <button
            onClick={() => navigate("/")}
            className="self-start px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
          >
            ← Quay lại
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">
              Bộ lọc
              {activeFilterCount > 0 && (
                <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                  {activeFilterCount}
                </span>
              )}
            </h3>
            {activeFilterCount > 0 && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-red-600 hover:text-red-800 font-medium"
              >
                ✕ Xóa tất cả bộ lọc
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Loại
              </label>
              <select
                value={entityType}
                onChange={(e) => setEntityType(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Tất cả loại</option>
                <option value="asset">Tài sản</option>
                <option value="inventorySheet">Phiếu kiểm kê</option>
                <option value="inventoryCheck">Kiểm kê</option>
                <option value="user">User</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hành động
              </label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Tất cả hành động</option>
                <option value="create">Tạo mới</option>
                <option value="update">Cập nhật</option>
                <option value="delete">Xóa</option>
                <option value="check">Kiểm kê</option>
                <option value="uncheck">Bỏ kiểm</option>
                <option value="lock">Khóa</option>
                <option value="unlock">Mở khóa</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Người thực hiện
              </label>
              <input
                type="text"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
                placeholder="Username..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Từ ngày
              </label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Đến ngày
              </label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <p className="mt-2 text-gray-600">Đang tải...</p>
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="mt-2">Không có lịch sử nào</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Thời gian
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Loại
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Hành động
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Chi tiết
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Người thực hiện
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {logs.map((log) => (
                      <tr
                        key={log._id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {formatDate(log.createdAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getEntityTypeBadge(log.entityType)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getActionBadge(log.action)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {/* Asset info */}
                          {log.metadata?.assetCode && (
                            <div>
                              <span className="font-mono font-semibold text-indigo-600">
                                {log.metadata.assetCode}
                              </span>
                              {log.metadata.assetName && (
                                <span className="text-gray-600 ml-2">
                                  - {log.metadata.assetName}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Sheet info */}
                          {log.metadata?.sheetCode && (
                            <div>
                              <span className="font-mono font-semibold text-purple-600">
                                {log.metadata.sheetCode}
                              </span>
                              {log.metadata.sheetName && (
                                <span className="text-gray-600 ml-2">
                                  - {log.metadata.sheetName}
                                </span>
                              )}
                            </div>
                          )}

                          {/* User info */}
                          {log.entityType === "user" && log.metadata?.username && (
                            <div>
                              <span className="font-mono font-semibold text-gray-900">
                                {log.metadata.username}
                              </span>
                              {log.metadata.fullName && (
                                <span className="text-gray-600 ml-2">
                                  - {log.metadata.fullName}
                                </span>
                              )}
                              {(log.metadata.role || log.metadata.isActive !== undefined) && (
                                <div className="text-xs text-gray-500 mt-1">
                                  {log.metadata.role && (
                                    <span>
                                      Quyền:{" "}
                                      <span className="font-medium">
                                        {log.metadata.role}
                                      </span>
                                    </span>
                                  )}
                                  {log.metadata.isActive !== undefined && (
                                    <span className="ml-2">
                                      Trạng thái:{" "}
                                      <span className="font-medium">
                                        {log.metadata.isActive ? "Đang hoạt động" : "Đã vô hiệu hóa"}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Source info */}
                          {log.metadata?.source && (
                            <div className="text-xs text-gray-500 mt-1">
                              Nguồn: {log.metadata.source}
                              {log.metadata.fileName &&
                                ` (${log.metadata.fileName})`}
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <div className="font-medium text-gray-900">
                            {log.performedBy}
                          </div>
                          {log.performedByName && (
                            <div className="text-gray-500 text-xs">
                              {log.performedByName}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    Hiển thị {logs.length} / {pagination.total} bản ghi
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Trước
                    </button>
                    <span className="px-4 py-2 text-sm text-gray-700">
                      Trang {currentPage} / {pagination.totalPages}
                    </span>
                    <button
                      onClick={() =>
                        setCurrentPage((prev) =>
                          Math.min(pagination.totalPages, prev + 1)
                        )
                      }
                      disabled={currentPage === pagination.totalPages}
                      className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default AuditLog;
