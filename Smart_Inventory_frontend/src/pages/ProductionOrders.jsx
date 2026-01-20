import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { getFilteredWarehouses } from "../utils/warehouseFilter";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2, X, CheckCircle, Eye, ChevronDown, ChevronUp } from "lucide-react";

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
  const [allWarehouses, setAllWarehouses] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [orderMaterials, setOrderMaterials] = useState({});
  const [loadingMaterials, setLoadingMaterials] = useState(false);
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
    status: "APPROVED", // Mặc định APPROVED vì do ADMIN/DIRECTOR tạo
    confirmedForFinishedProductInput: false,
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
      setAllWarehouses(allWarehouses);
      // Filter warehouses theo quyền người dùng
      const filtered = getFilteredWarehouses(allWarehouses, user);
      setWarehouses(filtered);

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
      
      // Xử lý finishedProducts an toàn
      let finishedProductsArray = [];
      if (order.finishedProducts) {
        if (Array.isArray(order.finishedProducts)) {
          finishedProductsArray = order.finishedProducts;
        } else if (typeof order.finishedProducts === 'string') {
          try {
            finishedProductsArray = JSON.parse(order.finishedProducts);
          } catch (e) {
            console.error("Error parsing finishedProducts:", e);
            finishedProductsArray = [];
          }
        }
      }
      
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
        finishedProducts: Array.isArray(finishedProductsArray)
          ? finishedProductsArray.map((item) => ({
              product: item.product?._id || item.product?.id || item.product || "",
              quantity: item.quantity || 0,
              price: item.price || 0,
              amount: item.amount || 0,
              note: item.note || "",
            }))
          : [],
        status: order.status || "APPROVED", // Mặc định APPROVED
        confirmedForFinishedProductInput: order.confirmedForFinishedProductInput || false,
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
        status: "APPROVED", // Mặc định APPROVED vì do ADMIN/DIRECTOR tạo
        confirmedForFinishedProductInput: false,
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
      const selectedProduct = products.find(
        (p) => String(p._id ?? p.id) === String(value)
      );
      if (selectedProduct && selectedProduct.price != null) {
        newProducts[index].price = Number(selectedProduct.price) || 0;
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

    // Không yêu cầu kho xuất nguyên liệu vì có thể xuất từ nhiều kho
    // if (!formData.warehouse) {
    //   newErrors.warehouse = "Kho xuất nguyên liệu là bắt buộc";
    // }

    if (!formData.workshop || formData.workshop === "") {
      newErrors.workshop = "Vui lòng chọn phân xưởng/đơn vị sản xuất";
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
        // Không gửi warehouse vì có thể xuất từ nhiều kho
        // warehouse: formData.warehouse,
        workshop: formData.workshop,
        receiver: formData.receiver.trim(),
        receiverPhone: formData.receiverPhone?.trim() || undefined,
        orderDate: formData.orderDate,
        expectedDate: formData.expectedDate,
        finishedProducts: formData.finishedProducts.map((item) => ({
          product: item.product,
          quantity: Number(item.quantity),
          price: Number(item.price),
          amount: Number(item.amount),
          note: item.note?.trim() || undefined,
        })),
        note: formData.note?.trim() || undefined,
      };

      // Chỉ Admin và Ban giám đốc mới được gửi status và confirmedForFinishedProductInput
      if (user?.role === "ADMIN" || user?.role === "DIRECTOR") {
        payload.status = formData.status;
        payload.confirmedForFinishedProductInput = formData.confirmedForFinishedProductInput;
      } else {
        // Không gửi status vì backend sẽ tự động set là APPROVED
        // status: formData.status,
      }

      if (editingOrder) {
        // Cảnh báo Admin và Ban giám đốc nếu chỉnh sửa lệnh đã được duyệt/hoàn thành
        if (
          (editingOrder.status === "APPROVED" ||
            editingOrder.status === "IN_PROGRESS" ||
            editingOrder.status === "COMPLETED") &&
          (user?.role === "ADMIN" || user?.role === "DIRECTOR")
        ) {
          if (
            !confirm(
              "Bạn đang chỉnh sửa lệnh sản xuất đã được duyệt/hoàn thành. Bạn có muốn tiếp tục?"
            )
          ) {
            return;
          }
        }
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

  const handleConfirmForFinishedProductInput = async (id) => {
    if (
      !confirm(
        "Bạn có chắc chắn muốn xác nhận lệnh sản xuất này cho nhập kho thành phẩm?"
      )
    )
      return;

    try {
      await api.post(`/production-orders/${id}/confirm-finished-product-input`);
      alert("Xác nhận lệnh sản xuất cho nhập kho thành phẩm thành công");
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const getTotalAmount = () => {
    return formData.finishedProducts.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  const handleToggleMaterials = async (orderId) => {
    // Nếu đang mở, đóng lại
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }

    // Nếu đã có dữ liệu trong cache, chỉ cần mở
    if (orderMaterials[orderId]) {
      setExpandedOrderId(orderId);
      return;
    }

    // Fetch dữ liệu từ API
    try {
      setLoadingMaterials(true);
      setExpandedOrderId(orderId);
      
      const response = await api.get(`/production-orders/${orderId}/goods-issues`);
      // Backend trả về { order: {...}, goodsIssues: [...] }
      const issues = response.data?.data?.goodsIssues || response.data?.goodsIssues || [];
      
      // Lưu vào cache
      setOrderMaterials((prev) => ({
        ...prev,
        [orderId]: issues,
      }));
    } catch (error) {
      console.error("Error fetching materials:", error);
      alert(error.response?.data?.message || "Không thể tải chi tiết nguyên vật liệu");
      setExpandedOrderId(null);
    } finally {
      setLoadingMaterials(false);
    }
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
    // Không hiển thị kho xuất vì có thể xuất từ nhiều kho
    // {
    //   header: "Kho xuất",
    //   accessor: "warehouse",
    //   render: (value) => value?.name || "-",
    // },
    {
      header: "Phân xưởng",
      accessor: "workshop",
      render: (value) => {
        if (!value) return "-";
        // value có thể là object (khi populate) hoặc string (ID)
        if (typeof value === "object") {
          return value.name || value.code || "-";
        }
        return "-";
      },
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
    {
      header: "Xác nhận nhập kho",
      accessor: "confirmedForFinishedProductInput",
      render: (value, row) => {
        if (value) {
          return (
            <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">
              Đã xác nhận
            </span>
          );
        } else if (row.status === "APPROVED") {
          return (
            <span className="px-2 py-1 rounded text-xs bg-yellow-100 text-yellow-800">
              Chờ xác nhận
            </span>
          );
        }
        return (
          <span className="px-2 py-1 rounded text-xs bg-gray-100 text-gray-800">
            Chưa xác nhận
          </span>
        );
      },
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
  // Chỉ ADMIN và DIRECTOR mới được tạo lệnh sản xuất
  const canEdit = user?.role === "ADMIN" || user?.role === "DIRECTOR";
  
  // Kiểm tra quyền xác nhận cho nhập kho thành phẩm
  // ADMIN, DIRECTOR, hoặc MANAGER của kho thành phẩm
  const canConfirmForFinishedProduct =
    user?.role === "ADMIN" ||
    user?.role === "DIRECTOR" ||
    (user?.role === "MANAGER" &&
      user?.warehouse &&
      (typeof user.warehouse === "object"
        ? user.warehouse.type === "THANH_PHAM"
        : false)); // Nếu warehouse là object thì check type, nếu không thì cần fetch thêm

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
              {canConfirmForFinishedProduct &&
                row.status === "APPROVED" &&
                !row.confirmedForFinishedProductInput && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleConfirmForFinishedProductInput(row._id);
                    }}
                    className="text-blue-600 hover:text-blue-800"
                    title="Xác nhận cho nhập kho thành phẩm"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                )}
              {canEdit &&
                ((user?.role === "ADMIN" || user?.role === "DIRECTOR") ||
                  (row.status !== "APPROVED" &&
                    row.status !== "IN_PROGRESS" &&
                    row.status !== "COMPLETED")) && (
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
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleMaterials(row._id);
                }}
                className="text-purple-600 hover:text-purple-800"
                title="Xem chi tiết nguyên vật liệu"
              >
                {expandedOrderId === row._id ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          )}
        />
      </div>

      {/* Chi tiết nguyên vật liệu đã xuất */}
      {expandedOrderId && (
        <div className="mt-4 bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Chi tiết nguyên vật liệu đã xuất
            </h3>
            <button
              onClick={() => setExpandedOrderId(null)}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          {loadingMaterials ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              {!orderMaterials[expandedOrderId] || orderMaterials[expandedOrderId]?.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  Chưa có phiếu xuất nguyên vật liệu nào cho lệnh sản xuất này
                </p>
              ) : (
                <div className="space-y-4">
                  {orderMaterials[expandedOrderId]?.map((issue, idx) => (
                    <div key={idx} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="font-medium text-gray-900">
                            Phiếu xuất: {issue.code}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            Kho xuất: {issue.warehouse?.name || issue.warehouse?.code || "-"}
                          </p>
                          <p className="text-sm text-gray-600">
                            Ngày xuất: {issue.issueDate ? new Date(issue.issueDate).toLocaleDateString("vi-VN") : "-"}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            issue.status === "COMPLETED"
                              ? "bg-green-100 text-green-800"
                              : issue.status === "APPROVED"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {issue.status === "COMPLETED"
                            ? "Hoàn thành"
                            : issue.status === "APPROVED"
                            ? "Đã duyệt"
                            : issue.status}
                        </span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="px-3 py-2 text-left">Sản phẩm</th>
                              <th className="px-3 py-2 text-right">Số lượng</th>
                              <th className="px-3 py-2 text-right">Đơn giá</th>
                              <th className="px-3 py-2 text-right">Thành tiền</th>
                            </tr>
                          </thead>
                          <tbody>
                            {issue.items?.map((item, itemIdx) => (
                              <tr key={itemIdx} className="border-b">
                                <td className="px-3 py-2">
                                  {item.product?.code || "-"} - {item.product?.name || "-"}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  {item.quantity?.toLocaleString() || 0}
                                </td>
                                <td className="px-3 py-2 text-right">
                                  {item.price?.toLocaleString() || 0} đ
                                </td>
                                <td className="px-3 py-2 text-right font-medium">
                                  {item.amount?.toLocaleString() || 0} đ
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot className="bg-gray-50">
                            <tr>
                              <td colSpan={3} className="px-3 py-2 text-right font-semibold">
                                Tổng tiền:
                              </td>
                              <td className="px-3 py-2 text-right font-semibold">
                                {issue.totalAmount?.toLocaleString() || 0} đ
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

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

              {/* Không chọn kho xuất nguyên liệu vì có thể xuất từ nhiều kho */}
              {/* <Select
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
              /> */}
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
              {/* Không cần chọn trạng thái vì do ADMIN/DIRECTOR tạo nên tự động approved */}
              {/* <Select
                label="Trạng thái"
                name="status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                options={ORDER_STATUS}
              /> */}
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

          {/* Trạng thái và xác nhận nhập kho - chỉ Admin và Ban giám đốc mới thấy khi chỉnh sửa */}
          {(user?.role === "ADMIN" || user?.role === "DIRECTOR") && editingOrder && (
            <div className="grid grid-cols-2 gap-4 mt-4">
              <Select
                label="Trạng thái"
                name="status"
                value={formData.status}
                onChange={(e) =>
                  setFormData({ ...formData, status: e.target.value })
                }
                options={ORDER_STATUS.map((s) => ({
                  value: s.value,
                  label: s.label,
                }))}
              />
              <div className="flex items-center mt-6">
                <input
                  type="checkbox"
                  id="confirmedForFinishedProductInput"
                  checked={formData.confirmedForFinishedProductInput}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      confirmedForFinishedProductInput: e.target.checked,
                    })
                  }
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label
                  htmlFor="confirmedForFinishedProductInput"
                  className="ml-2 text-sm font-medium text-gray-700"
                >
                  Xác nhận cho nhập kho thành phẩm
                </label>
              </div>
            </div>
          )}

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
