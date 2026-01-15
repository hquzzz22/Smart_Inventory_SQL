import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2 } from "lucide-react";

const UNITS = [
  "KG", "G", "L", "ML", "M", "M2", "M3", "CAI", "HOP", "THUNG", "BICH", "GOI", "CHIEC", "BO", "TAM"
];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    name: "",
    category: "",
    description: "",
    unit: "CAI",
    price: "",
    minStock: "",
    maxStock: "",
    warehouse: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [productsRes, categoriesRes, warehousesRes] = await Promise.all([
        api.get("/products"),
        api.get("/categories"),
        api.get("/warehouses"),
      ]);
      
      // Backend trả về { success: true, data: { products: [...], total: ... } }
      const productsData = productsRes.data?.data;
      setProducts(productsData?.products || productsData || []);
      
      const categoriesData = categoriesRes.data?.data;
      setCategories(categoriesData?.categories || categoriesData || []);
      
      const warehousesData = warehousesRes.data?.data;
      setWarehouses(warehousesData?.warehouses || warehousesData || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      setProducts([]);
      setCategories([]);
      setWarehouses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        code: product.code || "",
        name: product.name || "",
        category: product.category?._id || product.category || "",
        description: product.description || "",
        unit: product.unit || "CAI",
        price: product.price || "",
        minStock: product.minStock || "",
        maxStock: product.maxStock || "",
        warehouse: product.warehouse?._id || product.warehouse || "",
      });
    } else {
      setEditingProduct(null);
      setFormData({
        code: "",
        name: "",
        category: "",
        description: "",
        unit: "CAI",
        price: "",
        minStock: "",
        maxStock: "",
        warehouse: "",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setFormData({
      code: "",
      name: "",
      category: "",
      description: "",
      unit: "CAI",
      price: "",
      minStock: "",
      maxStock: "",
      warehouse: "",
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.code.trim()) newErrors.code = "Mã sản phẩm là bắt buộc";
    if (!formData.name.trim()) newErrors.name = "Tên sản phẩm là bắt buộc";
    if (!formData.category) newErrors.category = "Danh mục là bắt buộc";
    if (!formData.warehouse) newErrors.warehouse = "Kho là bắt buộc";
    if (!formData.price || formData.price <= 0) newErrors.price = "Đơn giá phải lớn hơn 0";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        ...formData,
        price: Number(formData.price),
        minStock: Number(formData.minStock) || 0,
        maxStock: Number(formData.maxStock) || 0,
      };

      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
      } else {
        await api.post("/products", payload);
      }

      handleCloseModal();
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa sản phẩm này?")) return;
    try {
      await api.delete(`/products/${id}`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const columns = [
    { header: "Mã SP", accessor: "code" },
    { header: "Tên sản phẩm", accessor: "name" },
    {
      header: "Danh mục",
      accessor: "category",
      render: (value) => (value?.name || value || "-"),
    },
    {
      header: "Đơn giá",
      accessor: "price",
      render: (value) => `${value?.toLocaleString() || 0} đ`,
    },
    {
      header: "Tồn kho",
      accessor: "currentStock",
      render: (value, row) => `${value || 0} ${row.unit || ""}`,
    },
    {
      header: "Kho",
      accessor: "warehouse",
      render: (value) => (value?.name || value || "-"),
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Sản phẩm</h1>
        <Button onClick={() => handleOpenModal()} className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Thêm sản phẩm
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={products}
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
        title={editingProduct ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Mã sản phẩm"
            name="code"
            value={formData.code}
            onChange={(e) =>
              setFormData({ ...formData, code: e.target.value.toUpperCase() })
            }
            error={errors.code}
            required
            disabled={!!editingProduct}
          />

          <Input
            label="Tên sản phẩm"
            name="name"
            value={formData.name}
            onChange={(e) =>
              setFormData({ ...formData, name: e.target.value })
            }
            error={errors.name}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Danh mục"
              name="category"
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              options={categories.map((cat) => ({
                value: cat._id,
                label: cat.name,
              }))}
              error={errors.category}
              required
            />

            <Select
              label="Kho"
              name="warehouse"
              value={formData.warehouse}
              onChange={(e) =>
                setFormData({ ...formData, warehouse: e.target.value })
              }
              options={warehouses.map((wh) => ({
                value: wh._id,
                label: wh.name,
              }))}
              error={errors.warehouse}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <Select
              label="Đơn vị tính"
              name="unit"
              value={formData.unit}
              onChange={(e) =>
                setFormData({ ...formData, unit: e.target.value })
              }
              options={UNITS}
              required
            />

            <Input
              label="Đơn giá"
              name="price"
              type="number"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: e.target.value })
              }
              error={errors.price}
              required
              min="0"
            />

            <Input
              label="Tồn tối thiểu"
              name="minStock"
              type="number"
              value={formData.minStock}
              onChange={(e) =>
                setFormData({ ...formData, minStock: e.target.value })
              }
              min="0"
            />
          </div>

          <Input
            label="Tồn tối đa"
            name="maxStock"
            type="number"
            value={formData.maxStock}
            onChange={(e) =>
              setFormData({ ...formData, maxStock: e.target.value })
            }
            min="0"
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
              {editingProduct ? "Cập nhật" : "Thêm mới"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

