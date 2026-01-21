import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { getFilteredWarehouses } from "../utils/warehouseFilter";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2, X, Check } from "lucide-react";

const ORDER_TYPES = [
  { value: "SUPPLIER", label: "Từ nhà cung cấp" },
  { value: "AGENT", label: "Từ đại lý" },
];

const ORDER_STATUS = [
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "RECEIVED", label: "Đã nhận hàng" },
];

export default function PurchaseOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [agents, setAgents] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [allWarehouses, setAllWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    orderType: "SUPPLIER",
    supplier: "",
    agent: "",
    warehouse: "",
    sourceWarehouse: "",
    orderDate: new Date().toISOString().split("T")[0],
    expectedDate: "",
    items: [],
    status: "PENDING", // Mặc định là Chờ xử lý
    note: "",
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [ordersRes, productsRes, suppliersRes, agentsRes, warehousesRes] =
        await Promise.all([
          api.get("/purchase-orders"),
          api.get("/products", { params: { limit: 1000 } }), // Lấy tất cả sản phẩm
          api.get("/suppliers", { params: { limit: 1000 } }),
          api.get("/agents", { params: { limit: 1000 } }),
          api.get("/warehouses", { params: { limit: 1000 } }),
        ]);

      const ordersData = ordersRes.data?.data;
      setOrders(Array.isArray(ordersData) ? ordersData : ordersData?.orders || []);

      const productsData = productsRes.data?.data;
      setProducts(
        Array.isArray(productsData)
          ? productsData
          : productsData?.products || []
      );

      const suppliersData = suppliersRes.data?.data;
      setSuppliers(
        Array.isArray(suppliersData)
          ? suppliersData
          : suppliersData?.suppliers || []
      );

      const agentsData = agentsRes.data?.data;
      setAgents(Array.isArray(agentsData) ? agentsData : agentsData?.agents || []);

      const warehousesData = warehousesRes.data?.data;
      const allWarehousesList = Array.isArray(warehousesData)
        ? warehousesData
        : warehousesData?.warehouses || [];
      setAllWarehouses(allWarehousesList);
      // Filter warehouses theo quyền người dùng
      const filtered = getFilteredWarehouses(allWarehousesList, user);
      setWarehouses(filtered);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (order = null) => {
    if (order) {
      setEditingOrder(order);
      
      // Xử lý items: có thể là array, JSON string, hoặc null/undefined
      let itemsArray = [];
      if (order.items) {
        if (typeof order.items === 'string') {
          try {
            itemsArray = JSON.parse(order.items);
          } catch (e) {
            console.error('Error parsing items JSON:', e);
            itemsArray = [];
          }
        } else if (Array.isArray(order.items)) {
          itemsArray = order.items;
        }
      }
      
      setFormData({
        code: order.code || "",
        orderType: order.orderType || "SUPPLIER",
        supplier: order.supplier?._id || order.supplier || order.supplierId || "",
        agent: order.agent?._id || order.agent || order.agentId || "",
        warehouse: order.warehouse?._id || order.warehouse || order.warehouseId || "",
        sourceWarehouse: order.sourceWarehouse?._id || order.sourceWarehouse || order.sourceWarehouseId || "",
        orderDate: order.orderDate
          ? new Date(order.orderDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        expectedDate: order.expectedDate
          ? new Date(order.expectedDate).toISOString().split("T")[0]
          : "",
        items: itemsArray.map((item) => ({
          product: item.product?._id || item.product || item.productId || "",
          quantity: item.quantity || 0,
          price: item.price || 0,
          amount: item.amount || 0,
          note: item.note || "",
        })),
        // Chỉ cho phép 3 trạng thái: PENDING, APPROVED, RECEIVED
        // Nếu status cũ không hợp lệ, chuyển về PENDING
        status: ["PENDING", "APPROVED", "RECEIVED"].includes(order.status) 
          ? order.status 
          : "PENDING",
        note: order.note || "",
      });
    } else {
      setEditingOrder(null);
      // Tự động chọn kho nếu user chỉ có 1 kho
      const autoWarehouse = warehouses.length === 1 ? warehouses[0]._id : "";
      setFormData({
        code: "",
        orderType: "SUPPLIER",
        supplier: "",
        agent: "",
        warehouse: autoWarehouse,
        sourceWarehouse: "",
        orderDate: new Date().toISOString().split("T")[0],
        expectedDate: "",
        items: [],
        status: "PENDING", // Mặc định là Chờ xử lý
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
      orderType: "SUPPLIER",
      supplier: "",
      agent: "",
      warehouse: "",
      sourceWarehouse: "",
      orderDate: new Date().toISOString().split("T")[0],
      expectedDate: "",
      items: [],
      status: "PENDING", // Mặc định là Chờ xử lý
      note: "",
    });
    setErrors({});
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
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

  const removeItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const updateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = {
      ...newItems[index],
      [field]: value,
    };

    // Tự động lấy đơn giá từ sản phẩm khi chọn sản phẩm
    if (field === "product" && value) {
      // Lưu ý: value từ <select> luôn là string, còn _id/id có thể là number
      const selectedProduct = products.find(
        (p) => String(p?._id ?? p?.id ?? "") === String(value)
      );
      if (selectedProduct) {
        // DECIMAL từ API có thể là string -> ép sang number
        const unitPrice = Number(selectedProduct.price) || 0;
        newItems[index].price = unitPrice;
      }
    }

    // Tự động tính amount khi quantity hoặc price thay đổi
    if (field === "quantity" || field === "price" || field === "product") {
      const quantity = parseFloat(newItems[index].quantity) || 0;
      const price = parseFloat(newItems[index].price) || 0;
      newItems[index].amount = quantity * price;
    }

    setFormData({ ...formData, items: newItems });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = "Số đơn đặt hàng là bắt buộc";
    }

    if (!formData.warehouse) {
      newErrors.warehouse = "Kho nhập là bắt buộc";
    }

    if (!formData.expectedDate) {
      newErrors.expectedDate = "Ngày dự kiến nhận hàng là bắt buộc";
    }

    if (formData.orderType === "SUPPLIER" && !formData.supplier) {
      newErrors.supplier = "Nhà cung cấp là bắt buộc";
    }

    if (formData.orderType === "AGENT" && !formData.agent) {
      newErrors.agent = "Đại lý là bắt buộc";
    }

    if (!formData.items || formData.items.length === 0) {
      newErrors.items = "Phải có ít nhất 1 mặt hàng";
    } else {
      formData.items.forEach((item, index) => {
        if (!item.product) {
          newErrors[`items.${index}.product`] = "Vui lòng chọn sản phẩm";
        }
        if (!item.quantity || item.quantity <= 0) {
          newErrors[`items.${index}.quantity`] = "Số lượng phải lớn hơn 0";
        }
        if (item.price < 0) {
          newErrors[`items.${index}.price`] = "Đơn giá phải lớn hơn hoặc bằng 0";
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
        orderType: formData.orderType,
        warehouse: formData.warehouse,
        orderDate: formData.orderDate,
        expectedDate: formData.expectedDate,
        items: formData.items.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          price: Number(item.price),
          amount: Number(item.amount),
          note: item.note.trim() || undefined,
        })),
        // Khi tạo mới luôn là PENDING, khi sửa giữ nguyên trạng thái hiện tại
        status: editingOrder ? formData.status : "PENDING",
        note: formData.note.trim() || undefined,
      };

      if (formData.orderType === "SUPPLIER") {
        payload.supplier = formData.supplier;
      } else {
        payload.agent = formData.agent;
        if (formData.sourceWarehouse) {
          payload.sourceWarehouse = formData.sourceWarehouse;
        }
      }

      if (editingOrder) {
        await api.put(`/purchase-orders/${editingOrder._id}`, payload);
      } else {
        // Khi tạo mới, nếu status là DRAFT thì chuyển sang PENDING để chờ duyệt
        if (payload.status === "DRAFT" || payload.status === "PENDING") {
          payload.status = "PENDING";
        }
        await api.post("/purchase-orders", payload);
      }

      handleCloseModal();
      fetchData();
    } catch (error) {
      const message = error.response?.data?.message || "Có lỗi xảy ra";
      alert(message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa đơn đặt hàng này?")) return;

    try {
      await api.delete(`/purchase-orders/${id}`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleApprove = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn duyệt đơn đặt hàng này?")) return;
    try {
      await api.post(`/purchase-orders/${id}/approve`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  // Kiểm tra xem user có quyền duyệt đơn đặt hàng không
  // Chỉ ADMIN và DIRECTOR mới được duyệt đơn đặt hàng
  const canApproveOrder = (order) => {
    // Chỉ duyệt được khi status là PENDING hoặc DRAFT
    if (order.status !== "PENDING" && order.status !== "DRAFT") {
      return false;
    }
    // Chỉ ADMIN và DIRECTOR có quyền duyệt
    if (user?.role === "ADMIN" || user?.role === "DIRECTOR") {
      return true;
    }
    return false;
  };

  const getTotalAmount = () => {
    return formData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  const getProductName = (productId) => {
    const product = products.find(
      (p) => String(p?._id ?? p?.id ?? "") === String(productId)
    );
    return product ? `${product.code} - ${product.name}` : "";
  };

  const columns = [
    { header: "Số đơn", accessor: "code" },
    {
      header: "Ngày đặt",
      accessor: "orderDate",
      render: (value) =>
        value ? new Date(value).toLocaleDateString("vi-VN") : "-",
    },
    {
      header: "Loại đơn",
      accessor: "orderType",
      render: (value) => {
        const type = ORDER_TYPES.find((t) => t.value === value);
        return type ? type.label : value;
      },
    },
    {
      header: "Nhà cung cấp/Đại lý",
      accessor: "supplier",
      render: (value, row) => {
        if (row.orderType === "SUPPLIER") {
          return row.supplier?.name || "-";
        } else {
          return row.agent?.name || "-";
        }
      },
    },
    {
      header: "Kho nhập",
      accessor: "warehouse",
      render: (value) => value?.name || "-",
    },
    {
      header: "Trạng thái",
      accessor: "status",
      render: (value) => {
        const status = ORDER_STATUS.find((s) => s.value === value);
        return (
          <span
            className={`px-2 py-1 rounded text-xs ${
              value === "APPROVED" || value === "RECEIVED"
                ? "bg-green-100 text-green-800"
                : value === "PENDING"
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

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Quản lý Đơn đặt hàng
        </h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tạo đơn đặt hàng
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={orders}
          actions={(row) => (
            <div className="flex gap-2">
              {/* ADMIN luôn có thể chỉnh sửa, các role khác chỉ sửa được khi chưa duyệt */}
              {(user?.role === "ADMIN" || row.status === "DRAFT" || row.status === "PENDING") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenModal(row);
                  }}
                  className="text-blue-600 hover:text-blue-800"
                  title="Xem/Sửa"
                >
                  <Edit className="w-4 h-4" />
                </button>
              )}
              {canApproveOrder(row) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApprove(row._id);
                  }}
                  className="text-green-600 hover:text-green-800"
                  title="Duyệt đơn đặt hàng"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
              {/* ADMIN luôn có thể xóa, các role khác chỉ xóa được khi chưa duyệt */}
              {(user?.role === "ADMIN" || row.status === "DRAFT" || row.status === "PENDING") && (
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
          editingOrder ? "Chỉnh sửa đơn đặt hàng" : "Tạo đơn đặt hàng mới"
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
                label="Số đơn đặt hàng"
                name="code"
                value={formData.code}
                onChange={(e) =>
                  setFormData({ ...formData, code: e.target.value.toUpperCase() })
                }
                error={errors.code}
                required
                disabled={!!editingOrder}
                placeholder="VD: DDH001"
              />

              <Select
                label="Loại đơn hàng"
                name="orderType"
                value={formData.orderType}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    orderType: e.target.value,
                    supplier: e.target.value === "SUPPLIER" ? formData.supplier : "",
                    agent: e.target.value === "AGENT" ? formData.agent : "",
                  })
                }
                options={ORDER_TYPES}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              {formData.orderType === "SUPPLIER" ? (
                <Select
                  label="Nhà cung cấp"
                  name="supplier"
                  value={formData.supplier}
                  onChange={(e) =>
                    setFormData({ ...formData, supplier: e.target.value })
                  }
                  options={[
                    { value: "", label: "Chọn nhà cung cấp" },
                    ...suppliers.map((s) => ({
                      value: s._id,
                      label: `${s.code} - ${s.name}`,
                    })),
                  ]}
                  error={errors.supplier}
                  required
                />
              ) : (
                <Select
                  label="Đại lý"
                  name="agent"
                  value={formData.agent}
                  onChange={(e) =>
                    setFormData({ ...formData, agent: e.target.value })
                  }
                  options={[
                    { value: "", label: "Chọn đại lý" },
                    ...agents.map((a) => ({
                      value: a._id,
                      label: `${a.code} - ${a.name}`,
                    })),
                  ]}
                  error={errors.agent}
                  required
                />
              )}

              <Select
                label="Kho nhập"
                name="warehouse"
                value={formData.warehouse}
                onChange={(e) =>
                  setFormData({ ...formData, warehouse: e.target.value })
                }
                options={[
                  { value: "", label: "Chọn kho nhập" },
                  ...warehouses.map((w) => ({
                    value: w._id,
                    label: `${w.code} - ${w.name}`,
                  })),
                ]}
                error={errors.warehouse}
                required
              />
            </div>

            {formData.orderType === "AGENT" && (
              <div className="mt-4">
                <Select
                  label="Kho nguồn (tùy chọn)"
                  name="sourceWarehouse"
                  value={formData.sourceWarehouse}
                  onChange={(e) =>
                    setFormData({ ...formData, sourceWarehouse: e.target.value })
                  }
                  options={[
                    { value: "", label: "Không chọn" },
                    ...warehouses.map((w) => ({
                      value: w._id,
                      label: `${w.code} - ${w.name}`,
                    })),
                  ]}
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mt-4">
              <Input
                label="Ngày đặt hàng"
                name="orderDate"
                type="date"
                value={formData.orderDate}
                onChange={(e) =>
                  setFormData({ ...formData, orderDate: e.target.value })
                }
                required
              />

              <Input
                label="Ngày dự kiến nhận hàng"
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
                disabled={!editingOrder}
              />
              {!editingOrder && (
                <p className="text-sm text-gray-500 mt-1">
                  Đơn đặt hàng mới sẽ tự động ở trạng thái "Chờ xử lý"
                </p>
              )}
            </div>
          </div>

          {/* Danh sách mặt hàng */}
          <div className="border-b pb-4">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-lg font-semibold text-gray-900">
                Danh sách mặt hàng
              </h3>
              <Button type="button" onClick={addItem} variant="outline" size="sm">
                <Plus className="w-4 h-4 mr-1" />
                Thêm mặt hàng
              </Button>
            </div>

            {errors.items && (
              <p className="text-sm text-red-600 mb-2">{errors.items}</p>
            )}

            {formData.items.length === 0 ? (
              <p className="text-gray-500 text-sm">
                Chưa có mặt hàng nào. Vui lòng thêm mặt hàng.
              </p>
            ) : (
              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div
                    key={index}
                    className="border rounded-lg p-4 bg-gray-50"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <span className="font-medium text-gray-700">
                        Mặt hàng {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <Select
                        label="Sản phẩm"
                        name={`product-${index}`}
                        value={item.product}
                        onChange={(e) =>
                          updateItem(index, "product", e.target.value)
                        }
                        options={[
                          { value: "", label: formData.warehouse ? "Chọn sản phẩm" : "Vui lòng chọn kho nhập trước" },
                          ...products
                            // Chỉ hiển thị sản phẩm thuộc kho nhập đã chọn
                            .filter((p) => {
                              if (!formData.warehouse) return false;
                              const productWarehouseId =
                                p.warehouseId ??
                                (typeof p.warehouse === "object"
                                  ? (p.warehouse?.id ?? p.warehouse?._id)
                                  : p.warehouse);
                              return String(productWarehouseId) === String(formData.warehouse);
                            })
                            .map((p) => ({
                              value: p._id ?? p.id,
                              label: `${p.code} - ${p.name}`,
                            })),
                        ]}
                        error={errors[`items.${index}.product`]}
                        required
                        disabled={!formData.warehouse}
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="Số lượng"
                          name={`quantity-${index}`}
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) =>
                            updateItem(index, "quantity", e.target.value)
                          }
                          error={errors[`items.${index}.quantity`]}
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
                            updateItem(index, "price", e.target.value)
                          }
                          error={errors[`items.${index}.price`]}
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
                          updateItem(index, "note", e.target.value)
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
              placeholder="Ghi chú thêm về đơn đặt hàng"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingOrder ? "Cập nhật" : "Tạo đơn"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
