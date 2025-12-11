import { useState, useEffect } from "react";
import { assetService } from "../services/assetService";

function AssetFormModal({ asset, factories, onClose, onSaveSuccess }) {
  const [areas, setAreas] = useState([]); //danh sách khu vực khi chọn nhà máy sẽ hiển thị danh sách khu vực
  const [departments, setDepartments] = useState([]); //danh sách bộ phận khi chọn nhà máy sẽ hiển thị danh sách bộ phận

  const [formData, setFormData] = useState({
    //dữ liệu form
    factoryShortName: "", //nhà máy
    departmentCode: "", //mã bộ phận
    departmentNameZh: "", //tên bộ phận
    area: "",
    assetCode: "", //mã tài sản
    assetName: "", //tên tài sản
    epc: "",
    partNumber: "", //mã vật tư
    specification: "", //đặc điểm kỹ thuật
    assetStatus: "",
    assetSource: "", //nguồn gốc
    assetId: "", //id tài sản
    purchaseDate: "", //ngày mua
    originalValue: "", //giá trị ban đầu
    currency: "", //tiền tệ
    manufacturer: "", //nhà sản xuất
  });

  const [manualInput, setManualInput] = useState({
    //trạng thái khi nhập thủ công khi là false thì sẽ mặc định là chọn từ select
    factory: false,
    area: false,
    department: false,
  });

  //useEffect xử lý khi assets thay đổi (mode edit)
  //useEffect chỉ chạy lại khi asset thay đổi.

  useEffect(() => {
    if (asset) {
      setFormData({
        factoryShortName: asset.factoryShortName || "",
        departmentCode: asset.departmentCode || "",
        departmentNameZh: asset.departmentNameZh || "",
        area: asset.area || "",
        assetCode: asset.assetCode || "",
        assetName: asset.assetName || "",
        epc: asset.epc || "",
        partNumber: asset.partNumber || "",
        specification: asset.specification || "",
        assetStatus: asset.assetStatus || "",
        assetSource: asset.assetSource || "",
        assetId: asset.assetId || "",
        purchaseDate: asset.purchaseDate
          ? asset.purchaseDate.split("T")[0]
          : "",
        originalValue: asset.originalValue || "",
        currency: asset.currency || "",
        manufacturer: asset.manufacturer || "",
      });

      const factoryExists = factories.includes(asset.factoryShortName); // factoryExists  kiểu dữ liệu kiểu bolean  kiểm tra tên nhà máy có trong  mảng factories hay không
      setManualInput({
        factory: !factoryExists && !!asset.factoryShortName,
        area: false,
        department: false,
      });

      if (asset.factoryShortName && factoryExists) {
        loadMetaByFactory(asset.factoryShortName);
      }
    }
  }, [asset]);

  // Nếu có factoryShortName và nó có trong danh sách nhà máy chuẩn
  // → gọi loadMetaByFactory để load areas và departments tương ứng với nhà máy đó.
  const loadMetaByFactory = async (factory) => {
    try {
      const data = await assetService.getMetaByFactory(factory);
      setAreas(data.areas || []);
      setDepartments(data.departments || []);
    } catch (err) {
      console.error("Error loading meta:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (asset) {
        await assetService.updateAsset(asset._id, formData);
        alert("Cập nhật tài sản thành công!");
      } else {
        await assetService.createAsset(formData);
        alert("Thêm tài sản thành công!");
      }

      onSaveSuccess();
    } catch (err) {
      alert(err.response?.data?.message || "Có lỗi xảy ra!");
    }
  };

  const toggleManualInput = (field) => {
    setManualInput((prev) => {
      const newState = { ...prev, [field]: !prev[field] };

      if (field === "factory") {
        setFormData((prev) => ({ ...prev, factoryShortName: "" }));
        setAreas([]);
        setDepartments([]);
      } else if (field === "area") {
        setFormData((prev) => ({ ...prev, area: "" }));
      } else if (field === "department") {
        setFormData((prev) => ({
          ...prev,
          departmentCode: "",
          departmentNameZh: "",
        }));
      }

      return newState;
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">
            {asset ? "Cập nhật Tài sản" : "Thêm Tài sản Mới"}
          </h2>
          <button
            onClick={onClose}
            className="text-white hover:text-gray-200 text-2xl font-bold"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Nhà máy */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-sm font-medium text-gray-700">
                Nhà máy <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => toggleManualInput("factory")}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
              >
                {manualInput.factory
                  ? "✓ Chọn từ danh sách"
                  : "✎ Nhập thủ công"}
              </button>
            </div>
            {manualInput.factory ? (
              <input
                type="text"
                value={formData.factoryShortName}
                onChange={(e) =>
                  setFormData({ ...formData, factoryShortName: e.target.value })
                }
                placeholder="Nhập mã nhà máy"
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            ) : (
              <select
                value={formData.factoryShortName}
                onChange={(e) => {
                  setFormData({
                    ...formData,
                    factoryShortName: e.target.value,
                  });
                  if (e.target.value) {
                    loadMetaByFactory(e.target.value);
                  }
                }}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">-- Chọn nhà máy --</option>
                {factories.map((factory) => (
                  <option key={factory} value={factory}>
                    {factory}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Khu vực */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Khu vực
                </label>
                <button
                  type="button"
                  onClick={() => toggleManualInput("area")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  {manualInput.area ? "✓ Chọn từ danh sách" : "✎ Nhập thủ công"}
                </button>
              </div>
              {manualInput.area ? (
                <input
                  type="text"
                  value={formData.area}
                  onChange={(e) =>
                    setFormData({ ...formData, area: e.target.value })
                  }
                  placeholder="Nhập khu vực"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              ) : (
                <select
                  value={formData.area}
                  onChange={(e) =>
                    setFormData({ ...formData, area: e.target.value })
                  }
                  disabled={!formData.factoryShortName || manualInput.factory}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100"
                >
                  <option value="">-- Chọn khu vực --</option>
                  {areas.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Mã bộ phận */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Mã bộ phận
                </label>
                <button
                  type="button"
                  onClick={() => toggleManualInput("department")}
                  className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  {manualInput.department
                    ? "✓ Chọn từ danh sách"
                    : "✎ Nhập thủ công"}
                </button>
              </div>
              {manualInput.department ? (
                <input
                  type="text"
                  value={formData.departmentCode}
                  onChange={(e) =>
                    setFormData({ ...formData, departmentCode: e.target.value })
                  }
                  placeholder="Nhập mã bộ phận"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              ) : (
                <select
                  value={formData.departmentCode}
                  onChange={(e) => {
                    const selectedDept = departments.find(
                      (d) => d.code === e.target.value
                    );
                    setFormData({
                      ...formData,
                      departmentCode: e.target.value,
                      departmentNameZh: selectedDept?.name || "",
                    });
                  }}
                  disabled={!formData.factoryShortName || manualInput.factory}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100"
                >
                  <option value="">-- Chọn bộ phận --</option>
                  {departments.map((dept) => (
                    <option key={dept.code} value={dept.code}>
                      {dept.code} - {dept.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Tên bộ phận (chỉ hiện khi nhập thủ công) */}
          {manualInput.department && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên bộ phận
              </label>
              <input
                type="text"
                value={formData.departmentNameZh}
                onChange={(e) =>
                  setFormData({ ...formData, departmentNameZh: e.target.value })
                }
                placeholder="Nhập tên bộ phận"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mã tài sản (MTS) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.assetCode}
                onChange={(e) =>
                  setFormData({ ...formData, assetCode: e.target.value })
                }
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tên tài sản <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.assetName}
                onChange={(e) =>
                  setFormData({ ...formData, assetName: e.target.value })
                }
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                EPC
              </label>
              <input
                type="text"
                value={formData.epc}
                onChange={(e) =>
                  setFormData({ ...formData, epc: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Part Number
              </label>
              <input
                type="text"
                value={formData.partNumber}
                onChange={(e) =>
                  setFormData({ ...formData, partNumber: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Trạng thái
              </label>
              <input
                type="text"
                value={formData.assetStatus}
                onChange={(e) =>
                  setFormData({ ...formData, assetStatus: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nguồn gốc
              </label>
              <input
                type="text"
                value={formData.assetSource}
                onChange={(e) =>
                  setFormData({ ...formData, assetSource: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ngày mua
              </label>
              <input
                type="date"
                value={formData.purchaseDate}
                onChange={(e) =>
                  setFormData({ ...formData, purchaseDate: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Giá trị ban đầu
              </label>
              <input
                type="number"
                value={formData.originalValue}
                onChange={(e) =>
                  setFormData({ ...formData, originalValue: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tiền tệ
              </label>
              <input
                type="text"
                value={formData.currency}
                onChange={(e) =>
                  setFormData({ ...formData, currency: e.target.value })
                }
                placeholder="VD: VND, USD"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nhà sản xuất
              </label>
              <input
                type="text"
                value={formData.manufacturer}
                onChange={(e) =>
                  setFormData({ ...formData, manufacturer: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Đặc điểm kỹ thuật
            </label>
            <textarea
              value={formData.specification}
              onChange={(e) =>
                setFormData({ ...formData, specification: e.target.value })
              }
              rows="3"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y"
            />
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-sm font-semibold hover:from-indigo-600 hover:to-purple-700 transition-all"
            >
              {asset ? "Cập nhật" : "Thêm mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AssetFormModal;
