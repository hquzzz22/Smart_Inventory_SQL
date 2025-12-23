import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { inventoryService } from "../services/inventoryService";
import { assetService } from "../services/assetService";
import { userService } from "../services/userService";
import { useAuth } from "../contexts/AuthContext";

function NewSheet() {
  const [sheetCode, setSheetCode] = useState("");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [selectedFactory, setSelectedFactory] = useState("");
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [factories, setFactories] = useState([]);
  const [areas, setAreas] = useState([]);
  const [departments, setDepartments] = useState([]);

  // Search states
  const [areaSearch, setAreaSearch] = useState("");
  const [departmentSearch, setDepartmentSearch] = useState("");

  // ✅ Phân công user
  const [users, setUsers] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]); // Danh sách user được chọn
  const [userSearch, setUserSearch] = useState(""); // Tìm kiếm user

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    loadFactories();
    loadUsers();
  }, []);

  useEffect(() => {
    if (selectedFactory) {
      loadMetaByFactory(selectedFactory);
    } else {
      setAreas([]);
      setDepartments([]);
      setSelectedAreas([]);
      setSelectedDepartments([]);
    }
  }, [selectedFactory]);

  const loadFactories = async () => {
    try {
      const data = await assetService.getFactories();
      setFactories(data.factories || []);
    } catch (err) {
      console.error("Error loading factories:", err);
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

  const loadMetaByFactory = async (factory) => {
    try {
      const data = await assetService.getMetaByFactory(factory);
      setAreas(data.areas || []);
      setDepartments(data.departments || []);
    } catch (err) {
      console.error("Error loading meta:", err);
    }
  };

  // Filter areas by search term
  const filteredAreas = useMemo(() => {
    if (!areaSearch.trim()) return areas;
    const searchLower = areaSearch.toLowerCase();
    return areas.filter((area) => area.toLowerCase().includes(searchLower));
  }, [areas, areaSearch]);

  // Filter departments by search term
  const filteredDepartments = useMemo(() => {
    if (!departmentSearch.trim()) return departments;
    const searchLower = departmentSearch.toLowerCase();
    return departments.filter(
      (dept) =>
        dept.code.toLowerCase().includes(searchLower) ||
        dept.name.toLowerCase().includes(searchLower)
    );
  }, [departments, departmentSearch]);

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

  const handleAreaToggle = (area) => {
    setSelectedAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const handleDepartmentToggle = (deptCode) => {
    setSelectedDepartments((prev) =>
      prev.includes(deptCode)
        ? prev.filter((d) => d !== deptCode)
        : [...prev, deptCode]
    );
  };

  const handleSelectAllAreas = () => {
    if (selectedAreas.length === filteredAreas.length) {
      setSelectedAreas([]);
    } else {
      setSelectedAreas(filteredAreas);
    }
  };

  const handleSelectAllDepartments = () => {
    if (selectedDepartments.length === filteredDepartments.length) {
      setSelectedDepartments([]);
    } else {
      setSelectedDepartments(filteredDepartments.map((d) => d.code));
    }
  };

  // ✅ Xử lý phân công user - checkbox đơn giản
  const handleUserToggle = (userId) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!sheetCode.trim() || !name.trim()) {
      setError("Vui lòng nhập mã phiếu và tên phiếu");
      return;
    }

    if (!selectedFactory) {
      setError("Vui lòng chọn nhà máy");
      return;
    }

    if (selectedAreas.length === 0 && selectedDepartments.length === 0) {
      setError("Vui lòng chọn ít nhất 1 khu vực hoặc 1 bộ phận");
      return;
    }

    setLoading(true);

    // ✅ Tạo assignments từ danh sách user đã chọn
    const validAssignments =
      selectedUserIds.length > 0
        ? selectedUserIds.map((userId) => ({
            userId: userId,
            areas: selectedAreas, // ✅ Lấy từ phạm vi phiếu
            departments: selectedDepartments, // ✅ Lấy từ phạm vi phiếu
          }))
        : undefined;

    try {
      const newSheet = await inventoryService.createSheet({
        sheetCode: sheetCode.trim(),
        name: name.trim(),
        factoryShortName: selectedFactory,
        areas: selectedAreas,
        departments: selectedDepartments,
        createdBy: user?.username || null,
        note: note.trim() || null,
        assignments: validAssignments && validAssignments.length > 0 ? validAssignments : undefined, // ✅ Gửi assignments
      });

      // Kiểm tra response có _id trước khi navigate
      if (newSheet && newSheet._id) {
        navigate(`/sheets/${newSheet._id}`);
      } else {
        setError("Không nhận được ID phiếu từ server");
      }
    } catch (err) {
      console.error("Error creating sheet:", err);
      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Không thể tạo phiếu kiểm kê. Vui lòng thử lại.";
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Tạo phiếu kiểm kê mới
              </h2>
              <button
                onClick={() => navigate("/")}
                className="self-start sm:self-auto px-4 py-2 bg-white bg-opacity-20 hover:bg-opacity-30 text-white border border-white border-opacity-30 rounded-lg text-sm font-medium transition-all"
              >
                ← Quay lại
              </button>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mx-6 mt-6 sm:mx-8 p-4 bg-red-50 border border-red-200 text-red-800 rounded-lg">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-8">
            {/* Basic Info Section */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Thông tin cơ bản
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mã phiếu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={sheetCode}
                    onChange={(e) => setSheetCode(e.target.value)}
                    placeholder="Ví dụ: PKK-2024-001"
                    required
                    disabled={loading}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tên phiếu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Kiểm kê tài sản quý 1/2024"
                    required
                    disabled={loading}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* ✅ Phân công user (sau tên phiếu, trước ghi chú) */}
            <div className="pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Phân công người kiểm kê
              </h3>

              {users.length === 0 ? (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    Không có user nào có quyền kiểm kê (checker/admin) hoặc
                    tất cả đã bị vô hiệu hóa.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Hướng dẫn và tìm kiếm */}
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm text-gray-700 flex-1">
                      Chọn user có vai trò{" "}
                      <span className="font-semibold">checker</span> hoặc{" "}
                      <span className="font-semibold">admin</span> sẽ được phép
                      kiểm kê phiếu này.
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
                                disabled={loading}
                                className="mt-1 w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                              />
                              <div className="flex-1">
                                <p className="text-sm font-semibold text-gray-900">
                                  {u.username}
                                </p>
                                <p className="text-xs text-gray-600 mt-0.5">
                                  {u.fullName || u.username} • {u.role.charAt(0).toUpperCase() + u.role.slice(1)}
                                </p>
                              </div>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Ghi chú */}
            <div className="pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Ghi chú
              </h3>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ghi chú thêm về phiếu kiểm kê..."
                rows="3"
                disabled={loading}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-y disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>

            {/* Scope Section */}
            <div className="pt-6 border-t border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Chọn phạm vi kiểm kê
              </h3>

              {/* Factory Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nhà máy <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedFactory}
                  onChange={(e) => setSelectedFactory(e.target.value)}
                  disabled={loading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                >
                  <option value="">-- Chọn nhà máy --</option>
                  {factories.map((factory) => (
                    <option key={factory} value={factory}>
                      {factory}
                    </option>
                  ))}
                </select>
              </div>

              {selectedFactory ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Areas */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Khu vực ({selectedAreas.length} đã chọn)
                      </label>
                      {areas.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSelectAllAreas}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          {selectedAreas.length === filteredAreas.length
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </button>
                      )}
                    </div>

                    {/* Search input for areas */}
                    {areas.length > 5 && (
                      <input
                        type="text"
                        value={areaSearch}
                        onChange={(e) => setAreaSearch(e.target.value)}
                        placeholder="🔍 Tìm khu vực..."
                        className="w-full px-4 py-2 mb-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    )}

                    <div className="border border-gray-300 rounded-lg p-4 bg-gray-50 max-h-64 overflow-y-auto space-y-2">
                      {areas.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Không có khu vực
                        </p>
                      ) : filteredAreas.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Không tìm thấy "{areaSearch}"
                        </p>
                      ) : (
                        filteredAreas.map((area) => (
                          <label
                            key={area}
                            className="flex items-center gap-3 p-3 hover:bg-white rounded-lg cursor-pointer transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={selectedAreas.includes(area)}
                              onChange={() => handleAreaToggle(area)}
                              disabled={loading}
                              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                            />
                            <span className="text-sm text-gray-700">
                              {area}
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Departments */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium text-gray-700">
                        Bộ phận ({selectedDepartments.length} đã chọn)
                      </label>
                      {departments.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSelectAllDepartments}
                          className="text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                        >
                          {selectedDepartments.length ===
                          filteredDepartments.length
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </button>
                      )}
                    </div>

                    {/* Search input for departments */}
                    {departments.length > 5 && (
                      <input
                        type="text"
                        value={departmentSearch}
                        onChange={(e) => setDepartmentSearch(e.target.value)}
                        placeholder="🔍 Tìm bộ phận (mã/tên)..."
                        className="w-full px-4 py-2 mb-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    )}

                    <div className="border border-gray-300 rounded-lg p-4 bg-gray-50 max-h-64 overflow-y-auto space-y-2">
                      {departments.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Không có bộ phận
                        </p>
                      ) : filteredDepartments.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Không tìm thấy "{departmentSearch}"
                        </p>
                      ) : (
                        filteredDepartments.map((dept) => (
                          <label
                            key={dept.code}
                            className="flex items-center gap-3 p-3 hover:bg-white rounded-lg cursor-pointer transition-colors"
                          >
                            <input
                              type="checkbox"
                              checked={selectedDepartments.includes(dept.code)}
                              onChange={() => handleDepartmentToggle(dept.code)}
                              disabled={loading}
                              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                            />
                            <span className="text-sm text-gray-700">
                              {dept.code} - {dept.name}
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm text-blue-800">
                    Vui lòng chọn nhà máy để hiển thị khu vực và bộ phận
                  </p>
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex flex-col sm:flex-row gap-3 justify-end pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate("/")}
                disabled={loading}
                className="w-full sm:w-auto px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-sm font-semibold hover:from-indigo-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5 transition-all"
              >
                {loading ? "Đang tạo..." : "Tạo phiếu"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default NewSheet;
