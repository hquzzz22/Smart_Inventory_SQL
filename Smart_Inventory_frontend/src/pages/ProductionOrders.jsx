import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2, X, CheckCircle } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const ORDER_STATUS = [
  { value: "DRAFT", label: "Nháp" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "IN_PROGRESS", label: "Đang sản xuất" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export default function ProductionOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    warehouse: "",
    workshop: "",
    workshopAddress: "",
    receiver: "",
    receiverPhone: "",
    orderDate: new Date().toISOString().split("T")[0],
    expectedDate: "",
    finishedProducts: [],
    status: "DRAFT",
    note: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordersRes, productsRes, warehousesRes, workshopsRes] = await Promise.all([
        api.get("/production-orders"),
        api.get("/products", { params: { limit: 1000 } }), // Lấy tất cả sản phẩm
        api.get("/warehouses"),
        api.get("/workshops"),
      ]);

      const ordersData = ordersRes.data?.data;
      setOrders(
        Array.isArray(ordersData) ? ordersData : ordersData?.orders || []
      );

      const warehousesData = warehousesRes.data?.data;
      const allWarehouses = Array.isArray(warehousesData)
        ? warehousesData
        : warehousesData?.warehouses || [];
      setWarehouses(allWarehouses);

      const workshopsData = workshopsRes.data?.data;
      const allWorkshops = Array.isArray(workshopsData)
        ? workshopsData
        : workshopsData?.workshops || [];
      setWorkshops(allWorkshops.filter(w => w.isActive !== false));

      const productsData = productsRes.data?.data;
      const allProducts = Array.isArray(productsData)
        ? productsData
        : productsData?.products || [];

      // Chỉ lấy sản phẩm thuộc kho thành phẩm
      // Backend đã populate warehouse với type, nên có thể filter trực tiếp
      const filteredProducts = allProducts.filter((p) => {
        const warehouse = p.warehouse;
        return warehouse && warehouse.type === "THANH_PHAM";
      });

      setProducts(filteredProducts);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (order = null) => {
    if (order) {
      setEditingOrder(order);
      setFormData({
        code: order.code || "",
        warehouse: order.warehouse?._id || order.warehouse || "",
        workshop: order.workshop?._id || order.workshop || "",
        receiver: order.receiver || "",
        receiverPhone: order.receiverPhone || "",
        orderDate: order.orderDate
          ? new Date(order.orderDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        expectedDate: order.expectedDate
          ? new Date(order.expectedDate).toISOString().split("T")[0]
          : "",
        finishedProducts: order.finishedProducts
          ? order.finishedProducts.map((item) => ({
              product: item.product?._id || item.product || "",
              quantity: item.quantity || 0,
              price: item.price || 0,
              amount: item.amount || 0,
              note: item.note || "",
            }))
          : [],
        status: order.status || "DRAFT",
        note: order.note || "",
      });
    } else {
      setEditingOrder(null);
      setFormData({
        code: "",
        warehouse: "",
        workshop: "",
        receiver: "",
        receiverPhone: "",
        orderDate: new Date().toISOString().split("T")[0],
        expectedDate: "",
        finishedProducts: [],
        status: "DRAFT",
        note: "",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingOrder(null);
    setFormData({
      code: "",
      warehouse: "",
      workshop: "",
      workshopAddress: "",
      receiver: "",
      receiverPhone: "",
      orderDate: new Date().toISOString().split("T")[0],
      expectedDate: "",
      finishedProducts: [],
      status: "DRAFT",
      note: "",
    });
    setErrors({});
  };

  const addFinishedProduct = () => {
    setFormData({
      ...formData,
      finishedProducts: [
        ...formData.finishedProducts,
        {
          product: "",
          quantity: 0,
          price: 0,
          amount: 0,
          note: "",
        },
      ],
    });
  };

  const removeFinishedProduct = (index) => {
    const newProducts = formData.finishedProducts.filter((_, i) => i !== index);
    setFormData({ ...formData, finishedProducts: newProducts });
  };

  const updateFinishedProduct = (index, field, value) => {
    const newProducts = [...formData.finishedProducts];
    newProducts[index] = {
      ...newProducts[index],
      [field]: value,
    };

    // Tự động lấy đơn giá từ sản phẩm khi chọn sản phẩm
    if (field === "product" && value) {
      const selectedProduct = products.find((p) => p._id === value);
      if (selectedProduct && selectedProduct.price) {
        newProducts[index].price = selectedProduct.price;
      }
    }

    // Tự động tính amount khi quantity hoặc price thay đổi
    if (field === "quantity" || field === "price" || field === "product") {
      const quantity = parseFloat(newProducts[index].quantity) || 0;
      const price = parseFloat(newProducts[index].price) || 0;
      newProducts[index].amount = quantity * price;
    }

    setFormData({ ...formData, finishedProducts: newProducts });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = "Số lệnh sản xuất là bắt buộc";
    }

    if (!formData.warehouse) {
      newErrors.warehouse = "Kho xuất nguyên liệu là bắt buộc";
    }

    if (!formData.workshop.trim()) {
      newErrors.workshop = "Tên phân xưởng là bắt buộc";
    }

    if (!formData.receiver.trim()) {
      newErrors.receiver = "Họ tên người nhận là bắt buộc";
    }

    if (!formData.expectedDate) {
      newErrors.expectedDate = "Ngày dự kiến xuất hàng là bắt buộc";
    }

    if (!formData.finishedProducts || formData.finishedProducts.length === 0) {
      newErrors.finishedProducts = "Phải có ít nhất 1 thành phẩm";
    } else {
      formData.finishedProducts.forEach((item, index) => {
        if (!item.product) {
          newErrors[`finishedProducts.${index}.product`] = "Vui lòng chọn thành phẩm";
        }
        if (!item.quantity || item.quantity <= 0) {
          newErrors[`finishedProducts.${index}.quantity`] = "Số lượng phải lớn hơn 0";
        }
        if (item.price < 0) {
          newErrors[`finishedProducts.${index}.price`] =
            "Đơn giá phải lớn hơn hoặc bằng 0";
        }
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        warehouse: formData.warehouse,
        workshop: formData.workshop,
        receiver: formData.receiver.trim(),
        receiverPhone: formData.receiverPhone.trim() || undefined,
        orderDate: formData.orderDate,
        expectedDate: formData.expectedDate,
        finishedProducts: formData.finishedProducts.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          price: Number(item.price),
          amount: Number(item.amount),
          note: item.note.trim() || undefined,
        })),
        status: formData.status,
        note: formData.note.trim() || undefined,
      };

      if (editingOrder) {
        await api.put(`/production-orders/${editingOrder._id}`, payload);
      } else {
        await api.post("/production-orders", payload);
      }

      handleCloseModal();
      fetchData();
    } catch (error) {
      const message = error.response?.data?.message || "Có lỗi xảy ra";
      alert(message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa lệnh sản xuất này?")) return;

    try {
      await api.delete(`/production-orders/${id}`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleApprove = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn duyệt lệnh sản xuất này?")) return;

    try {
      await api.post(`/production-orders/${id}/approve`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const getTotalAmount = () => {
    return formData.finishedProducts.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  // Lọc kho chỉ hiển thị kho nguyên liệu, nhiên liệu, phụ tùng
  const filteredWarehouses = warehouses.filter(
    (w) =>
      w.type === "NGUYEN_LIEU" ||
      w.type === "NHIEN_LIEU" ||
      w.type === "PHU_TUNG"
  );

  const columns = [
    { header: "Số lệnh", accessor: "code" },
    {
      header: "Ngày lệnh",
      accessor: "orderDate",
      render: (value) =>
        value ? new Date(value).toLocaleDateString("vi-VN") : "-",
    },
    {
      header: "Kho xuất",
      accessor: "warehouse",
      render: (value) => value?.name || "-",
    },
    {
      header: "Phân xưởng",
      accessor: "workshop",
    },
    {
      header: "Người nhận",
      accessor: "receiver",
    },
    {
      header: "Trạng thái",
      accessor: "status",
      render: (value) => {
        const status = ORDER_STATUS.find((s) => s.value === value);
        return (
          <span
            className={`px-2 py-1 rounded text-xs ${
              value === "APPROVED" || value === "COMPLETED"
                ? "bg-green-100 text-green-800"
                : value === "CANCELLED"
                ? "bg-red-100 text-red-800"
                : value === "PENDING" || value === "IN_PROGRESS"
                ? "bg-yellow-100 text-yellow-800"
                : "bg-gray-100 text-gray-800"
            }`}
          >
            {status ? status.label : value}
          </span>
        );
      },
    },
    {
      header: "Tổng tiền",
      accessor: "totalAmount",
      render: (value) => `${(value || 0).toLocaleString()} đ`,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const canApprove = user?.role === "DIRECTOR" || user?.role === "ADMIN";
  const canEdit =
    user?.role === "SUPPLY" ||
    user?.role === "MANAGER" ||
    user?.role === "ADMIN";

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Quản lý Lệnh sản xuất
        </h1>
        {canEdit && (
          <Button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Tạo lệnh sản xuất
          </Button>
        )}
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={orders}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(row);
                }}
                className="text-blue-600 hover:text-blue-800"
                title="Xem/Chỉnh sửa"
              >
                <Edit className="w-4 h-4" />
              </button>
              {canApprove &&
                (row.status === "DRAFT" || row.status === "PENDING") && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleApprove(row._id);
                    }}
                    className="text-green-600 hover:text-green-800"
                    title="Duyệt lệnh"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
              {canEdit &&
                row.status !== "APPROVED" &&
                row.status !== "IN_PROGRESS" &&
                row.status !== "COMPLETED" && (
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
                )}
            </div>
          )}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={
          editingOrder ? "Chỉnh sửa lệnh sản xuất" : "Tạo lệnh sản xuất mới"
        }
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Thông tin cơ bản */}
          <div className="border-b pb-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Thông tin cơ bản
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Số lệnh sản xuất"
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
                disabled={!!editingOrder}
                placeholder="VD: LSX001"
              />

              <Select
                label="Kho xuất nguyên liệu"
                name="warehouse"
                value={formData.warehouse}
                onChange={(e) =>
                  setFormData({ ...formData, warehouse: e.target.value })
                }
                options={[
                  { value: "", label: "Chọn kho xuất nguyên liệu" },
                  ...filteredWarehouses.map((w) => ({
                    value: w._id,
                    label: `${w.code} - ${w.name}`,
                  })),
                ]}
                error={errors.warehouse}
                required
              />
            </div>

            <Select
              label="Phân xưởng/Đơn vị sản xuất"
              name="workshop"
              value={formData.workshop}
              onChange={(e) =>
                setFormData({ ...formData, workshop: e.target.value })
              }
              options={[
                { value: "", label: "Chọn phân xưởng" },
                ...workshops.map((w) => ({
                  value: w._id,
                  label: `${w.code} - ${w.name}`,
                })),
              ]}
              error={errors.workshop}
              required
            />

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Người nhận"
                name="receiver"
                value={formData.receiver}
                onChange={(e) =>
                  setFormData({ ...formData, receiver: e.target.value })
                }
                error={errors.receiver}
                required
                placeholder="Họ tên người nhận"
              />

              <Input
                label="Số điện thoại người nhận"
                name="receiverPhone"
                value={formData.receiverPhone}
                onChange={(e) =>
                  setFormData({ ...formData, receiverPhone: e.target.value })
                }
                placeholder="Số điện thoại (tùy chọn)"
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Ngày lệnh"
                name="orderDate"
                type="date"
                value={formData.orderDate}
                onChange={(e) =>
                  setFormData({ ...formData, orderDate: e.target.value })
                }
                required
              />

              <Input
                label="Ngày dự kiến xuất hàng"
                name="expectedDate"
                type="date"
                value={formData.expectedDate}
                onChange={(e) =>
                  setFormData({ ...formData, expectedDate: e.target.value })
                }
                error={errors.expectedDate}
                required
              />
            </div>

            <div className="mt-4">
              <Select
                label="Trạng thái"
                name="status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                options={ORDER_STATUS}
              />
            </div>
          </div>

          {/* Danh sách thành phẩm */}
          <div className="border-b pb-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold text-gray-900">
                Danh sách thành phẩm
              </h3>
              <Button
                type="button"
                onClick={addFinishedProduct}
                variant="outline"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-1" />
                Thêm thành phẩm
              </Button>
            </div>

            {errors.finishedProducts && (
              <p className="text-sm text-red-600 mb-2">{errors.finishedProducts}</p>
            )}

            {formData.finishedProducts.length === 0 ? (
              <p className="text-gray-500 text-sm">
                Chưa có thành phẩm nào. Vui lòng thêm thành phẩm.
              </p>
            ) : (
              <div className="space-y-3">
                {formData.finishedProducts.map((item, index) => (
                  <div key={index} className="border rounded-lg p-4 bg-gray-50">
                    <div className="flex justify-between items-start mb-3">
                      <span className="font-medium text-gray-700">
                        Thành phẩm {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFinishedProduct(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Select
                        label="Thành phẩm"
                        name={`product-${index}`}
                        value={item.product}
                        onChange={(e) =>
                          updateFinishedProduct(index, "product", e.target.value)
                        }
                        options={[
                          { value: "", label: "Chọn thành phẩm" },
                          ...products.map((p) => ({
                            value: p._id,
                            label: `${p.code} - ${p.name}`,
                          })),
                        ]}
                        error={errors[`finishedProducts.${index}.product`]}
                        required
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="Số lượng"
                          name={`quantity-${index}`}
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            updateFinishedProduct(index, "quantity", e.target.value)
                          }
                          error={errors[`finishedProducts.${index}.quantity`]}
                          required
                        />

                        <Input
                          label="Đơn giá"
                          name={`price-${index}`}
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.price}
                          onChange={(e) =>
                            updateFinishedProduct(index, "price", e.target.value)
                          }
                          error={errors[`finishedProducts.${index}.price`]}
                          required
                          placeholder="Tự động từ sản phẩm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <Input
                        label="Thành tiền"
                        name={`amount-${index}`}
                        type="number"
                        value={item.amount}
                        disabled
                        className="bg-gray-100"
                      />

                      <Input
                        label="Ghi chú"
                        name={`note-${index}`}
                        value={item.note}
                        onChange={(e) =>
                          updateFinishedProduct(index, "note", e.target.value)
                        }
                        placeholder="Ghi chú (tùy chọn)"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-900">Tổng tiền:</span>
                <span className="text-xl font-bold text-blue-600">
                  {getTotalAmount().toLocaleString()} đ
                </span>
              </div>
            </div>
          </div>

          {/* Ghi chú */}
          <div>
            <Input
              label="Ghi chú"
              name="note"
              value={formData.note}
              onChange={(e) =>
                setFormData({ ...formData, note: e.target.value })
              }
              placeholder="Ghi chú thêm về lệnh sản xuất"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingOrder ? "Cập nhật" : "Tạo lệnh"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
