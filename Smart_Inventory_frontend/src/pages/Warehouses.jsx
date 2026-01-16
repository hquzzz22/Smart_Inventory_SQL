import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import Pagination from "../components/Pagination";
import { Plus, Edit, Trash2, Search } from "lucide-react";

const WAREHOUSE_TYPES = [
  { value: "NGUYEN_LIEU", label: "Kho nguyên liệu" },
  { value: "NHIEN_LIEU", label: "Kho nhiên liệu" },
  { value: "PHU_TUNG", label: "Kho phụ tùng" },
  { value: "THANH_PHAM", label: "Kho thành phẩm" },
];

export default function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    type: "",
    description: "",
    address: "",
    capacity: "",
    unit: "M3",
  });
  const [errors, setErrors] = useState({});
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  useEffect(() => {
    fetchWarehouses();
  }, [currentPage, search, typeFilter]);

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: limit,
      };
      if (search) params.search = search;
      if (typeFilter) params.type = typeFilter;

      const response = await api.get("/warehouses", { params });
      const data = response.data?.data;
      // Backend trả về { warehouses: [...], total: ..., totalPages: ... }
      setWarehouses(data?.warehouses || []);
      setTotal(data?.total || 0);
      setTotalPages(data?.totalPages || 0);
    } catch (error) {
      console.error("Error fetching warehouses:", error);
      setWarehouses([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (warehouse = null) => {
    if (warehouse) {
      setEditingWarehouse(warehouse);
      setFormData({
        code: warehouse.code || "",
        name: warehouse.name || "",
        type: warehouse.type || "",
        description: warehouse.description || "",
        address: warehouse.address || "",
        capacity: warehouse.capacity || "",
        unit: warehouse.unit || "M3",
      });
    } else {
      setEditingWarehouse(null);
      setFormData({
        code: "",
        name: "",
        type: "",
        description: "",
        address: "",
        capacity: "",
        unit: "M3",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingWarehouse(null);
    setFormData({
      code: "",
      name: "",
      type: "",
      description: "",
      address: "",
      capacity: "",
      unit: "M3",
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.code.trim()) newErrors.code = "Mã kho là bắt buộc";
    if (!formData.name.trim()) newErrors.name = "Tên kho là bắt buộc";
    if (!formData.type) newErrors.type = "Loại kho là bắt buộc";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        ...formData,
        capacity: formData.capacity ? Number(formData.capacity) : 0,
      };

      if (editingWarehouse) {
        await api.put(`/warehouses/${editingWarehouse._id}`, payload);
      } else {
        await api.post("/warehouses", payload);
      }

      handleCloseModal();
      fetchWarehouses();
    } catch (error) {
      const message = error.response?.data?.message || "Có lỗi xảy ra";
      alert(message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa kho này?")) return;

    try {
      await api.delete(`/warehouses/${id}`);
      fetchWarehouses();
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

  const handleTypeFilter = (e) => {
    setTypeFilter(e.target.value);
    setCurrentPage(1);
  };

  const columns = [
    { header: "Mã kho", accessor: "code" },
    { header: "Tên kho", accessor: "name" },
    {
      header: "Loại kho",
      accessor: "type",
      render: (value) => {
        const type = WAREHOUSE_TYPES.find((t) => t.value === value);
        return type ? type.label : value;
      },
    },
    { header: "Địa chỉ", accessor: "address" },
    {
      header: "Dung tích",
      accessor: "capacity",
      render: (value, row) => `${value || 0} ${row.unit || "M3"}`,
    },
    {
      header: "Trạng thái",
      accessor: "isActive",
      render: (value) => (
        <span
          className={`px-2 py-1 rounded text-xs ${
            value ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Kho</h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Thêm kho mới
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
                placeholder="Nhập mã hoặc tên kho..."
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <Select
            label="Lọc theo loại kho"
            name="typeFilter"
            value={typeFilter}
            onChange={handleTypeFilter}
            options={[
              { value: "", label: "Tất cả loại kho" },
              ...WAREHOUSE_TYPES,
            ]}
          />
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={warehouses}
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
        title={editingWarehouse ? "Chỉnh sửa kho" : "Thêm kho mới"}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Mã kho"
            name="code"
            value={formData.code}
            onChange={(e) =>
              setFormData({ ...formData, code: e.target.value.toUpperCase() })
            }
            error={errors.code}
            required
            disabled={!!editingWarehouse}
          />

          <Input
            label="Tên kho"
            name="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
            required
          />

          <Select
            label="Loại kho"
            name="type"
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            options={WAREHOUSE_TYPES}
            error={errors.type}
            required
          />

          <Input
            label="Địa chỉ"
            name="address"
            value={formData.address}
            onChange={(e) =>
              setFormData({ ...formData, address: e.target.value })
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Dung tích"
              name="capacity"
              type="number"
              value={formData.capacity}
              onChange={(e) =>
                setFormData({ ...formData, capacity: e.target.value })
              }
              min="0"
            />

            <Select
              label="Đơn vị"
              name="unit"
              value={formData.unit}
              onChange={(e) =>
                setFormData({ ...formData, unit: e.target.value })
              }
              options={["M3", "M2", "M"]}
            />
          </div>

          <Input
            label="Mô tả"
            name="description"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingWarehouse ? "Cập nhật" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
