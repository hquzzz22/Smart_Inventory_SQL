import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { inventoryService } from "../services/inventoryService";
import { assetService } from "../services/assetService";
import { useAuth } from "../contexts/AuthContext";

function SheetList() {
  const [sheets, setSheets] = useState([]);
  const [factories, setFactories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedFactory, setSelectedFactory] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [keyword, setKeyword] = useState("");

  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    loadFactories();
    loadSheets();
  }, []);

  useEffect(() => {
    loadSheets();
  }, [selectedFactory, fromDate, toDate, keyword]);

  const loadFactories = async () => {
    try {
      const data = await assetService.getFactories();
      setFactories(data.factories || []);
    } catch (err) {
      console.error("Error loading factories:", err);
    }
  };

  const loadSheets = async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedFactory) params.factory = selectedFactory;
      if (fromDate) params.fromDate = fromDate;
      if (toDate) params.toDate = toDate;
      if (keyword) params.keyword = keyword;

      const data =
        Object.keys(params).length > 0
          ? await inventoryService.searchSheets(params)
          : await inventoryService.getSheets();

      setSheets(data);
    } catch (err) {
      setError("Không thể tải danh sách phiếu kiểm kê");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, sheetCode) => {
    if (!window.confirm(`Bạn có chắc muốn xóa phiếu "${sheetCode}"?`)) {
      return;
    }

    try {
      await inventoryService.deleteSheet(id);
      setSheets(sheets.filter((s) => s._id !== id));
    } catch (err) {
      alert(
        "Không thể xóa phiếu: " + (err.response?.data?.message || err.message)
      );
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleClearFilters = () => {
    setSelectedFactory("");
    setFromDate("");
    setToDate("");
    setKeyword("");
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString("vi-VN");
  };

  const getStatusBadge = (status) => {
    const badges = {
      in_progress: {
        text: "Đang kiểm kê",
        className: "bg-blue-100 text-blue-800",
      },
      locked: { text: "Đã khóa", className: "bg-red-100 text-red-800" },
      draft: { text: "Nháp", className: "bg-yellow-100 text-yellow-800" },
    };
    const badge = badges[status] || badges.in_progress;
    return (
      <span
        className={`px-3 py-1 rounded-full text-xs font-semibold ${badge.className}`}
      >
        {badge.text}
      </span>
    );
  };

  if (loading && sheets.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-gray-600">Đang tải...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col gap-4">
            {/* Top row */}
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">
                Hệ thống Kiểm kê Tài sản
              </h1>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-600">
                  Xin chào, <strong>{user?.fullName || user?.username}</strong>
                </span>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                  Đăng xuất
                </button>
              </div>
            </div>

            {/* Navigation */}
            <nav className="flex gap-2 border-t pt-3">
              <Link
                to="/"
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === "/"
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                📋 Phiếu kiểm kê
              </Link>
              <Link
                to="/assets"
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  location.pathname === "/assets"
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                📦 Quản lý tài sản
              </Link>
              {/* /* ⭐ CHỈ ADMIN MỚI THẤY */}
              {user?.role === "admin" && (
                <Link
                  to="/users"
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    location.pathname === "/users"
                      ? "bg-indigo-100 text-indigo-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  👥 Quản lý User
                </Link>
              )}
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            DANH SÁCH PHIẾU
          </h2>
          <Link
            to="/sheets/new"
            className="inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-sm font-semibold hover:from-indigo-600 hover:to-purple-700 transform hover:-translate-y-0.5 transition-all shadow-lg"
          >
            + Tạo phiếu mới
          </Link>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2 sm:mb-0">
              Bộ lọc
            </h3>
            <button
              onClick={handleClearFilters}
              className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
            >
              Xóa bộ lọc
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nhà máy
              </label>
              <select
                value={selectedFactory}
                onChange={(e) => setSelectedFactory(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">Tất cả nhà máy</option>
                {factories.map((factory) => (
                  <option key={factory} value={factory}>
                    {factory}
                  </option>
                ))}
              </select>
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tìm kiếm
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Mã phiếu, tên phiếu..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Empty State */}
        {sheets.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <p className="text-gray-500 text-lg mb-6">
              Chưa có phiếu kiểm kê nào
            </p>
            <Link
              to="/sheets/new"
              className="inline-flex items-center justify-center px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-sm font-semibold hover:from-indigo-600 hover:to-purple-700 transform hover:-translate-y-0.5 transition-all"
            >
              Tạo phiếu đầu tiên
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sheets.map((sheet) => (
              <div
                key={sheet._id}
                className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow overflow-hidden"
              >
                <div className="p-6 border-b border-gray-100">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 mb-1 line-clamp-2">
                        {sheet.name}
                      </h3>
                      <p className="text-sm text-gray-500">
                        Mã: {sheet.sheetCode}
                      </p>
                    </div>
                    {getStatusBadge(sheet.status)}
                  </div>
                </div>

                <div className="p-6">
                  <div className="space-y-3 text-sm">
                    <div className="flex gap-2">
                      <span className="font-semibold text-gray-700 min-w-[80px]">
                        Nhà máy:
                      </span>
                      <span className="text-gray-600">
                        {sheet.factoryShortName || "N/A"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-semibold text-gray-700 min-w-[80px]">
                        Khu vực:
                      </span>
                      <span className="text-gray-600 line-clamp-2">
                        {sheet.areas?.length > 0
                          ? sheet.areas.join(", ")
                          : "Không có"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-semibold text-gray-700 min-w-[80px]">
                        Bộ phận:
                      </span>
                      <span className="text-gray-600 line-clamp-2">
                        {sheet.departments?.length > 0
                          ? sheet.departments.join(", ")
                          : "Không có"}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-semibold text-gray-700 min-w-[80px]">
                        Tạo lúc:
                      </span>
                      <span className="text-gray-600">
                        {formatDate(sheet.createdAt)}
                      </span>
                    </div>
                  </div>

                  {sheet.note && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-600">
                        <strong>Ghi chú:</strong> {sheet.note}
                      </p>
                    </div>
                  )}
                </div>

                <div className="px-6 py-4 bg-gray-50 flex gap-3">
                  <Link
                    to={`/sheets/${sheet._id}`}
                    className="flex-1 text-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors"
                  >
                    Xem chi tiết
                  </Link>
                  {user?.role === "admin" && (
                    <button
                      onClick={() => handleDelete(sheet._id, sheet.sheetCode)}
                      className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600 transition-colors"
                    >
                      Xóa
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default SheetList;
