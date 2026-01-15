import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2 } from "lucide-react";

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    description: "",
    parent: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await api.get("/categories");
      const data = response.data?.data;
      setCategories(Array.isArray(data) ? data : (data?.categories || []));
    } catch (error) {
      console.error("Error fetching categories:", error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        code: category.code || "",
        name: category.name || "",
        description: category.description || "",
        parent: category.parent?._id || category.parent || "",
      });
    } else {
      setEditingCategory(null);
      setFormData({
        code: "",
        name: "",
        description: "",
        parent: "",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
    setFormData({
      code: "",
      name: "",
      description: "",
      parent: "",
    });
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.name.trim()) {
      setErrors({
        code: !formData.code.trim() ? "Mã danh mục là bắt buộc" : "",
        name: !formData.name.trim() ? "Tên danh mục là bắt buộc" : "",
      });
      return;
    }

    try {
      const payload = { ...formData };
      if (!payload.parent) delete payload.parent;

      if (editingCategory) {
        await api.put(`/categories/${editingCategory._id}`, payload);
      } else {
        await api.post("/categories", payload);
      }

      handleCloseModal();
      fetchCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa danh mục này?")) return;
    try {
      await api.delete(`/categories/${id}`);
      fetchCategories();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const columns = [
    { header: "Mã", accessor: "code" },
    { header: "Tên danh mục", accessor: "name" },
    {
      header: "Danh mục cha",
      accessor: "parent",
      render: (value) => (value?.name || "-"),
    },
    { header: "Mô tả", accessor: "description" },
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Danh mục</h1>
        <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Thêm danh mục
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={categories}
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
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingCategory ? "Chỉnh sửa danh mục" : "Thêm danh mục mới"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Mã danh mục"
            name="code"
            value={formData.code}
            onChange={(e) =>
              setFormData({ ...formData, code: e.target.value.toUpperCase() })
            }
            error={errors.code}
            required
            disabled={!!editingCategory}
          />

          <Input
            label="Tên danh mục"
            name="name"
            value={formData.name}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
            error={errors.name}
            required
          />

          <Select
            label="Danh mục cha"
            name="parent"
            value={formData.parent}
            onChange={(e) =>
              setFormData({ ...formData, parent: e.target.value })
            }
            options={categories
              .filter((cat) => cat._id !== editingCategory?._id)
              .map((cat) => ({ value: cat._id, label: cat.name }))}
            placeholder="Không có (danh mục gốc)"
          />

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
              {editingCategory ? "Cập nhật" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

