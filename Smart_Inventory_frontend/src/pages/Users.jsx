import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import Pagination from "../components/Pagination";
import { Plus, Edit, Trash2, Search } from "lucide-react";

// Định nghĩa các vai trò người dùng
const USER_ROLES = [
  { value: "ADMIN", label: "Quản trị hệ thống" },
  { value: "MANAGER", label: "Người quản lý kho" },
  { value: "WAREHOUSE_KEEPER", label: "Thủ kho" },
  { value: "ACCOUNTANT", label: "Kế toán" },
  { value: "SALES", label: "Bộ phận kinh doanh" },
  { value: "SUPPLY", label: "Phòng cung ứng" },
  { value: "DIRECTOR", label: "Ban giám đốc" },
];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    fullName: "",
    email: "",
    phone: "",
    role: "WAREHOUSE_KEEPER",
    warehouse: "",
  });
  const [errors, setErrors] = useState({});
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");

  useEffect(() => {
    fetchData();
  }, [currentPage, search, roleFilter, warehouseFilter]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: limit,
      };
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (warehouseFilter) params.warehouse = warehouseFilter;

      const [usersRes, warehousesRes] = await Promise.all([
        api.get("/users", { params }),
        api.get("/warehouses", { params: { limit: 1000 } }),
      ]);

      const usersData = usersRes.data?.data;
      setUsers(usersData?.users || []);
      setTotal(usersData?.total || 0);
      setTotalPages(usersData?.totalPages || 0);

      const warehousesData = warehousesRes.data?.data;
      setWarehouses(
        Array.isArray(warehousesData)
          ? warehousesData
          : warehousesData?.warehouses || []
      );
    } catch (error) {
      console.error("Error fetching data:", error);
      setUsers([]);
      setWarehouses([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username || "",
        password: "", // Không hiển thị password khi edit
        fullName: user.fullName || "",
        email: user.email || "",
        phone: user.phone || "",
        role: user.role || "WAREHOUSE_KEEPER",
        warehouse: user.warehouse?._id || user.warehouse || "",
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: "",
        password: "",
        fullName: "",
        email: "",
        phone: "",
        role: "WAREHOUSE_KEEPER",
        warehouse: "",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setFormData({
      username: "",
      password: "",
      fullName: "",
      email: "",
      phone: "",
      role: "WAREHOUSE_KEEPER",
      warehouse: "",
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Tên đăng nhập là bắt buộc";
    } else if (formData.username.length < 3) {
      newErrors.username = "Tên đăng nhập phải có ít nhất 3 ký tự";
    }

    if (!editingUser && !formData.password) {
      newErrors.password = "Mật khẩu là bắt buộc";
    } else if (formData.password && formData.password.length < 6) {
      newErrors.password = "Mật khẩu phải có ít nhất 6 ký tự";
    }

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Họ tên là bắt buộc";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email là bắt buộc";
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = "Email không hợp lệ";
    }

    if (formData.phone && !/^[0-9]{10,11}$/.test(formData.phone)) {
      newErrors.phone = "Số điện thoại không hợp lệ (10-11 số)";
    }

    if (!formData.role) {
      newErrors.role = "Vai trò là bắt buộc";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        username: formData.username.trim().toLowerCase(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim() || undefined,
        role: formData.role,
        warehouse: formData.warehouse || undefined,
      };

      // Chỉ thêm password khi tạo mới hoặc khi người dùng nhập password mới
      if (!editingUser) {
        payload.password = formData.password;
      } else if (formData.password && formData.password.trim() !== "") {
        payload.password = formData.password;
      }

      if (editingUser) {
        await api.put(`/users/${editingUser._id}`, payload);
      } else {
        await api.post("/users", payload);
      }

      handleCloseModal();
      fetchData();
    } catch (error) {
      const message =
        error.response?.data?.message || "Có lỗi xảy ra";
      alert(message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa người dùng này?")) return;

    try {
      await api.delete(`/users/${id}`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handleSearch = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleRoleFilter = (e) => {
    setRoleFilter(e.target.value);
    setCurrentPage(1);
  };

  const handleWarehouseFilter = (e) => {
    setWarehouseFilter(e.target.value);
    setCurrentPage(1);
  };

  const columns = [
    { header: "Tên đăng nhập", accessor: "username" },
    { header: "Họ tên", accessor: "fullName" },
    { header: "Email", accessor: "email" },
    {
      header: "Vai trò",
      accessor: "role",
      render: (value) => {
        const role = USER_ROLES.find((r) => r.value === value);
        return role ? role.label : value;
      },
    },
    { header: "Điện thoại", accessor: "phone" },
    {
      header: "Kho",
      accessor: "warehouse",
      render: (value) => (value?.name || "-"),
    },
    {
      header: "Trạng thái",
      accessor: "isActive",
      render: (value) => (
        <span
          className={`px-2 py-1 rounded text-xs ${
            value
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {value ? "Hoạt động" : "Không hoạt động"}
        </span>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Người dùng</h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Thêm người dùng
        </Button>
      </div>

      {/* Bộ lọc và tìm kiếm */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tìm kiếm
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                name="search"
                value={search}
                onChange={handleSearch}
                placeholder="Nhập tên đăng nhập, họ tên hoặc email..."
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <Select
            label="Lọc theo vai trò"
            name="roleFilter"
            value={roleFilter}
            onChange={handleRoleFilter}
            options={[
              { value: "", label: "Tất cả vai trò" },
              ...USER_ROLES,
            ]}
          />
          <Select
            label="Lọc theo kho"
            name="warehouseFilter"
            value={warehouseFilter}
            onChange={handleWarehouseFilter}
            options={[
              { value: "", label: "Tất cả kho" },
              ...warehouses.map((w) => ({
                value: w._id,
                label: w.name,
              })),
            ]}
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={users}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(row);
                }}
                className="text-blue-600 hover:text-blue-800"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(row._id);
                }}
                className="text-red-600 hover:text-red-800"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        />
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={handlePageChange}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingUser ? "Chỉnh sửa người dùng" : "Thêm người dùng mới"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Tên đăng nhập"
            name="username"
            value={formData.username}
            onChange={(e) =>
              setFormData({ ...formData, username: e.target.value })
            }
            error={errors.username}
            required
            disabled={!!editingUser}
            placeholder="Nhập tên đăng nhập (tối thiểu 3 ký tự)"
          />

          <Input
            label={editingUser ? "Mật khẩu mới (để trống nếu không đổi)" : "Mật khẩu"}
            name="password"
            type="password"
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
            error={errors.password}
            required={!editingUser}
            placeholder={editingUser ? "Nhập mật khẩu mới (tối thiểu 6 ký tự)" : "Nhập mật khẩu (tối thiểu 6 ký tự)"}
          />

          <Input
            label="Họ tên"
            name="fullName"
            value={formData.fullName}
            onChange={(e) =>
              setFormData({ ...formData, fullName: e.target.value })
            }
            error={errors.fullName}
            required
            placeholder="Nhập họ và tên"
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              error={errors.email}
              required
              placeholder="example@email.com"
            />

            <Input
              label="Điện thoại"
              name="phone"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              error={errors.phone}
              placeholder="10-11 số"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Vai trò"
              name="role"
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value })
              }
              options={USER_ROLES}
              error={errors.role}
              required
            />

            <Select
              label="Kho (tùy chọn)"
              name="warehouse"
              value={formData.warehouse}
              onChange={(e) =>
                setFormData({ ...formData, warehouse: e.target.value })
              }
              options={[
                { value: "", label: "Không chọn kho" },
                ...warehouses.map((wh) => ({
                  value: wh._id,
                  label: wh.name,
                })),
              ]}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingUser ? "Cập nhật" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
