import { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { getFilteredWarehouses } from "../utils/warehouseFilter";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2, Check, X, Eye, Printer } from "lucide-react";
import PrintReceipt from "../components/PrintReceipt";

export default function GoodsReceipts() {
  const { user } = useAuth();
  const [receipts, setReceipts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [allWarehouses, setAllWarehouses] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [products, setProducts] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [productionOrders, setProductionOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    warehouse: "",
    receiptDate: new Date().toISOString().split("T")[0],
    sourceType: "SUPPLIER",
    supplier: "",
    workshop: "",
    purchaseOrder: "",
    productionOrder: "",
    deliveryPerson: "",
    deliveryUnit: "",
    contractNumber: "",
    factoryInspection: false,
    factoryInspector: "",
    factoryInspectionDate: "",
    items: [],
    status: "DRAFT",
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [selectedProduct, setSelectedProduct] = useState({
    product: "",
    quantity: "",
    price: "",
  });
  const [printingReceipt, setPrintingReceipt] = useState(null);
  
  const handlePrintReceipt = async (receipt) => {
    try {
      // Fetch full receipt data with populated product info
      const response = await api.get(`/goods-receipts/${receipt._id}`);
      setPrintingReceipt(response.data?.data || receipt);
    } catch (error) {
      console.error("Error fetching receipt for print:", error);
      // Fallback to use receipt data as is
      setPrintingReceipt(receipt);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [
        receiptsRes,
        warehousesRes,
        suppliersRes,
        workshopsRes,
        productsRes,
        ordersRes,
        productionOrdersRes,
      ] = await Promise.all([
        api.get("/goods-receipts"),
        api.get("/warehouses"),
        api.get("/suppliers"),
        api.get("/workshops"),
        api.get("/products", { params: { limit: 1000 } }), // Lấy tất cả sản phẩm
        api.get("/purchase-orders"),
        api.get("/production-orders?status=APPROVED"),
      ]);

      const receiptsData = receiptsRes.data?.data;
      let allReceipts = Array.isArray(receiptsData)
        ? receiptsData
        : receiptsData?.receipts || [];
      
      // Filter receipts theo quyền: chỉ hiển thị phiếu của kho mà user quản lý
      if (user?.role === "MANAGER" || user?.role === "WAREHOUSE_KEEPER") {
        if (user.warehouse) {
          const userWarehouseId = 
            typeof user.warehouse === "string" 
              ? user.warehouse 
              : user.warehouse._id || user.warehouse;
          allReceipts = allReceipts.filter((receipt) => {
            const receiptWarehouseId = 
              typeof receipt.warehouse === "string"
                ? receipt.warehouse
                : receipt.warehouse?._id || receipt.warehouse;
            return receiptWarehouseId === userWarehouseId;
          });
        } else {
          // Nếu user không có kho được gán, không hiển thị phiếu nào
          allReceipts = [];
        }
      }
      // ADMIN và DIRECTOR thấy tất cả
      
      setReceipts(allReceipts);

      const warehousesData = warehousesRes.data?.data;
      const allWarehousesList = warehousesData?.warehouses || warehousesData || [];
      setAllWarehouses(allWarehousesList);
      // Filter warehouses theo quyền người dùng
      const filtered = getFilteredWarehouses(allWarehousesList, user);
      setWarehouses(filtered);

      const suppliersData = suppliersRes.data?.data;
      setSuppliers(suppliersData?.suppliers || suppliersData || []);

      const workshopsData = workshopsRes.data?.data;
      const allWorkshops = Array.isArray(workshopsData)
        ? workshopsData
        : workshopsData?.workshops || [];
      setWorkshops(allWorkshops.filter(w => w.isActive !== false));

      const productsData = productsRes.data?.data;
      setProducts(productsData?.products || productsData || []);

      const ordersData = ordersRes.data?.data;
      const allOrders = Array.isArray(ordersData)
        ? ordersData
        : ordersData?.orders || [];
      // Lấy tất cả đơn đặt hàng (trừ CANCELLED) - không cần duyệt
      const availableOrders = allOrders.filter(
        (order) => order.status !== "CANCELLED"
      );
      setPurchaseOrders(availableOrders);

      // Lấy lệnh sản xuất đã duyệt
      const productionOrdersData = productionOrdersRes.data?.data;
      const allProductionOrders = Array.isArray(productionOrdersData)
        ? productionOrdersData
        : productionOrdersData?.orders || [];
      // Chỉ lấy lệnh sản xuất đã được xác nhận cho nhập kho thành phẩm
      const confirmedOrders = allProductionOrders.filter(
        (po) => po.confirmedForFinishedProductInput === true
      );
      setProductionOrders(confirmedOrders);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (receipt = null) => {
    if (receipt) {
      setEditingReceipt(receipt);
      setFormData({
        code: receipt.code || "",
        warehouse: receipt.warehouse?._id || receipt.warehouse || "",
        receiptDate: receipt.receiptDate
          ? new Date(receipt.receiptDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        sourceType: receipt.sourceType || "SUPPLIER",
        supplier: receipt.supplier?._id || receipt.supplier || "",
        workshop: receipt.workshop?._id || receipt.workshop || "",
        purchaseOrder:
          receipt.purchaseOrder?._id || receipt.purchaseOrder || "",
        productionOrder:
          receipt.productionOrder?._id || receipt.productionOrder || "",
        deliveryPerson: receipt.deliveryPerson || "",
        deliveryUnit: receipt.deliveryUnit || "",
        contractNumber: receipt.contractNumber || "",
        factoryInspection: receipt.factoryInspection || false,
        factoryInspector: receipt.factoryInspector || "",
        factoryInspectionDate: receipt.factoryInspectionDate
          ? new Date(receipt.factoryInspectionDate).toISOString().split("T")[0]
          : "",
        items: receipt.items || [],
        status: receipt.status || "DRAFT",
        note: receipt.note || "",
      });
    } else {
      setEditingReceipt(null);
      // Tự động chọn kho nếu user chỉ có 1 kho
      const autoWarehouse = warehouses.length === 1 ? warehouses[0]._id : "";
      setFormData({
        code: "",
        warehouse: autoWarehouse,
        receiptDate: new Date().toISOString().split("T")[0],
        sourceType: "SUPPLIER",
        supplier: "",
        workshop: "",
        purchaseOrder: "",
        productionOrder: "",
        deliveryPerson: "",
        deliveryUnit: "",
        contractNumber: "",
        factoryInspection: false,
        factoryInspector: "",
        factoryInspectionDate: "",
        items: [],
        status: "DRAFT",
        note: "",
      });
    }
    setErrors({});
    setSelectedProduct({ product: "", quantity: "", price: "" });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingReceipt(null);
    setFormData({
      code: "",
      warehouse: "",
      receiptDate: new Date().toISOString().split("T")[0],
      sourceType: "SUPPLIER",
      supplier: "",
      workshop: "",
      purchaseOrder: "",
      deliveryPerson: "",
      deliveryUnit: "",
      contractNumber: "",
      factoryInspection: false,
      factoryInspector: "",
      factoryInspectionDate: "",
      items: [],
      status: "DRAFT",
      note: "",
    });
    setErrors({});
    setSelectedProduct({ product: "", quantity: "", price: "" });
  };

  const handleAddItem = () => {
    if (
      !selectedProduct.product ||
      !selectedProduct.quantity ||
      !selectedProduct.price
    ) {
      alert("Vui lòng nhập đầy đủ thông tin sản phẩm");
      return;
    }

    const product = filteredProducts.find((p) => p._id === selectedProduct.product);
    if (!product) return;

    const quantity = Number(selectedProduct.quantity);
    const price = Number(selectedProduct.price);
    const amount = quantity * price;

    setFormData({
      ...formData,
      items: [
        ...formData.items,
        {
          product: selectedProduct.product,
          quantity,
          price,
          amount,
        },
      ],
    });

    setSelectedProduct({ product: "", quantity: "", price: "" });
  };

  const handleRemoveItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotal = () => {
    return formData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.warehouse) newErrors.warehouse = "Vui lòng chọn kho";
    if (!formData.receiptDate)
      newErrors.receiptDate = "Vui lòng chọn ngày nhập";
    if (!formData.sourceType) newErrors.sourceType = "Vui lòng chọn nguồn nhập";
    if (formData.sourceType === "SUPPLIER" && !formData.supplier) {
      newErrors.supplier = "Vui lòng chọn nhà cung cấp";
    }
    if (formData.sourceType === "WORKSHOP" && !formData.workshop) {
      newErrors.workshop = "Vui lòng nhập phân xưởng";
    }
    if (!formData.deliveryPerson) {
      newErrors.deliveryPerson = "Vui lòng nhập họ tên người giao";
    }
    if (formData.items.length === 0) {
      newErrors.items = "Vui lòng thêm ít nhất một sản phẩm";
    }

    // Kiểm tra kho thành phẩm nhập từ phân xưởng
    if (formData.sourceType === "WORKSHOP" && formData.warehouse) {
      const warehouse = warehouses.find((w) => w._id === formData.warehouse);
      if (warehouse && warehouse.type === "THANH_PHAM") {
        if (!formData.factoryInspection) {
          newErrors.factoryInspection =
            "Kho thành phẩm nhập từ phân xưởng phải có kiểm tra nhà máy";
        }
        if (formData.factoryInspection && !formData.factoryInspector) {
          newErrors.factoryInspector = "Vui lòng nhập người kiểm tra nhà máy";
        }
      }
    }

    setErrors(newErrors);
    
    // Log lỗi để debug
    if (Object.keys(newErrors).length > 0) {
      console.log("Validation errors:", newErrors);
    }
    
    return { isValid: Object.keys(newErrors).length === 0, errors: newErrors };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate form
    const validation = validateForm();
    if (!validation.isValid) {
      const errorMessages = Object.values(validation.errors).filter(Boolean);
      if (errorMessages.length > 0) {
        alert("Vui lòng kiểm tra lại thông tin:\n" + errorMessages.join("\n"));
      } else {
        alert("Vui lòng kiểm tra lại thông tin đã nhập");
      }
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        ...formData,
        totalAmount: calculateTotal(),
        status: formData.status || "DRAFT",
      };

      // Xóa các trường không cần thiết
      if (formData.sourceType === "SUPPLIER") {
        delete payload.workshop;
        delete payload.factoryInspection;
        delete payload.factoryInspector;
        delete payload.factoryInspectionDate;
        delete payload.productionOrder;
      } else {
        delete payload.supplier;
        delete payload.purchaseOrder;
        // productionOrder chỉ có khi nhập từ phân xưởng vào kho thành phẩm
        if (!formData.productionOrder) {
          delete payload.productionOrder;
        }
      }

      console.log("Submitting payload:", payload);

      if (editingReceipt) {
        // Cảnh báo Admin nếu chỉnh sửa phiếu đã hoàn thành
        if (
          editingReceipt.status === "COMPLETED" &&
          user?.role === "ADMIN"
        ) {
          if (
            !confirm(
              "Bạn đang chỉnh sửa phiếu nhập đã hoàn thành. Nếu thay đổi số lượng sản phẩm, tồn kho sẽ được điều chỉnh tự động. Bạn có muốn tiếp tục?"
            )
          ) {
            setSubmitting(false);
            return;
          }
        }
        const response = await api.put(`/goods-receipts/${editingReceipt._id}`, payload);
        console.log("Update response:", response);
        alert("Cập nhật phiếu nhập thành công!");
      } else {
        const response = await api.post("/goods-receipts", payload);
        console.log("Create response:", response);
        alert("Tạo phiếu nhập thành công!");
      }

      handleCloseModal();
      fetchData();
    } catch (error) {
      console.error("Error submitting goods receipt:", error);
      console.error("Error response:", error.response);
      const errorMessage = 
        error.response?.data?.message || 
        (error.response?.data?.errors && Array.isArray(error.response.data.errors) 
          ? error.response.data.errors.map(e => e.message || e.msg).join(", ")
          : null) ||
        error.message ||
        "Có lỗi xảy ra khi tạo phiếu nhập";
      alert(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirm = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xác nhận phiếu nhập này?")) return;
    try {
      await api.post(`/goods-receipts/${id}/confirm`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleComplete = async (id) => {
    if (
      !confirm(
        "Bạn có chắc chắn muốn hoàn thành phiếu nhập này? (Thủ kho thực hiện nhập kho)"
      )
    )
      return;
    try {
      await api.post(`/goods-receipts/${id}/complete`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/goods-receipts/${id}`);
      alert("Xóa phiếu nhập thành công!");
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      DRAFT: { label: "Nháp", color: "bg-gray-100 text-gray-800" },
      PENDING: {
        label: "Chờ xác nhận",
        color: "bg-yellow-100 text-yellow-800",
      },
      CONFIRMED: { label: "Đã xác nhận", color: "bg-blue-100 text-blue-800" },
      COMPLETED: { label: "Hoàn thành", color: "bg-green-100 text-green-800" },
      CANCELLED: { label: "Đã hủy", color: "bg-red-100 text-red-800" },
    };
    const statusInfo = statusMap[status] || {
      label: status,
      color: "bg-gray-100 text-gray-800",
    };
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}
      >
        {statusInfo.label}
      </span>
    );
  };

  const columns = [
    { header: "Số phiếu", accessor: "code" },
    {
      header: "Ngày nhập",
      accessor: "receiptDate",
      render: (value) =>
        value ? new Date(value).toLocaleDateString("vi-VN") : "-",
    },
    {
      header: "Kho",
      accessor: "warehouse",
      render: (value) => value?.name || "-",
    },
    {
      header: "Nguồn",
      accessor: "sourceType",
      render: (value) => (value === "SUPPLIER" ? "Nhà cung cấp" : "Phân xưởng"),
    },
    {
      header: "Trạng thái",
      accessor: "status",
      render: (value) => getStatusBadge(value),
    },
    {
      header: "Tổng tiền",
      accessor: "totalAmount",
      render: (value) => `${value?.toLocaleString() || 0} đ`,
    },
  ];

  const selectedWarehouse = warehouses.find(
    (w) => w._id === formData.warehouse
  );
  const isFinishedProductWarehouse = selectedWarehouse?.type === "THANH_PHAM";

  // Lọc sản phẩm theo kho đã chọn
  const filteredProducts = useMemo(() => {
    if (!formData.warehouse) {
      // Nếu chưa chọn kho, không hiển thị sản phẩm nào
      return [];
    }
    
    return products.filter((product) => {
      const productWarehouseId = 
        typeof product.warehouse === "object" 
          ? product.warehouse?._id || product.warehouse
          : product.warehouse;
      
      const selectedWarehouseId = formData.warehouse;
      
      // So sánh ID kho
      return productWarehouseId && productWarehouseId.toString() === selectedWarehouseId.toString();
    });
  }, [products, formData.warehouse]);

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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Phiếu nhập</h1>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tạo phiếu nhập
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={receipts}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenModal(row);
                }}
                className="text-blue-600 hover:text-blue-800"
                title="Xem/Sửa"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrintReceipt(row);
                }}
                className="text-orange-600 hover:text-orange-800"
                title="In phiếu"
              >
                <Printer className="w-4 h-4" />
              </button>
              {row.status === "DRAFT" || row.status === "PENDING" ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleConfirm(row._id);
                  }}
                  className="text-green-600 hover:text-green-800"
                  title="Xác nhận"
                >
                  <Check className="w-4 h-4" />
                </button>
              ) : null}
              {row.status === "CONFIRMED" ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleComplete(row._id);
                  }}
                  className="text-purple-600 hover:text-purple-800"
                  title="Hoàn thành (Thủ kho)"
                >
                  <Check className="w-4 h-4" />
                </button>
              ) : null}
              {(row.status === "DRAFT" || 
                (row.status === "COMPLETED" && user?.role === "ADMIN")) ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (row.status === "COMPLETED") {
                      if (!confirm(
                        "Bạn đang xóa phiếu nhập đã hoàn thành. Tồn kho sẽ được trả về tự động. Bạn có chắc chắn muốn xóa?"
                      )) {
                        return;
                      }
                    }
                    handleDelete(row._id);
                  }}
                  className="text-red-600 hover:text-red-800"
                  title={row.status === "COMPLETED" ? "Xóa (sẽ trả tồn kho về)" : "Xóa"}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              ) : null}
            </div>
          )}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingReceipt ? "Chỉnh sửa phiếu nhập" : "Tạo phiếu nhập mới"}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Số phiếu"
              name="code"
              value={formData.code}
              onChange={(e) =>
                setFormData({ ...formData, code: e.target.value.toUpperCase() })
              }
              placeholder="Để trống để tự động tạo"
              disabled={!!editingReceipt}
            />

            <Select
              label="Kho nhập"
              name="warehouse"
              value={formData.warehouse}
              onChange={(e) => {
                const newWarehouse = e.target.value;
                // Reset sản phẩm đã chọn khi thay đổi kho
                setSelectedProduct({ product: "", quantity: "", price: "" });
                setFormData({ ...formData, warehouse: newWarehouse });
              }}
              options={warehouses.map((w) => ({
                value: w._id,
                label: w.name,
              }))}
              error={errors.warehouse}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ngày nhập"
              type="date"
              name="receiptDate"
              value={formData.receiptDate}
              onChange={(e) =>
                setFormData({ ...formData, receiptDate: e.target.value })
              }
              error={errors.receiptDate}
              required
            />

            <Select
              label="Nguồn nhập"
              name="sourceType"
              value={formData.sourceType}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  sourceType: e.target.value,
                  supplier:
                    e.target.value === "SUPPLIER" ? formData.supplier : "",
                  workshop:
                    e.target.value === "WORKSHOP" ? formData.workshop : "",
                })
              }
              options={[
                { value: "SUPPLIER", label: "Nhà cung cấp" },
                { value: "WORKSHOP", label: "Phân xưởng" },
              ]}
              error={errors.sourceType}
              required
            />
          </div>

          {formData.sourceType === "SUPPLIER" ? (
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Nhà cung cấp"
                name="supplier"
                value={formData.supplier}
                onChange={(e) =>
                  setFormData({ ...formData, supplier: e.target.value })
                }
                options={suppliers.map((s) => ({
                  value: s._id,
                  label: s.name,
                }))}
                error={errors.supplier}
                required
              />

              <Select
                label="Đơn đặt hàng"
                name="purchaseOrder"
                value={formData.purchaseOrder}
                onChange={(e) => {
                  const selectedOrderId = e.target.value;
                  const selectedOrder = purchaseOrders.find(
                    (o) => o._id === selectedOrderId
                  );

                  if (selectedOrder) {
                    // Cảnh báo nếu đã có sản phẩm trong form
                    if (formData.items.length > 0) {
                      if (
                        !confirm(
                          "Bạn đã có sản phẩm trong phiếu nhập. Chọn đơn đặt hàng sẽ thay thế danh sách sản phẩm hiện tại. Bạn có muốn tiếp tục?"
                        )
                      ) {
                        return; // Không làm gì nếu người dùng hủy
                      }
                    }

                    // Tự động điền thông tin từ đơn đặt hàng
                    setFormData({
                      ...formData,
                      purchaseOrder: selectedOrderId,
                      // Điền nhà cung cấp nếu là SUPPLIER
                      supplier:
                        selectedOrder.orderType === "SUPPLIER"
                          ? selectedOrder.supplier?._id ||
                            selectedOrder.supplier ||
                            ""
                          : formData.supplier,
                      // Điền kho nhập nếu chưa chọn
                      warehouse:
                        formData.warehouse ||
                        selectedOrder.warehouse?._id ||
                        selectedOrder.warehouse ||
                        "",
                      // Điền danh sách sản phẩm từ đơn đặt hàng
                      items: selectedOrder.items
                        ? selectedOrder.items.map((item) => ({
                            product: item.product?._id || item.product || "",
                            quantity: item.quantity || 0,
                            price: item.price || 0,
                            amount:
                              item.amount ||
                              (item.quantity || 0) * (item.price || 0),
                          }))
                        : formData.items,
                    });

                    // Thông báo thành công
                    if (selectedOrder.items && selectedOrder.items.length > 0) {
                      alert(
                        `Đã tự động điền ${selectedOrder.items.length} sản phẩm từ đơn đặt hàng ${selectedOrder.code}`
                      );
                    }
                  } else {
                    // Nếu bỏ chọn, giữ nguyên các trường khác
                    setFormData({
                      ...formData,
                      purchaseOrder: "",
                    });
                  }
                }}
                options={[
                  { value: "", label: "Chọn đơn đặt hàng (tùy chọn)" },
                  ...purchaseOrders
                    .filter(
                      (o) =>
                        !formData.warehouse ||
                        o.warehouse?._id === formData.warehouse ||
                        o.warehouse === formData.warehouse
                    )
                    .map((o) => ({
                      value: o._id,
                      label: `${o.code} - ${
                        o.orderDate
                          ? new Date(o.orderDate).toLocaleDateString("vi-VN")
                          : ""
                      } (${(o.totalAmount || 0).toLocaleString()} đ)`,
                    })),
                ]}
                placeholder="Chọn đơn đặt hàng (tùy chọn)"
              />
            </div>
          ) : (
            <div>
              <Select
                label="Phân xưởng"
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

              {/* Lệnh sản xuất cho kho thành phẩm nhập từ phân xưởng */}
              {isFinishedProductWarehouse && (
                <div className="mt-4">
                  <Select
                    label="Lệnh sản xuất"
                    name="productionOrder"
                    value={formData.productionOrder}
                    onChange={(e) => {
                      const selectedOrderId = e.target.value;
                      const selectedOrder = productionOrders.find(
                        (po) => po._id === selectedOrderId
                      );

                      if (selectedOrder) {
                        // Cảnh báo nếu đã có sản phẩm trong form
                        if (formData.items.length > 0) {
                          if (
                            !confirm(
                              "Bạn đã có sản phẩm trong phiếu nhập. Chọn lệnh sản xuất sẽ thay thế danh sách sản phẩm hiện tại. Bạn có muốn tiếp tục?"
                            )
                          ) {
                            return; // Không làm gì nếu người dùng hủy
                          }
                        }

                        // Tự động điền thông tin từ lệnh sản xuất
                        setFormData({
                          ...formData,
                          productionOrder: selectedOrderId,
                          // Điền phân xưởng từ lệnh sản xuất
                          workshop: selectedOrder.workshop?._id || selectedOrder.workshop || formData.workshop,
                          // Điền danh sách thành phẩm từ lệnh sản xuất
                          items: selectedOrder.finishedProducts
                            ? selectedOrder.finishedProducts.map((item) => ({
                                product:
                                  item.product?._id || item.product || "",
                                quantity: item.quantity || 0,
                                price: item.price || 0,
                                amount:
                                  item.amount ||
                                  (item.quantity || 0) * (item.price || 0),
                                note: item.note || "",
                              }))
                            : formData.items,
                        });

                        // Thông báo
                        if (
                          selectedOrder.finishedProducts &&
                          selectedOrder.finishedProducts.length > 0
                        ) {
                          alert(
                            `Đã tự động điền ${selectedOrder.finishedProducts.length} thành phẩm từ lệnh sản xuất ${selectedOrder.code}`
                          );
                        } else {
                          alert(
                            `Đã chọn lệnh sản xuất ${selectedOrder.code}. Lệnh sản xuất này chưa có danh sách thành phẩm.`
                          );
                        }
                      } else {
                        // Nếu bỏ chọn, giữ nguyên các trường khác
                        setFormData({
                          ...formData,
                          productionOrder: "",
                        });
                      }
                    }}
                    options={[
                      { value: "", label: "Chọn lệnh sản xuất (tùy chọn)" },
                      ...productionOrders
                        .filter((po) => {
                          // Chỉ hiển thị lệnh sản xuất đã duyệt và có thể đã hoàn thành
                          return (
                            po.status === "APPROVED" ||
                            po.status === "COMPLETED"
                          );
                        })
                        .map((po) => ({
                          value: po._id,
                          label: `${po.code} - ${po.workshop} (${
                            po.orderDate
                              ? new Date(po.orderDate).toLocaleDateString(
                                  "vi-VN"
                                )
                              : ""
                          })`,
                        })),
                    ]}
                    placeholder="Chọn lệnh sản xuất (tùy chọn)"
                  />
                </div>
              )}

              {/* Kiểm tra nhà máy cho kho thành phẩm */}
              {isFinishedProductWarehouse && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="checkbox"
                      id="factoryInspection"
                      checked={formData.factoryInspection}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          factoryInspection: e.target.checked,
                        })
                      }
                      className="w-4 h-4"
                    />
                    <label
                      htmlFor="factoryInspection"
                      className="text-sm font-medium"
                    >
                      Đã kiểm tra nhà máy (Thủ tục nội bộ)
                    </label>
                  </div>
                  {formData.factoryInspection && (
                    <div className="grid grid-cols-2 gap-4 mt-2">
                      <Input
                        label="Người kiểm tra nhà máy"
                        name="factoryInspector"
                        value={formData.factoryInspector}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            factoryInspector: e.target.value,
                          })
                        }
                        error={errors.factoryInspector}
                        required={formData.factoryInspection}
                      />
                      <Input
                        label="Ngày kiểm tra"
                        type="date"
                        name="factoryInspectionDate"
                        value={formData.factoryInspectionDate}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            factoryInspectionDate: e.target.value,
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Họ tên người giao"
              name="deliveryPerson"
              value={formData.deliveryPerson}
              onChange={(e) =>
                setFormData({ ...formData, deliveryPerson: e.target.value })
              }
              error={errors.deliveryPerson}
              required
            />

            <Input
              label="Đơn vị giao"
              name="deliveryUnit"
              value={formData.deliveryUnit}
              onChange={(e) =>
                setFormData({ ...formData, deliveryUnit: e.target.value })
              }
            />

            <Input
              label="Số hợp đồng"
              name="contractNumber"
              value={formData.contractNumber}
              onChange={(e) =>
                setFormData({ ...formData, contractNumber: e.target.value })
              }
            />
          </div>

          {/* Danh sách sản phẩm */}
          <div className="border-t pt-4">
            <h3 className="text-lg font-semibold mb-4">Danh sách sản phẩm</h3>
            {errors.items && (
              <p className="text-sm text-red-600 mb-2">{errors.items}</p>
            )}

            <div className="grid grid-cols-4 gap-4 mb-4">
              <Select
                label="Sản phẩm"
                name="product"
                value={selectedProduct.product}
                onChange={(e) => {
                  const productId = e.target.value;
                  const selectedProd = filteredProducts.find((p) => p._id === productId);
                  setSelectedProduct({
                    ...selectedProduct,
                    product: productId,
                    price: selectedProd?.price || "",
                  });
                }}
                options={[
                  { value: "", label: formData.warehouse ? "Chọn sản phẩm" : "Vui lòng chọn kho trước" },
                  ...filteredProducts.map((p) => ({
                    value: p._id,
                    label: `${p.code} - ${p.name}`,
                  })),
                ]}
                placeholder={formData.warehouse ? "Chọn sản phẩm" : "Vui lòng chọn kho trước"}
                disabled={!formData.warehouse}
              />
              <Input
                label="Số lượng"
                type="number"
                name="quantity"
                value={selectedProduct.quantity}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    quantity: e.target.value,
                  })
                }
                min="1"
                placeholder="Số lượng"
              />
              <Input
                label="Đơn giá"
                type="number"
                name="price"
                value={selectedProduct.price}
                onChange={(e) =>
                  setSelectedProduct({
                    ...selectedProduct,
                    price: e.target.value,
                  })
                }
                min="0"
                placeholder="Tự động từ sản phẩm"
              />
              <div className="flex items-end">
                <Button
                  type="button"
                  onClick={handleAddItem}
                  className="w-full"
                >
                  Thêm
                </Button>
      </div>
            </div>

            {formData.items.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left">Sản phẩm</th>
                      <th className="px-4 py-2 text-right">Số lượng</th>
                      <th className="px-4 py-2 text-right">Đơn giá</th>
                      <th className="px-4 py-2 text-right">Thành tiền</th>
                      <th className="px-4 py-2 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.items.map((item, index) => {
                      const product = products.find(
                        (p) => p._id === item.product
                      );
                      return (
                        <tr key={index} className="border-b">
                          <td className="px-4 py-2">
                            {product
                              ? `${product.code} - ${product.name}`
                              : "-"}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {item.quantity?.toLocaleString()}
                          </td>
                          <td className="px-4 py-2 text-right">
                            {item.price?.toLocaleString()} đ
                          </td>
                          <td className="px-4 py-2 text-right font-semibold">
                            {item.amount?.toLocaleString()} đ
                          </td>
                          <td className="px-4 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(index)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-gray-50 font-bold">
                    <tr>
                      <td colSpan="3" className="px-4 py-2 text-right">
                        Tổng tiền:
                      </td>
                      <td className="px-4 py-2 text-right">
                        {calculateTotal().toLocaleString()} đ
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Trạng thái"
              name="status"
              value={formData.status}
              onChange={(e) =>
                setFormData({ ...formData, status: e.target.value })
              }
              options={[
                { value: "DRAFT", label: "Nháp" },
                { value: "PENDING", label: "Chờ xác nhận" },
                { value: "CONFIRMED", label: "Đã xác nhận" },
                { value: "COMPLETED", label: "Hoàn thành" },
                { value: "CANCELLED", label: "Đã hủy" },
              ]}
            />
          </div>

          <Input
            label="Ghi chú"
            name="note"
            value={formData.note}
            onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            type="textarea"
            rows="3"
          />

          <div className="flex justify-end gap-3 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleCloseModal}
              disabled={submitting}
            >
              Hủy
            </Button>
            <Button 
              type="submit" 
              variant="primary"
              disabled={submitting}
            >
              {submitting 
                ? "Đang xử lý..." 
                : editingReceipt 
                  ? "Cập nhật" 
                  : "Tạo phiếu"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Print Receipt Modal */}
      {printingReceipt && (
        <PrintReceipt
          receipt={printingReceipt}
          onClose={() => setPrintingReceipt(null)}
        />
      )}
    </div>
  );
}
