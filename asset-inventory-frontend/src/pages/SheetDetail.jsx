import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { inventoryService } from "../services/inventoryService";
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
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    loadSheet();
    loadSummary();
    loadAssets();
  }, [id]);

  useEffect(() => {
    loadAssets();
  }, [statusFilter, searchTerm]);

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

  const loadAssets = async () => {
    try {
      setLoading(true);
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (statusFilter === "checked") params.status = "checked";
      if (statusFilter === "unchecked") params.status = "unchecked";

      const data = await inventoryService.getSheetAssets(id, params);
      setAssets(data);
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

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    return new Date(dateStr).toLocaleString("vi-VN");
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
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="mb-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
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
            </div>
            <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-300"
                style={{ width: `${getProgress()}%` }}
              />
            </div>
          </div>
        )}

        {/* Assets Section */}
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
        </div>
      </div>
    </div>
  );
}

export default SheetDetail;
