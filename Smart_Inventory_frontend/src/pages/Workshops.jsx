import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import { Plus, Edit, Trash2 } from "lucide-react";

export default function Workshops() {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWorkshop, setEditingWorkshop] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    address: "",
    phone: "",
    manager: {
      name: "",
      phone: "",
      email: "",
    },
    description: "",
    isActive: true,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchWorkshops();
  }, []);

  const fetchWorkshops = async () => {
    try {
      setLoading(true);
      const response = await api.get("/workshops");
      const data = response.data?.data;
      setWorkshops(Array.isArray(data) ? data : data?.workshops || []);
    } catch (error) {
      console.error("Error fetching workshops:", error);
      setWorkshops([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (workshop = null) => {
    if (workshop) {
      setEditingWorkshop(workshop);
      setFormData({
        code: workshop.code || "",
        name: workshop.name || "",
        address: workshop.address || "",
        phone: workshop.phone || "",
        manager: {
          name: workshop.manager?.name || "",
          phone: workshop.manager?.phone || "",
          email: workshop.manager?.email || "",
        },
        description: workshop.description || "",
        isActive: workshop.isActive !== undefined ? workshop.isActive : true,
      });
    } else {
      setEditingWorkshop(null);
      setFormData({
        code: "",
        name: "",
        address: "",
        phone: "",
        manager: {
          name: "",
          phone: "",
          email: "",
        },
        description: "",
        isActive: true,
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingWorkshop(null);
    setFormData({
      code: "",
      name: "",
      address: "",
      phone: "",
      manager: {
        name: "",
        phone: "",
        email: "",
      },
      description: "",
      isActive: true,
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.code.trim()) {
      newErrors.code = "Vui lòng nhập mã phân xưởng";
    }
    if (!formData.name.trim()) {
      newErrors.name = "Vui lòng nhập tên phân xưởng";
    }
    if (!formData.address.trim()) {
      newErrors.address = "Vui lòng nhập địa chỉ";
    }
    if (formData.phone && !/^[0-9]{10,11}$/.test(formData.phone)) {
      newErrors.phone = "Số điện thoại không hợp lệ";
    }
    if (
      formData.manager.phone &&
      !/^[0-9]{10,11}$/.test(formData.manager.phone)
    ) {
      newErrors["manager.phone"] = "Số điện thoại người quản lý không hợp lệ";
    }
    if (
      formData.manager.email &&
      !/^\S+@\S+\.\S+$/.test(formData.manager.email)
    ) {
      newErrors["manager.email"] = "Email người quản lý không hợp lệ";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        ...formData,
        code: formData.code.trim().toUpperCase(),
      };

      if (editingWorkshop) {
        await api.put(`/workshops/${editingWorkshop._id}`, payload);
        alert("Cập nhật phân xưởng thành công!");
      } else {
        await api.post("/workshops", payload);
        alert("Tạo phân xưởng thành công!");
      }

      handleCloseModal();
      fetchWorkshops();
    } catch (error) {
      alert(
        error.response?.data?.message || "Có lỗi xảy ra khi lưu phân xưởng"
      );
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa phân xưởng này?")) return;

    try {
      await api.delete(`/workshops/${id}`);
      alert("Xóa phân xưởng thành công!");
      fetchWorkshops();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra khi xóa phân xưởng");
    }
  };

  const columns = [
    { header: "Mã", accessor: "code" },
    { header: "Tên phân xưởng", accessor: "name" },
    { header: "Địa chỉ", accessor: "address" },
    {
      header: "Số điện thoại",
      accessor: "phone",
      render: (value) => value || "-",
    },
    {
      header: "Người quản lý",
      accessor: "manager",
      render: (value) => value?.name || "-",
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
          {value ? "Hoạt động" : "Ngừng hoạt động"}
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
        <h1 className="text-2xl font-bold text-gray-900">
          Quản lý Phân xưởng/Nhà máy
        </h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tạo phân xưởng
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={workshops}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(row);
                }}
                className="text-blue-600 hover:text-blue-800"
                title="Chỉnh sửa"
              >
                <Edit className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(row._id);
                }}
                className="text-red-600 hover:text-red-800"
                title="Xóa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={
          editingWorkshop
            ? "Chỉnh sửa phân xưởng"
            : "Tạo phân xưởng mới"
        }
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Mã phân xưởng"
              name="code"
              value={formData.code}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  code: e.target.value.toUpperCase(),
                })
              }
              error={errors.code}
              required
              disabled={!!editingWorkshop}
              placeholder="VD: PX001"
            />

            <Input
              label="Tên phân xưởng"
              name="name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              error={errors.name}
              required
              placeholder="Tên phân xưởng"
            />
          </div>

          <Input
            label="Địa chỉ"
            name="address"
            value={formData.address}
            onChange={(e) =>
              setFormData({ ...formData, address: e.target.value })
            }
            error={errors.address}
            required
            placeholder="Địa chỉ phân xưởng"
          />

          <Input
            label="Số điện thoại"
            name="phone"
            value={formData.phone}
            onChange={(e) =>
              setFormData({ ...formData, phone: e.target.value })
            }
            error={errors.phone}
            placeholder="Số điện thoại (tùy chọn)"
          />

          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-3">Thông tin người quản lý</h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Họ tên"
                name="managerName"
                value={formData.manager.name}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    manager: {
                      ...formData.manager,
                      name: e.target.value,
                    },
                  })
                }
                placeholder="Họ tên người quản lý (tùy chọn)"
              />

              <Input
                label="Số điện thoại"
                name="managerPhone"
                value={formData.manager.phone}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    manager: {
                      ...formData.manager,
                      phone: e.target.value,
                    },
                  })
                }
                error={errors["manager.phone"]}
                placeholder="Số điện thoại (tùy chọn)"
              />
            </div>

            <Input
              label="Email"
              name="managerEmail"
              value={formData.manager.email}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  manager: {
                    ...formData.manager,
                    email: e.target.value,
                  },
                })
              }
              error={errors["manager.email"]}
              placeholder="Email (tùy chọn)"
            />
          </div>

          <Input
            label="Mô tả"
            name="description"
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            type="textarea"
            rows="3"
            placeholder="Mô tả về phân xưởng (tùy chọn)"
          />

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              className="w-4 h-4"
            />
            <label htmlFor="isActive" className="text-sm font-medium">
              Đang hoạt động
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingWorkshop ? "Cập nhật" : "Tạo phân xưởng"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
