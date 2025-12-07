import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { assetService } from "../services/assetService";
import { useAuth } from "../contexts/AuthContext";
import AssetFormModal from "../components/AssetFormModal";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

function AssetManagement() {
  const [assets, setAssets] = useState([]);
  const [factories, setFactories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [selectedFactory, setSelectedFactory] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const navigate = useNavigate();

  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    loadFactories();
  }, []);

  useEffect(() => {
    if (selectedFactory) {
      loadMetaByFactory(selectedFactory);
    } else {
      setAreas([]);
      setDepartments([]);
    }
  }, [selectedFactory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFactory, selectedArea, selectedDepartment, searchTerm]);

  useEffect(() => {
    loadAssets();
  }, [
    currentPage,
    selectedFactory,
    selectedArea,
    selectedDepartment,
    searchTerm,
  ]);

  const loadFactories = async () => {
    try {
      const data = await assetService.getFactories();
      setFactories(data.factories || []);
    } catch (err) {
      console.error("Error loading factories:", err);
    }
  };

  const loadMetaByFactory = async (factory) => {
    try {
      const data = await assetService.getMetaByFactory(factory);
      setAreas(data.areas || []);
      setDepartments(data.departments || []);
    } catch (err) {
      console.error("Error loading meta:", err);
    }
  };

  const loadAssets = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 50,
      };

      if (selectedFactory) params.factory = selectedFactory;
      if (selectedArea) params.area = selectedArea;
      if (selectedDepartment) params.departmentCode = selectedDepartment;
      if (searchTerm) params.search = searchTerm;

      const data = await assetService.getAssets(params);
      setAssets(data.assets || []);
      setPagination(data.pagination);
    } catch (err) {
      console.error("Error loading assets:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (asset = null) => {
    setEditingAsset(asset);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingAsset(null);
  };

  const handleSaveSuccess = () => {
    handleCloseModal();
    loadAssets();
  };

  const handleDelete = async (id, assetCode) => {
    if (!window.confirm(`Bạn có chắc muốn xóa tài sản "${assetCode}"?`)) {
      return;
    }

    try {
      await assetService.deleteAsset(id);
      alert("Xóa tài sản thành công!");
      loadAssets();
    } catch (err) {
      alert(err.response?.data?.message || "Không thể xóa tài sản!");
    }
  };

  const handleResetFilters = () => {
    setSelectedFactory("");
    setSelectedArea("");
    setSelectedDepartment("");
    setSearchTerm("");
  };

  // ✅ MỚI: Xuất Excel
  const handleExportExcel = async () => {
    try {
      setExporting(true);

      // Lấy tất cả dữ liệu theo filter hiện tại
      const params = {};
      if (selectedFactory) params.factory = selectedFactory;
      if (selectedArea) params.area = selectedArea;
      if (selectedDepartment) params.departmentCode = selectedDepartment;
      if (searchTerm) params.search = searchTerm;

      const data = await assetService.exportAssets(params);
      const allAssets = data.assets || [];

      if (allAssets.length === 0) {
        alert("Không có dữ liệu để xuất!");
        return;
      }

      // Chuyển đổi dữ liệu sang định dạng Excel
      const excelData = allAssets.map((asset, index) => ({
        STT: index + 1,
        "Mã tài sản": asset.assetCode || "",
        "Tên tài sản": asset.assetName || "",
        "Nhà máy": asset.factoryShortName || "",
        "Khu vực": asset.area || "",
        "Mã bộ phận": asset.departmentCode || "",
        "Tên bộ phận": asset.departmentNameZh || "",
        EPC: asset.epc || "",
        "Part Number": asset.partNumber || "",
        "Trạng thái": asset.assetStatus || "",
        "Nguồn gốc": asset.assetSource || "",
        "Đặc điểm kỹ thuật": asset.specification || "",
        "Ngày mua": asset.purchaseDate
          ? new Date(asset.purchaseDate).toLocaleDateString("vi-VN")
          : "",
        "Giá trị ban đầu": asset.originalValue || "",
        "Tiền tệ": asset.currency || "",
        "Nhà sản xuất": asset.manufacturer || "",
        "Người tạo": asset.createdBy || "",
        "Ngày tạo": asset.createdAt
          ? new Date(asset.createdAt).toLocaleDateString("vi-VN")
          : "",
      }));

      // Tạo workbook và worksheet
      const worksheet = XLSX.utils.json_to_sheet(excelData);

      // Tự động điều chỉnh độ rộng cột
      const columnWidths = [
        { wch: 5 }, // STT
        { wch: 15 }, // Mã tài sản
        { wch: 30 }, // Tên tài sản
        { wch: 10 }, // Nhà máy
        { wch: 15 }, // Khu vực
        { wch: 12 }, // Mã bộ phận
        { wch: 20 }, // Tên bộ phận
        { wch: 20 }, // EPC
        { wch: 15 }, // Part Number
        { wch: 12 }, // Trạng thái
        { wch: 12 }, // Nguồn gốc
        { wch: 30 }, // Đặc điểm kỹ thuật
        { wch: 12 }, // Ngày mua
        { wch: 15 }, // Giá trị
        { wch: 8 }, // Tiền tệ
        { wch: 20 }, // Nhà sản xuất
        { wch: 15 }, // Người tạo
        { wch: 12 }, // Ngày tạo
      ];
      worksheet["!cols"] = columnWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Danh sách tài sản");

      // Tạo tên file với thời gian
      const timestamp = new Date()
        .toLocaleString("vi-VN", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        })
        .replace(/[/:]/g, "-")
        .replace(/,/g, "");

      let fileName = `Danh_sach_tai_san_${timestamp}`;

      // Thêm filter vào tên file
      if (selectedFactory) fileName += `_${selectedFactory}`;
      if (selectedArea) fileName += `_${selectedArea}`;
      if (selectedDepartment) fileName += `_${selectedDepartment}`;

      fileName += ".xlsx";

      // Xuất file
      const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });
      const blob = new Blob([excelBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      saveAs(blob, fileName);

      alert(`Đã xuất ${allAssets.length} tài sản thành công!`);
    } catch (err) {
      console.error("Export error:", err);
      alert("Có lỗi khi xuất Excel!");
    } finally {
      setExporting(false);
    }
  };

  const activeFilterCount = [
    selectedFactory,
    selectedArea,
    selectedDepartment,
    searchTerm,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Quản lý Tài sản
          </h1>
          <div className="flex gap-3">
            <button
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-3 px-5 py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 hover:border-gray-400 font-medium transition shadow-md"
            >
              ← Quay lại
            </button>
            {/* Nút Xuất Excel */}
            <button
              onClick={handleExportExcel}
              disabled={exporting || loading}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg text-sm font-semibold hover:from-green-600 hover:to-emerald-700 transform hover:-translate-y-0.5 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {exporting ? (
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
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    ></path>
                  </svg>
                  Đang xuất...
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  Xuất Excel
                </>
              )}
            </button>

            {isAdmin && (
              <button
                onClick={() => handleOpenModal()}
                className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-sm font-semibold hover:from-indigo-600 hover:to-purple-700 transform hover:-translate-y-0.5 transition-all shadow-lg"
              >
                + Thêm Tài sản
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 sm:p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">
              Bộ lọc tìm kiếm
              {activeFilterCount > 0 && (
                <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                  {activeFilterCount}
                </span>
              )}
            </h3>
            {activeFilterCount > 0 && (
              <button
                onClick={handleResetFilters}
                className="text-sm text-red-600 hover:text-red-800 font-medium"
              >
                ✕ Xóa tất cả bộ lọc
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nhà máy
              </label>
              <select
                value={selectedFactory}
                onChange={(e) => {
                  setSelectedFactory(e.target.value);
                  setSelectedArea("");
                  setSelectedDepartment("");
                }}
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
                Khu vực
              </label>
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                disabled={!selectedFactory}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Tất cả khu vực</option>
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bộ phận
              </label>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                disabled={!selectedFactory}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Tất cả bộ phận</option>
                {departments.map((dept) => (
                  <option key={dept.code} value={dept.code}>
                    {dept.code} - {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tìm kiếm
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Mã, tên, EPC..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Assets Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <p className="mt-2 text-gray-600">Đang tải...</p>
            </div>
          ) : assets.length === 0 ? (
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
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
              <p className="mt-2">Không tìm thấy tài sản nào</p>
              {activeFilterCount > 0 && (
                <button
                  onClick={handleResetFilters}
                  className="mt-4 text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  Xóa bộ lọc và thử lại
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Mã tài sản
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Tên tài sản
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Nhà máy
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Khu vực
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                        Bộ phận
                      </th>
                      {isAdmin && (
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
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-semibold text-indigo-600">
                          {asset.assetCode}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {asset.assetName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {asset.factoryShortName}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {asset.area || "-"}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {asset.departmentCode || "-"}
                        </td>
                        {isAdmin && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm">
                            <button
                              onClick={() => handleOpenModal(asset)}
                              className="text-indigo-600 hover:text-indigo-900 font-medium mr-4"
                            >
                              Sửa
                            </button>
                            <button
                              onClick={() =>
                                handleDelete(asset._id, asset.assetCode)
                              }
                              className="text-red-600 hover:text-red-900 font-medium"
                            >
                              Xóa
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    Hiển thị {assets.length} / {pagination.total} tài sản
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

      {showModal && (
        <AssetFormModal
          asset={editingAsset}
          factories={factories}
          onClose={handleCloseModal}
          onSaveSuccess={handleSaveSuccess}
        />
      )}
    </div>
  );
}

export default AssetManagement;
