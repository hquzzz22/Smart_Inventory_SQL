import { useState, useEffect, useMemo } from "react";

const useDebouncedValue = (value, delayMs = 400) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);

  return debounced;
};

import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { getFilteredWarehouses } from "../utils/warehouseFilter";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import Pagination from "../components/Pagination";
import { Plus, Edit, Trash2, Check, X, Eye, RefreshCw, Printer, Search } from "lucide-react";
import PrintIssue from "../components/PrintIssue";

export default function GoodsIssues() {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [allWarehouses, setAllWarehouses] = useState([]);
  const [agents, setAgents] = useState([]);
  const [products, setProducts] = useState([]);
  const [productionOrders, setProductionOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    warehouse: "",
    issueDate: new Date().toISOString().split("T")[0],
    issueType: "SALE",
    agent: "",
    productionOrder: "",
    salesOrder: "",
    salesOrderDate: "",
    receiver: "",
    receiverAddress: "",
    receiverPhone: "",
    contractNumber: "",
    items: [],
    discount: 0,
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [selectedProduct, setSelectedProduct] = useState({
    product: "",
    quantity: "",
    price: "",
  });
  const [printingIssue, setPrintingIssue] = useState(null);
  const [filters, setFilters] = useState({
    status: "",
    warehouse: "",
    issueType: "",
    fromDate: "",
    toDate: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 600);

  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const normalizeItems = (items) => {
    if (Array.isArray(items)) return items;
    if (typeof items === "string") {
      try {
        const parsed = JSON.parse(items);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };
  
  const handlePrintIssue = async (issue) => {
    try {
      // Fetch full issue data with populated product info
      const issueId = issue?.id ?? issue?._id;
      const response = await api.get(`/goods-issues/${issueId}`);
      setPrintingIssue(response.data?.data || issue);
    } catch (error) {
      console.error("Error fetching issue for print:", error);
      // Fallback to use issue data as is
      setPrintingIssue(issue);
    }
  };

  const searchKey = searchTerm === "" ? "" : String(debouncedSearchTerm || "").trim();

  useEffect(() => {
    fetchData();
  }, [currentPage, filters.status, filters.warehouse, filters.issueType, filters.fromDate, filters.toDate, searchKey]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const issuesParams = { page: currentPage, limit };
      if (searchKey !== "") issuesParams.search = searchKey;
      if (filters.status) issuesParams.status = filters.status;
      if (filters.warehouse) issuesParams.warehouse = filters.warehouse;
      if (filters.issueType) issuesParams.issueType = filters.issueType;
      if (filters.fromDate) issuesParams.fromDate = filters.fromDate;
      if (filters.toDate) issuesParams.toDate = filters.toDate;

      const [
        issuesRes,
        warehousesRes,
        agentsRes,
        productsRes,
        productionOrdersRes,
      ] = await Promise.all([
        api.get(`/goods-issues`, { params: issuesParams }),
        api.get("/warehouses"),
        api.get("/agents"),
        api.get("/products", { params: { limit: 1000 } }), // Lấy tất cả sản phẩm
        api.get("/production-orders?status=APPROVED"),
      ]);

      const issuesData = issuesRes.data?.data;
      const pageIssues = issuesData?.issues || issuesData || [];
      setIssues(pageIssues);
      setTotal(issuesData?.total || 0);
      setTotalPages(issuesData?.totalPages || 0);

      const warehousesData = warehousesRes.data?.data;
      const allWarehousesList = warehousesData?.warehouses || warehousesData || [];
      setAllWarehouses(allWarehousesList);
      // Filter warehouses theo quyền người dùng
      const filtered = getFilteredWarehouses(allWarehousesList, user);
      setWarehouses(filtered);

      const agentsData = agentsRes.data?.data;
      setAgents(agentsData?.agents || agentsData || []);

      const productsData = productsRes.data?.data;
      const allProducts = productsData?.products || productsData || [];
      setProducts(allProducts);

      const productionOrdersData = productionOrdersRes.data?.data;
      setProductionOrders(
        Array.isArray(productionOrdersData)
          ? productionOrdersData
          : productionOrdersData?.orders || []
      );
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (issue = null, defaultIssueType = null) => {
    if (issue) {
      setEditingIssue(issue);
      setFormData({
        code: issue.code || "",
        warehouse: issue.warehouse?.id || issue.warehouse?._id || issue.warehouse || "",
        issueDate: issue.issueDate
          ? new Date(issue.issueDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        issueType: issue.issueType || "SALE",
        agent: issue.agent?.id || issue.agent?._id || issue.agent || "",
        productionOrder:
          issue.productionOrder?.id || issue.productionOrder?._id || issue.productionOrder || "",
        salesOrder: issue.salesOrder || "",
        salesOrderDate: issue.salesOrderDate
          ? new Date(issue.salesOrderDate).toISOString().split("T")[0]
          : "",
        receiver: issue.receiver || "",
        receiverAddress: issue.receiverAddress || "",
        receiverPhone: issue.receiverPhone || "",
        contractNumber: issue.contractNumber || "",
        items: normalizeItems(issue.items),
        discount: issue.discount || 0,
        note: issue.note || "",
      });
    } else {
      setEditingIssue(null);
      // Xác định loại phiếu mặc định
      let initialIssueType = defaultIssueType;
      if (!initialIssueType) {
        // Nếu không chỉ định, dùng logic mặc định
        initialIssueType = user?.role === "SALES" ? "SALE" : "PRODUCTION";
      }
      
      // Lọc kho theo loại phiếu
      const availableWarehouses = initialIssueType === "SALE"
        ? warehouses.filter(w => w.type === "THANH_PHAM")
        : warehouses.filter(w => ["NGUYEN_LIEU", "NHIEN_LIEU", "PHU_TUNG"].includes(w.type));
      const autoWarehouse = availableWarehouses.length === 1 ? (availableWarehouses[0].id ?? availableWarehouses[0]._id) : "";
      
      setFormData({
        code: "",
        warehouse: autoWarehouse,
        issueDate: new Date().toISOString().split("T")[0],
        issueType: initialIssueType,
        agent: "",
        productionOrder: "",
        salesOrder: "",
        salesOrderDate: "",
        receiver: "",
        receiverAddress: "",
        receiverPhone: "",
        contractNumber: "",
        items: [],
        discount: 0,
        note: "",
      });
    }
    setErrors({});
    setSelectedProduct({ product: "", quantity: "", price: "" });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingIssue(null);
    setFormData({
      code: "",
      warehouse: "",
      issueDate: new Date().toISOString().split("T")[0],
      issueType: "SALE",
      agent: "",
      productionOrder: "",
      productionOrderDate: "",
      salesOrder: "",
      salesOrderDate: "",
      receiver: "",
      receiverAddress: "",
      receiverPhone: "",
      contractNumber: "",
      items: [],
      discount: 0,
      note: "",
    });
    setErrors({});
    setSelectedProduct({ product: "", quantity: "", price: "" });
  };

  const handleAddItem = async () => {
    if (
      !selectedProduct.product ||
      !selectedProduct.quantity ||
      !selectedProduct.price
    ) {
      alert("Vui lòng nhập đầy đủ thông tin sản phẩm");
      return;
    }

    if (!formData.warehouse) {
      alert("Vui lòng chọn kho xuất trước khi thêm sản phẩm");
      return;
    }

    const product = filteredProducts.find(
      (p) => String(p.id ?? p._id) === String(selectedProduct.product)
    );
    if (!product) return;

    const quantity = Number(selectedProduct.quantity);
    const price = Number(selectedProduct.price);
    const amount = quantity * price;

    // Kiểm tra tồn kho
    try {
      // Lấy lịch sử giao dịch để tính tồn kho hiện tại
      const historyRes = await api.get(
        `/inventory/cards/product/${selectedProduct.product}/warehouse/${formData.warehouse}/history`
      );
      
      const history = historyRes.data?.data?.history || historyRes.data?.data || [];
      // Lấy tồn kho hiện tại (balance của transaction mới nhất)
      let currentStock = 0;
      if (history.length > 0) {
        // Sắp xếp theo transactionDate giảm dần và lấy balance của transaction mới nhất
        const sortedHistory = [...history].sort(
          (a, b) =>
            new Date(b.transactionDate) - new Date(a.transactionDate)
        );
        currentStock = sortedHistory[0]?.balance || 0;
      }

      // Tính tổng số lượng đã thêm trong items hiện tại
      const totalQuantityInItems = formData.items.reduce((sum, item) => {
        if (item.product === selectedProduct.product) {
          return sum + (item.quantity || 0);
        }
        return sum;
      }, 0);

      // Kiểm tra tồn kho có đủ không
      if (currentStock < quantity + totalQuantityInItems) {
        alert(
          `Sản phẩm "${product.code} - ${product.name}" không đủ tồn kho!\n` +
            `Tồn kho hiện tại: ${currentStock.toLocaleString()}\n` +
            `Số lượng yêu cầu: ${(quantity + totalQuantityInItems).toLocaleString()}\n` +
            `Vui lòng kiểm tra lại số lượng.`
        );
        return;
      }
    } catch (error) {
      console.error("Error checking stock:", error);
      // Nếu không lấy được tồn kho, vẫn cho phép thêm nhưng cảnh báo
      if (
        !confirm(
          "Không thể kiểm tra tồn kho. Bạn có chắc chắn muốn thêm sản phẩm này?"
        )
      ) {
        return;
      }
    }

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

  // Lọc sản phẩm theo kho đã chọn và loại phiếu xuất
  const filteredProducts = useMemo(() => {
    // Nếu chưa chọn kho, không hiển thị sản phẩm nào
    if (!formData.warehouse) {
      return [];
    }

    let filtered = products.filter((p) => {
      // Lọc theo kho: chỉ hiển thị sản phẩm thuộc kho đã chọn
      const productWarehouseId = 
        typeof p.warehouse === "object" 
          ? p.warehouse?.id ?? p.warehouse?._id ?? p.warehouse
          : p.warehouse;
      
      const selectedWarehouseId = formData.warehouse;
      
      // So sánh ID kho
      if (!productWarehouseId || productWarehouseId.toString() !== selectedWarehouseId.toString()) {
        return false;
      }

      // Nếu là phiếu xuất bán hàng, chỉ hiển thị sản phẩm thành phẩm
      if (formData.issueType === "SALE") {
        const productWarehouse = p.warehouse;
        if (typeof productWarehouse === "object") {
          return productWarehouse?.type === "THANH_PHAM";
        }
        // Nếu warehouse là string (ID), cần kiểm tra từ allWarehouses
        const selectedWarehouse = allWarehouses.find(
          (w) => String(w.id ?? w._id) === String(formData.warehouse)
        );
        return selectedWarehouse?.type === "THANH_PHAM";
      }

      // Phiếu xuất sản xuất: hiển thị tất cả sản phẩm thuộc kho đã chọn
      return true;
    });

    return filtered;
  }, [products, formData.issueType, formData.warehouse, allWarehouses]);

  const handleRemoveItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotal = () => {
    return formData.items.reduce((sum, item) => sum + (item.amount || 0), 0);
  };

  const calculateDiscountAmount = () => {
    return calculateTotal() * ((formData.discount || 0) / 100);
  };

  const calculateFinalAmount = () => {
    return calculateTotal() - calculateDiscountAmount();
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.warehouse) newErrors.warehouse = "Vui lòng chọn kho";
    if (!formData.issueDate) newErrors.issueDate = "Vui lòng chọn ngày xuất";
    if (!formData.issueType) newErrors.issueType = "Vui lòng chọn loại xuất";
    if (!formData.receiver) {
      newErrors.receiver = "Vui lòng nhập họ tên người nhận";
    }
    if (!Array.isArray(formData.items) || formData.items.length === 0) {
      newErrors.items = "Vui lòng thêm ít nhất một sản phẩm";
    }

    // Kiểm tra theo loại kho và loại phiếu xuất
    if (formData.warehouse) {
      const warehouse = warehouses.find((w) => String(w.id ?? w._id) === String(formData.warehouse));
      if (warehouse) {
        if (formData.issueType === "SALE") {
          // Phiếu bán hàng chỉ từ kho thành phẩm
          if (warehouse.type !== "THANH_PHAM") {
            newErrors.warehouse = "Phiếu xuất bán hàng chỉ được tạo từ kho thành phẩm";
          }
          if (warehouse.type === "THANH_PHAM" && !formData.salesOrder) {
            newErrors.salesOrder =
              "Kho thành phẩm xuất bán hàng phải có lệnh từ phòng kinh doanh";
          }
        } else if (formData.issueType === "PRODUCTION") {
          // Phiếu sản xuất chỉ từ kho nguyên liệu, nhiên liệu, phụ tùng
          if (!["NGUYEN_LIEU", "NHIEN_LIEU", "PHU_TUNG"].includes(warehouse.type)) {
            newErrors.warehouse = "Phiếu xuất sản xuất chỉ được tạo từ kho nguyên liệu, nhiên liệu hoặc phụ tùng";
          }
          // Kho nguyên liệu/nhiên liệu/phụ tùng xuất theo lệnh sản xuất ban giám đốc
          if (
            ["NGUYEN_LIEU", "NHIEN_LIEU", "PHU_TUNG"].includes(warehouse.type) &&
            !formData.productionOrder
          ) {
            newErrors.productionOrder =
              "Kho nguyên liệu/nhiên liệu/phụ tùng xuất sản xuất phải có lệnh sản xuất từ ban giám đốc";
          }
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      const payload = {
        // Map frontend fields -> backend sequelize fields
        warehouseId: formData.warehouse || null,
        agentId: formData.agent || null,
        productionOrderId: formData.productionOrder || null,
        ...formData,
        totalAmount: calculateTotal(),
        discountAmount: calculateDiscountAmount(),
        finalAmount: calculateFinalAmount(),
      };
      
      // Remove frontend-only / old field names (backend expects *Id)
      delete payload.warehouse;
      delete payload.agent;
      delete payload.productionOrder;

      // Xóa các trường không cần thiết
      if (formData.issueType === "SALE") {
        delete payload.productionOrderId;
        // SALES tạo phiếu bán hàng tự động set status PENDING để chờ duyệt
        // Các role khác tạo SALE vẫn giữ nguyên (có thể là DRAFT hoặc tự set)
        if (!editingIssue && user?.role === "SALES") {
          payload.status = "PENDING";
        }
      } else {
        delete payload.agentId;
        delete payload.salesOrder;
        delete payload.salesOrderDate;
        // PRODUCTION vẫn giữ nguyên logic cũ, không cần duyệt
      }

      if (editingIssue) {
        const editingId = editingIssue?.id ?? editingIssue?._id;
        await api.put(`/goods-issues/${editingId}`, payload);
      } else {
        await api.post("/goods-issues", payload);
      }

      handleCloseModal();
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleApprove = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn duyệt phiếu xuất này?")) return;
    try {
      await api.post(`/goods-issues/${id}/approve`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleComplete = async (id) => {
    if (
      !confirm(
        "Bạn có chắc chắn muốn hoàn thành phiếu xuất này? (Thủ kho thực hiện xuất kho)"
      )
    )
      return;
    try {
      await api.post(`/goods-issues/${id}/complete`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa phiếu xuất này?")) return;
    try {
      await api.delete(`/goods-issues/${id}`);
      // Force refresh bằng cách set loading và fetch lại
      setLoading(true);
      await fetchData();
      alert("Xóa phiếu xuất thành công!");
    } catch (error) {
      alert(error.response?.data?.message || "Có lỗi xảy ra");
      setLoading(false);
    }
  };

  // Kiểm tra xem user có quyền tạo phiếu xuất không
  // SALES, ADMIN, DIRECTOR được tạo phiếu bán hàng (SALE)
  // Tất cả role (trừ SALES) được tạo phiếu sản xuất (PRODUCTION)
  const canCreateSaleIssue = () => {
    return ["SALES", "ADMIN", "DIRECTOR"].includes(user?.role);
  };
  
  const canCreateProductionIssue = () => {
    return user?.role !== "SALES";
  };

  // Kiểm tra xem user có quyền duyệt phiếu xuất không
  const canApproveIssue = (issue) => {
    // Chỉ MANAGER của kho thành phẩm mới được duyệt phiếu xuất loại SALE
    if (user?.role === "MANAGER") {
      const userWarehouseId = 
        typeof user.warehouse === "string" 
          ? user.warehouse 
          : user.warehouse?._id || user.warehouse;
      const issueWarehouseId = 
        typeof issue.warehouse === "string"
          ? issue.warehouse
          : issue.warehouse?._id || issue.warehouse;
      
      // Đảm bảo chỉ duyệt phiếu của kho mình quản lý
      if (issueWarehouseId !== userWarehouseId) {
        return false;
      }
      
      // Kiểm tra xem kho của user có phải kho thành phẩm không
      const userWarehouse = warehouses.find(w => String(w.id ?? w._id) === String(userWarehouseId));
      if (userWarehouse?.type === "THANH_PHAM" && 
          issue.issueType === "SALE" && 
          issue.status === "PENDING") {
        return true;
      }
    }
    // ADMIN và DIRECTOR có quyền duyệt tất cả phiếu (cả SALE và PRODUCTION)
    if (user?.role === "ADMIN" || user?.role === "DIRECTOR") {
      return issue.status === "PENDING" || issue.status === "DRAFT";
    }
    
    return false;
  };

  const pagedIssues = useMemo(() => issues, [issues]);

  const getStatusBadge = (status) => {
    const statusMap = {
      DRAFT: { label: "Nháp", color: "bg-gray-100 text-gray-800" },
      PENDING: { label: "Chờ duyệt", color: "bg-yellow-100 text-yellow-800" },
      APPROVED: { label: "Đã duyệt", color: "bg-blue-100 text-blue-800" },
      IN_PROGRESS: {
        label: "Đang xuất",
        color: "bg-indigo-100 text-indigo-800",
      },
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
      header: "Ngày xuất",
      accessor: "issueDate",
      render: (value) =>
        value ? new Date(value).toLocaleDateString("vi-VN") : "-",
    },
    {
      header: "Kho",
      accessor: "warehouse",
      render: (value) => value?.name || "-",
    },
    {
      header: "Loại xuất",
      accessor: "issueType",
      render: (value) => (value === "SALE" ? "Bán hàng" : "Sản xuất"),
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
    (w) => String(w.id ?? w._id) === String(formData.warehouse)
  );
  const isFinishedProductWarehouse = selectedWarehouse?.type === "THANH_PHAM";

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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Phiếu xuất</h1>
        <div className="flex gap-2">
          <Button
            onClick={() => {
              setLoading(true);
              fetchData();
            }}
            variant="outline"
            className="flex items-center gap-2"
            title="Làm mới dữ liệu"
          >
            <RefreshCw className="w-4 h-4" />
            Làm mới
          </Button>
          {canCreateSaleIssue() && (
            <Button
              onClick={() => handleOpenModal(null, "SALE")}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Tạo phiếu bán hàng
            </Button>
          )}
          {canCreateProductionIssue() && (
            <Button
              onClick={() => handleOpenModal(null, "PRODUCTION")}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Tạo phiếu xuất sản xuất
            </Button>
          )}
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tìm kiếm mã phiếu
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                name="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Nhập mã phiếu..."
                className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <Select
              label="Lọc theo trạng thái"
              name="status"
              value={filters.status}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, status: e.target.value }));
                setCurrentPage(1);
              }}
              options={[
                { value: "", label: "Chọn..." },
                { value: "DRAFT", label: "Nháp" },
                { value: "PENDING", label: "Chờ duyệt" },
                { value: "APPROVED", label: "Đã duyệt" },
                { value: "IN_PROGRESS", label: "Đang xuất" },
                { value: "COMPLETED", label: "Hoàn thành" },
                { value: "CANCELLED", label: "Đã hủy" },
              ]}
            />
          </div>

          <div>
            <Select
              label="Lọc theo kho"
              name="warehouse"
              value={filters.warehouse}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, warehouse: e.target.value }));
                setCurrentPage(1);
              }}
              options={[
                { value: "", label: "Chọn..." },
                ...warehouses.map((w) => ({
                  value: String(w.id ?? w._id),
                  label: w.name,
                })),
              ]}
            />
          </div>

          <div>
            <Select
              label="Lọc theo loại xuất"
              name="issueType"
              value={filters.issueType}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, issueType: e.target.value }));
                setCurrentPage(1);
              }}
              options={[
                { value: "", label: "Chọn..." },
                { value: "SALE", label: "Bán hàng" },
                { value: "PRODUCTION", label: "Sản xuất" },
              ]}
            />
          </div>

          <div>
            <Input
              label="Từ ngày"
              type="date"
              name="fromDate"
              value={filters.fromDate}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, fromDate: e.target.value }));
                setCurrentPage(1);
              }}
            />
          </div>

          <div>
            <Input
              label="Đến ngày"
              type="date"
              name="toDate"
              value={filters.toDate}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, toDate: e.target.value }));
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <Button
            variant="outline"
            type="button"
            onClick={() => {
              setFilters({
                status: "",
                warehouse: "",
                issueType: "",
                fromDate: "",
                toDate: "",
              });
              setSearchTerm("");
              setCurrentPage(1);
            }}
          >
            Xóa lọc
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={pagedIssues}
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
                  handlePrintIssue(row);
                }}
                className="text-orange-600 hover:text-orange-800"
                title="In phiếu"
              >
                <Printer className="w-4 h-4" />
              </button>
              {canApproveIssue(row) && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApprove(row.id ?? row._id);
                  }}
                  className="text-green-600 hover:text-green-800"
                  title="Duyệt phiếu xuất"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
              {(row.status === "APPROVED" || row.status === "IN_PROGRESS") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleComplete(row.id ?? row._id);
                  }}
                  className="text-purple-600 hover:text-purple-800"
                  title="Hoàn thành (Thủ kho)"
                >
                  <Check className="w-4 h-4" />
                </button>
              )}
              {(row.status === "DRAFT" || 
                (row.status === "COMPLETED" && user?.role === "ADMIN")) ? (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (row.status === "COMPLETED") {
                      if (!confirm(
                        "Bạn đang xóa phiếu xuất đã hoàn thành. Tồn kho sẽ được trả về tự động. Bạn có chắc chắn muốn xóa?"
                      )) {
                        return;
                      }
                    }
                    handleDelete(row.id ?? row._id);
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
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={setCurrentPage}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingIssue ? "Chỉnh sửa phiếu xuất" : "Tạo phiếu xuất mới"}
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
              disabled={!!editingIssue}
            />

            <Select
              label="Kho xuất"
              name="warehouse"
              value={formData.warehouse}
              onChange={(e) => {
                const newWarehouse = e.target.value;
                // Reset sản phẩm đã chọn khi thay đổi kho
                setSelectedProduct({ product: "", quantity: "", price: "" });
                setFormData({ ...formData, warehouse: newWarehouse });
              }}
              options={
                // SALES chỉ chọn được kho thành phẩm (vì chỉ tạo phiếu bán hàng)
                // Phiếu xuất sản xuất chỉ chọn được kho nguyên liệu, nhiên liệu, phụ tùng
                formData.issueType === "SALE"
                  ? warehouses.filter(w => w.type === "THANH_PHAM").map((w) => ({
                      value: w.id ?? w._id,
                      label: w.name,
                    }))
                  : warehouses.filter(w => ["NGUYEN_LIEU", "NHIEN_LIEU", "PHU_TUNG"].includes(w.type)).map((w) => ({
                      value: w.id ?? w._id,
                      label: w.name,
                    }))
              }
              error={errors.warehouse}
              required
              disabled={
                (formData.issueType === "SALE" && 
                 warehouses.filter(w => w.type === "THANH_PHAM").length === 1 && 
                 !editingIssue) ||
                (formData.issueType === "PRODUCTION" && 
                 warehouses.filter(w => ["NGUYEN_LIEU", "NHIEN_LIEU", "PHU_TUNG"].includes(w.type)).length === 1 && 
                 !editingIssue)
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Ngày xuất"
              type="date"
              name="issueDate"
              value={formData.issueDate}
              onChange={(e) =>
                setFormData({ ...formData, issueDate: e.target.value })
              }
              error={errors.issueDate}
              required
            />

            <Select
              label="Loại xuất"
              name="issueType"
              value={formData.issueType}
              onChange={(e) => {
                const newIssueType = e.target.value;
                // Reset sản phẩm đã chọn khi thay đổi loại xuất
                setSelectedProduct({ product: "", quantity: "", price: "" });
                setFormData({
                  ...formData,
                  issueType: newIssueType,
                  agent: newIssueType === "SALE" ? formData.agent : "",
                  productionOrder:
                    newIssueType === "PRODUCTION"
                      ? formData.productionOrder
                      : "",
                  contractNumber: newIssueType === "SALE" ? formData.contractNumber : "",
                  warehouse: "", // Reset kho để người dùng chọn lại theo loại phiếu
                });
              }}
              options={(() => {
                const options = [];
                if (canCreateSaleIssue()) {
                  options.push({ value: "SALE", label: "Bán hàng" });
                }
                if (canCreateProductionIssue()) {
                  options.push({ value: "PRODUCTION", label: "Sản xuất" });
                }
                return options;
              })()}
              error={errors.issueType}
              required
              disabled={!!editingIssue} // Disable khi đang edit
            />
          </div>

          {formData.issueType === "SALE" ? (
            <div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Select
                  label="Đại lý"
                  name="agent"
                  value={formData.agent}
                  onChange={(e) => {
                    const selectedAgent = agents.find(
                      (a) => String(a.id ?? a._id) === String(e.target.value)
                    );
                    setFormData({ 
                      ...formData, 
                      agent: e.target.value,
                      contractNumber: selectedAgent?.contractNumber || formData.contractNumber
                    });
                  }}
                  options={agents.map((a) => ({
                    value: a.id ?? a._id,
                    label: a.name,
                  }))}
                  placeholder="Chọn đại lý (tùy chọn)"
                />

                {isFinishedProductWarehouse && (
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="Số lệnh bán hàng"
                      name="salesOrder"
                      value={formData.salesOrder}
                      onChange={(e) =>
                        setFormData({ ...formData, salesOrder: e.target.value })
                      }
                      error={errors.salesOrder}
                      required={isFinishedProductWarehouse}
                      placeholder="Lệnh từ phòng kinh doanh"
                    />
                    <Input
                      label="Ngày lệnh"
                      type="date"
                      name="salesOrderDate"
                      value={formData.salesOrderDate}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          salesOrderDate: e.target.value,
                        })
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-4">
                <Select
                  label="Lệnh sản xuất"
                  name="productionOrder"
                  value={formData.productionOrder}
                  onChange={(e) => {
                    const selectedOrder = productionOrders.find(
                      (po) => String(po.id ?? po._id) === String(e.target.value)
                    );
                    if (selectedOrder) {
                      // Lệnh sản xuất không còn warehouse nữa, không tự động set warehouse
                      setFormData({
                        ...formData,
                        productionOrder: e.target.value,
                        receiver: selectedOrder.receiver || formData.receiver,
                        receiverAddress:
                          selectedOrder.workshop?.address ||
                          selectedOrder.workshopAddress ||
                          formData.receiverAddress,
                        receiverPhone:
                          selectedOrder.receiverPhone ||
                          formData.receiverPhone,
                        // Không tự động điền items vì lệnh sản xuất chỉ có thành phẩm
                        // Người dùng sẽ tự chọn nguyên liệu cần xuất
                      });
                    } else {
                      setFormData({
                        ...formData,
                        productionOrder: e.target.value,
                      });
                    }
                  }}
                  options={[
                    { value: "", label: "Chọn lệnh sản xuất" },
                    ...productionOrders
                      .map((po) => ({
                        value: po.id ?? po._id,
                        label: `${po.code} - ${po.workshop?.name || po.workshop || "N/A"} (${
                          po.orderDate
                            ? new Date(po.orderDate).toLocaleDateString(
                                "vi-VN"
                              )
                            : ""
                        })`,
                      })),
                  ]}
                  error={errors.productionOrder}
                  required={formData.issueType === "PRODUCTION"}
                />
                {formData.productionOrder && (
                  <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                    <p className="text-gray-600">
                      <strong>Phân xưởng:</strong>{" "}
                      {
                        productionOrders.find(
                          (po) => String(po.id ?? po._id) === String(formData.productionOrder)
                        )?.workshop?.name ||
                        productionOrders.find(
                          (po) => String(po.id ?? po._id) === String(formData.productionOrder)
                        )?.workshop ||
                        "N/A"
                      }
                    </p>
                    <p className="text-gray-600">
                      <strong>Người nhận:</strong>{" "}
                      {
                        productionOrders.find(
                          (po) => String(po.id ?? po._id) === String(formData.productionOrder)
                        )?.receiver
                      }
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <Input
              label="Họ tên người nhận"
              name="receiver"
              value={formData.receiver}
              onChange={(e) =>
                setFormData({ ...formData, receiver: e.target.value })
              }
              error={errors.receiver}
              required
            />

            <Input
              label="Địa chỉ"
              name="receiverAddress"
              value={formData.receiverAddress}
              onChange={(e) =>
                setFormData({ ...formData, receiverAddress: e.target.value })
              }
            />

            <Input
              label="Số điện thoại"
              name="receiverPhone"
              value={formData.receiverPhone}
              onChange={(e) =>
                setFormData({ ...formData, receiverPhone: e.target.value })
              }
            />
          </div>

          {formData.issueType === "SALE" && (
            <Input
              label="Số hợp đồng đại lý"
              name="contractNumber"
              value={formData.contractNumber}
              onChange={(e) =>
                setFormData({ ...formData, contractNumber: e.target.value })
              }
            />
          )}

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
                  const selectedProd = filteredProducts.find(
                    (p) => String(p.id ?? p._id) === String(productId)
                  );
                  setSelectedProduct({
                    ...selectedProduct,
                    product: productId,
                    price: selectedProd?.price !== undefined && selectedProd?.price !== null 
                      ? Number(selectedProd.price) 
                      : "",
                  });
                }}
                options={[
                  { value: "", label: formData.warehouse ? "Chọn sản phẩm" : "Vui lòng chọn kho trước" },
                  ...filteredProducts.map((p) => ({
                    value: p.id ?? p._id,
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

            {Array.isArray(formData.items) && formData.items.length > 0 && (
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
                    {normalizeItems(formData.items).map((item, index) => {
                      const product = products.find(
                        (p) => String(p.id ?? p._id) === String(item.product)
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
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td colSpan="3" className="px-4 py-2 text-right">
                        Tổng tiền:
                      </td>
                      <td className="px-4 py-2 text-right font-semibold">
                        {calculateTotal().toLocaleString()} đ
                      </td>
                      <td></td>
                    </tr>
                    <tr>
                      <td colSpan="2" className="px-4 py-2 text-right">
                        Chiết khấu (%):
                      </td>
                      <td className="px-4 py-2">
                        <Input
                          type="number"
                          name="discount"
                          value={formData.discount}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              discount: Number(e.target.value) || 0,
                            })
                          }
                          min="0"
                          max="100"
                          className="w-24"
                        />
                      </td>
                      <td className="px-4 py-2 text-right">
                        {calculateDiscountAmount().toLocaleString()} đ
                      </td>
                      <td></td>
                    </tr>
                    <tr className="font-bold">
                      <td colSpan="3" className="px-4 py-2 text-right">
                        Thành tiền:
                      </td>
                      <td className="px-4 py-2 text-right">
                        {calculateFinalAmount().toLocaleString()} đ
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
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
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit" variant="primary">
              {editingIssue ? "Cập nhật" : "Tạo phiếu"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Print Issue Modal */}
      {printingIssue && (
        <PrintIssue
          issue={printingIssue}
          onClose={() => setPrintingIssue(null)}
        />
      )}
    </div>
  );
}
