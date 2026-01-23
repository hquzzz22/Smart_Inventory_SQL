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
import { Plus, Edit, Trash2, Check, X, Eye, Printer, Search } from "lucide-react";
import PrintReceipt from "../components/PrintReceipt";

export default function GoodsReceipts() {
  const { user } = useAuth();
  const [receipts, setReceipts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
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
    status: "PENDING",
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [selectedProduct, setSelectedProduct] = useState({
    product: "",
    quantity: "",
    price: "",
  });
  const [printingReceipt, setPrintingReceipt] = useState(null);
  const [filters, setFilters] = useState({
    status: "",
    warehouse: "",
    sourceType: "",
    fromDate: "",
    toDate: "",
  });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebouncedValue(searchTerm, 600);

  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Normalize items to always return an array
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

  const searchKey = searchTerm === "" ? "" : String(debouncedSearchTerm || "").trim();

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, filters.status, filters.warehouse, filters.sourceType, filters.fromDate, filters.toDate, searchKey]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const receiptsParams = { page: currentPage, limit };
      const searchKey = String(debouncedSearchTerm || "").trim();
      if (searchKey !== "") receiptsParams.search = searchKey;
      if (filters.status) receiptsParams.status = filters.status;
      if (filters.warehouse) receiptsParams.warehouse = filters.warehouse;
      if (filters.sourceType) receiptsParams.sourceType = filters.sourceType;
      if (filters.fromDate) receiptsParams.fromDate = filters.fromDate;
      if (filters.toDate) receiptsParams.toDate = filters.toDate;

      const [
        receiptsRes,
        warehousesRes,
        suppliersRes,
        workshopsRes,
        productsRes,
        ordersRes,
        productionOrdersRes,
      ] = await Promise.all([
        api.get("/goods-receipts", { params: receiptsParams }),
        api.get("/warehouses"),
        api.get("/suppliers"),
        api.get("/workshops"),
        api.get("/products", { params: { limit: 1000 } }), // Lấy tất cả sản phẩm
        api.get("/purchase-orders"),
        api.get("/production-orders?status=APPROVED"),
      ]);

      const receiptsData = receiptsRes.data?.data;
      const pageReceipts = receiptsData?.receipts || receiptsData || [];
      setReceipts(pageReceipts);
      setTotal(receiptsData?.total || 0);
      setTotalPages(receiptsData?.totalPages || 0);

      const warehousesData = warehousesRes.data?.data;
      const allWarehousesList = warehousesData?.warehouses || warehousesData || [];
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
      const receiptWarehouseId = receipt.warehouse?._id || receipt.warehouse?.id || receipt.warehouse || "";
      const receiptWarehouse = warehouses.find((w) => String(w._id ?? w.id) === String(receiptWarehouseId));
      // Tự động xác định sourceType dựa trên warehouse type
      let autoSourceType = receipt.sourceType || "SUPPLIER";
      const isReceiptFinishedProductWarehouse = receiptWarehouse?.type === "THANH_PHAM";
      if (receiptWarehouse) {
        if (isReceiptFinishedProductWarehouse) {
          autoSourceType = "WORKSHOP";
        } else {
          autoSourceType = "SUPPLIER";
        }
      }
      
      const editWarehouseId = receiptWarehouseId ? String(receiptWarehouseId) : "";
      console.log("Edit warehouse ID:", editWarehouseId, "Receipt warehouse:", receiptWarehouseId);
      
      setFormData({
        code: receipt.code || "",
        warehouse: editWarehouseId, // Đảm bảo là string
        receiptDate: receipt.receiptDate
          ? new Date(receipt.receiptDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        sourceType: autoSourceType,
        // Nếu kho là thành phẩm → chỉ lấy workshop và productionOrder, xóa supplier và purchaseOrder
        supplier: isReceiptFinishedProductWarehouse ? "" : (receipt.supplier?._id || receipt.supplier?.id || receipt.supplier || ""),
        workshop: isReceiptFinishedProductWarehouse ? (receipt.workshop?._id || receipt.workshop?.id || receipt.workshop || "") : "",
        purchaseOrder: isReceiptFinishedProductWarehouse ? "" : (receipt.purchaseOrder?._id || receipt.purchaseOrder?.id || receipt.purchaseOrder || ""),
        productionOrder: isReceiptFinishedProductWarehouse ? (receipt.productionOrder?._id || receipt.productionOrder?.id || receipt.productionOrder || "") : "",
        deliveryPerson: receipt.deliveryPerson || "",
        deliveryUnit: receipt.deliveryUnit || "",
        contractNumber: receipt.contractNumber || "",
        factoryInspection: receipt.factoryInspection || false,
        factoryInspector: receipt.factoryInspector || "",
        factoryInspectionDate: receipt.factoryInspectionDate
          ? new Date(receipt.factoryInspectionDate).toISOString().split("T")[0]
          : "",
        items: normalizeItems(receipt.items),
        // Chỉ cho phép 3 trạng thái: PENDING, CONFIRMED, COMPLETED
        // Nếu status cũ không hợp lệ, chuyển về PENDING
        status: ["PENDING", "CONFIRMED", "COMPLETED"].includes(receipt.status) 
          ? receipt.status 
          : "PENDING",
        note: receipt.note || "",
      });
    } else {
      setEditingReceipt(null);
      // Tự động chọn kho nếu user chỉ có 1 kho
      const autoWarehouse = warehouses.length === 1 ? (warehouses[0]._id ?? warehouses[0].id) : "";
      const autoWarehouseObj = warehouses.find((w) => String(w._id ?? w.id) === String(autoWarehouse));
      // Tự động xác định sourceType dựa trên warehouse type
      let autoSourceType = "SUPPLIER";
      if (autoWarehouseObj && autoWarehouseObj.type === "THANH_PHAM") {
        autoSourceType = "WORKSHOP";
      }
      
      const initialWarehouse = autoWarehouse ? String(autoWarehouse) : "";
      console.log("Initial warehouse:", initialWarehouse, "Auto warehouse:", autoWarehouse);
      
      setFormData({
        code: "",
        warehouse: initialWarehouse, // Đảm bảo là string
        receiptDate: new Date().toISOString().split("T")[0],
        sourceType: autoSourceType,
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
        status: "PENDING",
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
    const currentItems = normalizeItems(formData.items);
    if (
      !selectedProduct.product ||
      !selectedProduct.quantity ||
      !selectedProduct.price
    ) {
      alert("Vui lòng nhập đầy đủ thông tin sản phẩm");
      return;
    }

    // Tìm product bằng cách so sánh ID (hỗ trợ cả _id và id, cả string và number)
    const product = filteredProducts.find((p) => {
      const pId = String(p._id ?? p.id);
      const selectedId = String(selectedProduct.product);
      return pId === selectedId;
    });
    
    if (!product) {
      console.warn("Product not found:", selectedProduct.product, "Available products:", filteredProducts.map(p => ({ id: p._id ?? p.id, name: p.name })));
      alert("Không tìm thấy sản phẩm. Vui lòng chọn lại.");
      return;
    }

    const quantity = Number(selectedProduct.quantity);
    const price = Number(selectedProduct.price);
    const amount = quantity * price;

    // Lấy product ID đúng (có thể là _id hoặc id)
    const productId = product._id ?? product.id ?? selectedProduct.product;

    setFormData({
      ...formData,
      items: [
        ...currentItems,
        {
          product: productId, // Lưu product ID đúng
          productId: productId, // Thêm productId để đảm bảo
          quantity,
          price,
          amount,
        },
      ],
    });

    setSelectedProduct({ product: "", quantity: "", price: "" });
  };

  const handleRemoveItem = (index) => {
    const currentItems = normalizeItems(formData.items);
    const newItems = currentItems.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotal = () => {
    const currentItems = normalizeItems(formData.items);
    return currentItems.reduce((sum, item) => {
      const amount = item.amount ?? (item.quantity || 0) * (item.price || 0);
      return sum + (amount || 0);
    }, 0);
  };

  const validateForm = () => {
    const newErrors = {};
    // Kiểm tra warehouse: phải có giá trị và không rỗng
    if (!formData.warehouse || formData.warehouse === "" || formData.warehouse === null || formData.warehouse === undefined) {
      newErrors.warehouse = "Vui lòng chọn kho";
    }
    if (!formData.receiptDate)
      newErrors.receiptDate = "Vui lòng chọn ngày nhập";
    
    // Validation dựa trên type của kho
    if (isFinishedProductWarehouse) {
      // Kho thành phẩm → cần phân xưởng và lệnh sản xuất
      if (!formData.workshop) {
        newErrors.workshop = "Vui lòng chọn phân xưởng";
      }
      if (!formData.productionOrder) {
        newErrors.productionOrder = "Vui lòng chọn lệnh sản xuất để nhập thành phẩm vào kho";
      }
      // Kiểm tra nhà máy cho kho thành phẩm
      if (!formData.factoryInspection) {
        newErrors.factoryInspection =
          "Kho thành phẩm nhập từ phân xưởng phải có kiểm tra nhà máy";
      }
      if (formData.factoryInspection && !formData.factoryInspector) {
        newErrors.factoryInspector = "Vui lòng nhập người kiểm tra nhà máy";
      }
    } else {
      // Các kho khác → cần nhà cung cấp
      if (!formData.supplier) {
        newErrors.supplier = "Vui lòng chọn nhà cung cấp";
      }
    }
    
    if (!formData.deliveryPerson) {
      newErrors.deliveryPerson = "Vui lòng nhập họ tên người giao";
    }
    if (normalizeItems(formData.items).length === 0) {
      newErrors.items = "Vui lòng thêm ít nhất một sản phẩm";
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
      // Tính lại isFinishedProductWarehouse dựa trên warehouse hiện tại
      const currentWarehouse = warehouses.find(
        (w) => String(w._id ?? w.id) === String(formData.warehouse)
      );
      const isFinishedProductWarehouseCurrent = currentWarehouse?.type === "THANH_PHAM";
      
      // Map warehouse thành warehouseId cho backend
      const warehouseId = formData.warehouse || null;
      console.log("FormData.warehouse:", formData.warehouse, "Type:", typeof formData.warehouse);
      console.log("All warehouses:", warehouses.map(w => ({ id: w._id ?? w.id, name: w.name })));
      
      if (!warehouseId || warehouseId === "" || warehouseId === null || warehouseId === undefined) {
        console.error("Warehouse ID is missing!");
        alert("Vui lòng chọn kho nhập");
        setSubmitting(false);
        return;
      }

      // Chuẩn hóa warehouseId: convert sang number nếu có thể
      let normalizedWarehouseId;
      if (typeof warehouseId === 'number') {
        normalizedWarehouseId = warehouseId;
      } else if (typeof warehouseId === 'string') {
        // Kiểm tra xem có phải là số không
        if (warehouseId.trim() === "") {
          console.error("Warehouse ID is empty string!");
          alert("Vui lòng chọn kho nhập");
          setSubmitting(false);
          return;
        }
        const parsed = parseInt(warehouseId);
        if (isNaN(parsed)) {
          // Nếu không parse được, giữ nguyên (có thể là MongoDB ObjectId)
          normalizedWarehouseId = warehouseId;
        } else {
          normalizedWarehouseId = parsed;
        }
      } else {
        normalizedWarehouseId = warehouseId;
      }

      console.log("Warehouse ID:", warehouseId, "Normalized:", normalizedWarehouseId);

      const payload = {
        ...formData,
        warehouseId: normalizedWarehouseId, // Map warehouse thành warehouseId
        totalAmount: calculateTotal(),
        // Khi tạo mới luôn là PENDING, khi sửa giữ nguyên trạng thái hiện tại
        status: editingReceipt ? formData.status : "PENDING",
      };

      // Xóa trường warehouse cũ (frontend) để tránh conflict
      delete payload.warehouse;

      // Xử lý code: nếu rỗng thì để backend tự tạo
      if (!payload.code || (typeof payload.code === 'string' && payload.code.trim() === "")) {
        delete payload.code; // Xóa code rỗng để backend tự tạo
      }

      // Map các trường từ frontend sang backend
      if (isFinishedProductWarehouseCurrent) {
        // Kho thành phẩm → map workshop và productionOrder (BẮT BUỘC)
        // Chuẩn hóa ID: convert sang number nếu có thể
        payload.workshopId = formData.workshop 
          ? (isNaN(formData.workshop) ? formData.workshop : parseInt(formData.workshop))
          : null;
        payload.productionOrderId = formData.productionOrder 
          ? (isNaN(formData.productionOrder) ? formData.productionOrder : parseInt(formData.productionOrder))
          : null;
        payload.sourceType = "WORKSHOP";
        
        // Xóa các trường không cần thiết
        delete payload.supplier;
        delete payload.supplierId;
        delete payload.purchaseOrder;
        delete payload.purchaseOrderId;
        delete payload.workshop;
        delete payload.productionOrder;
      } else {
        // Các kho khác → map supplier và purchaseOrder
        // Chuẩn hóa ID: convert sang number nếu có thể
        payload.supplierId = formData.supplier 
          ? (isNaN(formData.supplier) ? formData.supplier : parseInt(formData.supplier))
          : null;
        payload.purchaseOrderId = formData.purchaseOrder 
          ? (isNaN(formData.purchaseOrder) ? formData.purchaseOrder : parseInt(formData.purchaseOrder))
          : null;
        payload.sourceType = "SUPPLIER";
        
        // Xóa các trường không cần thiết
        delete payload.workshop;
        delete payload.workshopId;
        delete payload.factoryInspection;
        delete payload.factoryInspector;
        delete payload.factoryInspectionDate;
        delete payload.productionOrder;
        delete payload.productionOrderId;
        delete payload.supplier;
        delete payload.purchaseOrder;
        
        // purchaseOrderId chỉ có khi được chọn (không bắt buộc)
        if (!payload.purchaseOrderId || payload.purchaseOrderId === "") {
          delete payload.purchaseOrderId;
        }
        // supplierId BẮT BUỘC khi sourceType = SUPPLIER, không được xóa
      }

      // Chuẩn hóa items: đảm bảo product là ID, không phải object
      if (payload.items && Array.isArray(payload.items)) {
        payload.items = payload.items.map((item) => {
          // Lấy product ID từ nhiều nguồn có thể
          let productId = item.productId || 
                         item.product?._id || 
                         item.product?.id || 
                         item.product;
          
          // Convert sang number nếu có thể
          if (productId && !isNaN(productId)) {
            productId = parseInt(productId);
          }
          
          const quantity = parseFloat(item.quantity) || 0;
          const price = parseFloat(item.price) || 0;
          const amount = parseFloat(item.amount) || (quantity * price);
          
          return {
            product: productId,
            productId: productId,
            quantity: quantity,
            price: price,
            amount: amount,
            note: item.note || null,
          };
        });
      }

      // Xóa các trường undefined hoặc null không cần thiết
      Object.keys(payload).forEach(key => {
        if (payload[key] === undefined || payload[key] === "") {
          // Giữ lại các trường bắt buộc như supplierId, workshopId
          if (!['supplierId', 'workshopId', 'purchaseOrderId', 'productionOrderId', 'code'].includes(key)) {
            delete payload[key];
          }
        }
      });

      console.log("Submitting payload:", JSON.stringify(payload, null, 2));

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
      console.error("Error data:", error.response?.data);
      
      let errorMessage = "Có lỗi xảy ra khi tạo phiếu nhập";
      let errorDetails = [];
      
      if (error.response?.data) {
        const errorData = error.response.data;
        console.log("Full error data:", errorData);
        console.log("Errors array:", errorData.errors);
        
        // Lấy message từ errorData
        if (errorData.message) {
          errorMessage = errorData.message;
        }
        
        // Lấy chi tiết lỗi từ errors array
        if (errorData.errors && Array.isArray(errorData.errors)) {
          errorDetails = errorData.errors.map(e => {
            console.log("Error item:", e);
            if (typeof e === 'string') return e;
            if (e.message) return `${e.path || 'Field'}: ${e.message}`;
            if (e.msg) return e.msg;
            if (e.path && e.message) return `${e.path}: ${e.message}`;
            return JSON.stringify(e);
          });
        }
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      const fullErrorMessage = errorDetails.length > 0 
        ? `${errorMessage}\n\nChi tiết:\n${errorDetails.join("\n")}`
        : errorMessage;
      
      alert(`Lỗi: ${fullErrorMessage}\n\nVui lòng kiểm tra lại dữ liệu đã nhập.`);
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
    (w) => String(w._id ?? w.id) === String(formData.warehouse)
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

  const pagedReceipts = useMemo(() => receipts, [receipts]);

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
                { value: "PENDING", label: "Chờ xác nhận" },
                { value: "CONFIRMED", label: "Đã xác nhận" },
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
                  value: String(w._id ?? w.id),
                  label: w.name,
                })),
              ]}
            />
          </div>

          <div>
            <Select
              label="Lọc theo nguồn"
              name="sourceType"
              value={filters.sourceType}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, sourceType: e.target.value }));
                setCurrentPage(1);
              }}
              options={[
                { value: "", label: "Chọn..." },
                { value: "SUPPLIER", label: "Nhà cung cấp" },
                { value: "WORKSHOP", label: "Phân xưởng" },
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
                sourceType: "",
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
          data={pagedReceipts}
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
              value={formData.warehouse ? String(formData.warehouse) : ""}
              onChange={(e) => {
                const newWarehouseId = e.target.value;
                console.log("Warehouse selected:", newWarehouseId, "Type:", typeof newWarehouseId);
                
                if (!newWarehouseId || newWarehouseId === "") {
                  console.warn("Warehouse ID is empty!");
                  return;
                }
                
                const selectedWarehouse = warehouses.find((w) => {
                  const wId = String(w._id ?? w.id);
                  const newId = String(newWarehouseId);
                  return wId === newId;
                });
                
                console.log("Selected warehouse:", selectedWarehouse);
                
                if (!selectedWarehouse) {
                  console.warn("Warehouse not found in list:", newWarehouseId);
                }
                
                // Reset sản phẩm đã chọn khi thay đổi kho
                setSelectedProduct({ product: "", quantity: "", price: "" });
                
                // Tự động xác định sourceType dựa trên type của kho
                let newSourceType = "SUPPLIER";
                const isNewWarehouseFinishedProduct = selectedWarehouse?.type === "THANH_PHAM";
                if (selectedWarehouse) {
                  if (isNewWarehouseFinishedProduct) {
                    // Kho thành phẩm → nhập từ phân xưởng (lệnh sản xuất)
                    newSourceType = "WORKSHOP";
                  } else {
                    // Các kho khác → nhập từ nhà cung cấp (đơn đặt hàng)
                    newSourceType = "SUPPLIER";
                  }
                }
                
                setFormData({ 
                  ...formData, 
                  warehouse: newWarehouseId, // Lưu giá trị từ select
                  sourceType: newSourceType,
                  // Reset các trường liên quan khi đổi kho
                  // Nếu chuyển sang kho thành phẩm → xóa supplier và purchaseOrder, giữ workshop và productionOrder
                  // Nếu chuyển sang kho khác → xóa workshop và productionOrder, giữ supplier và purchaseOrder
                  supplier: isNewWarehouseFinishedProduct ? "" : formData.supplier,
                  workshop: isNewWarehouseFinishedProduct ? formData.workshop : "",
                  purchaseOrder: isNewWarehouseFinishedProduct ? "" : formData.purchaseOrder,
                  productionOrder: isNewWarehouseFinishedProduct ? formData.productionOrder : "",
                  // Reset các trường kiểm tra nhà máy khi không phải kho thành phẩm
                  factoryInspection: isNewWarehouseFinishedProduct ? formData.factoryInspection : false,
                  factoryInspector: isNewWarehouseFinishedProduct ? formData.factoryInspector : "",
                  factoryInspectionDate: isNewWarehouseFinishedProduct ? formData.factoryInspectionDate : "",
                  items: [], // Reset items khi đổi kho
                });
                
                console.log("FormData after warehouse change:", { ...formData, warehouse: newWarehouseId });
              }}
              options={warehouses.map((w) => {
                const wId = w._id ?? w.id;
                return {
                  value: String(wId), // Đảm bảo value là string để match với e.target.value
                  label: w.name,
                };
              })}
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nguồn nhập
              </label>
              <div className="px-3 py-2 bg-gray-100 rounded border text-sm text-gray-600">
                {isFinishedProductWarehouse ? "Phân xưởng (Lệnh sản xuất)" : "Nhà cung cấp (Đơn đặt hàng)"}
              </div>
              <input type="hidden" name="sourceType" value={formData.sourceType} />
            </div>
          </div>

          {/* Nếu kho thành phẩm → hiển thị phần chọn lệnh sản xuất */}
          {isFinishedProductWarehouse ? (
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
                    value: w._id ?? w.id,
                    label: `${w.code} - ${w.name}`,
                  })),
                ]}
                error={errors.workshop}
                required
                disabled={!!formData.productionOrder}
                helperText={formData.productionOrder ? "Phân xưởng được lấy tự động từ lệnh sản xuất" : ""}
              />

              {/* Lệnh sản xuất cho kho thành phẩm - BẮT BUỘC */}
              <div className="mt-4">
                <Select
                  label="Lệnh sản xuất"
                  name="productionOrder"
                  value={formData.productionOrder}
                  error={errors.productionOrder}
                  required
                  onChange={(e) => {
                    const selectedOrderId = e.target.value;
                    const selectedOrder = productionOrders.find(
                      (po) => String(po._id ?? po.id) === String(selectedOrderId)
                    );

                    if (selectedOrder) {
                      // Cảnh báo nếu đã có sản phẩm trong form
                      const currentItems = normalizeItems(formData.items);
                      if (currentItems.length > 0) {
                        if (
                          !confirm(
                            "Bạn đã có sản phẩm trong phiếu nhập. Chọn lệnh sản xuất sẽ thay thế danh sách sản phẩm hiện tại. Bạn có muốn tiếp tục?"
                          )
                        ) {
                          return; // Không làm gì nếu người dùng hủy
                        }
                      }

                      // Tự động điền thông tin từ lệnh sản xuất
                      // Lấy workshopId từ lệnh sản xuất (có thể là workshopId trực tiếp hoặc từ workshop object)
                      let workshopId = selectedOrder.workshopId || 
                                       selectedOrder.workshop?.id || 
                                       selectedOrder.workshop?._id || 
                                       (typeof selectedOrder.workshop === 'number' ? selectedOrder.workshop : null) ||
                                       (typeof selectedOrder.workshop === 'string' ? selectedOrder.workshop : null);
                      
                      if (!workshopId) {
                        console.warn("Không tìm thấy phân xưởng trong lệnh sản xuất:", selectedOrder);
                      }
                      
                      setFormData({
                        ...formData,
                        productionOrder: selectedOrderId,
                        // Điền phân xưởng từ lệnh sản xuất (tự động)
                        workshop: workshopId || formData.workshop,
                        // Điền danh sách thành phẩm từ lệnh sản xuất
                        items: selectedOrder.finishedProducts
                          ? (Array.isArray(selectedOrder.finishedProducts) 
                              ? selectedOrder.finishedProducts 
                              : typeof selectedOrder.finishedProducts === 'string' 
                                ? JSON.parse(selectedOrder.finishedProducts) 
                                : []).map((item) => ({
                              product:
                                item.product?._id || item.product?.id || item.product || "",
                              quantity: item.quantity || 0,
                              price: item.price || 0,
                              amount:
                                item.amount ||
                                (item.quantity || 0) * (item.price || 0),
                              note: item.note || "",
                            }))
                            : currentItems,
                      });

                      // Thông báo
                      const finishedProducts = Array.isArray(selectedOrder.finishedProducts) 
                        ? selectedOrder.finishedProducts 
                        : typeof selectedOrder.finishedProducts === 'string' 
                          ? JSON.parse(selectedOrder.finishedProducts) 
                          : [];
                      if (finishedProducts.length > 0) {
                        alert(
                          `Đã tự động điền ${finishedProducts.length} thành phẩm từ lệnh sản xuất ${selectedOrder.code}`
                        );
                      } else {
                        alert(
                          `Đã chọn lệnh sản xuất ${selectedOrder.code}. Lệnh sản xuất này chưa có danh sách thành phẩm.`
                        );
                      }
                    } else {
                      // Nếu bỏ chọn lệnh sản xuất, reset phân xưởng và items
                      setFormData({
                        ...formData,
                        productionOrder: "",
                        workshop: "", // Reset phân xưởng khi bỏ chọn lệnh sản xuất
                        items: [], // Reset items khi bỏ chọn lệnh sản xuất
                      });
                    }
                  }}
                  options={[
                    { value: "", label: "Chọn lệnh sản xuất *" },
                    ...productionOrders
                      .filter((po) => {
                        // Chỉ hiển thị lệnh sản xuất đã được xác nhận cho nhập kho thành phẩm
                        return po.confirmedForFinishedProductInput === true;
                      })
                      .map((po) => {
                        const workshopName = typeof po.workshop === 'object' 
                          ? (po.workshop?.name || po.workshop?.code || '') 
                          : '';
                        return {
                          value: po._id ?? po.id,
                          label: `${po.code} - ${workshopName} (${
                            po.orderDate
                              ? new Date(po.orderDate).toLocaleDateString("vi-VN")
                              : ""
                          })`,
                        };
                      }),
                  ]}
                  placeholder="Chọn lệnh sản xuất *"
                />
              </div>

              {/* Kiểm tra nhà máy cho kho thành phẩm */}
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
            </div>
          ) : (
            /* Nếu kho khác → hiển thị phần chọn đơn đặt hàng */
            <div className="grid grid-cols-2 gap-4">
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
                    value: s._id ?? s.id,
                    label: s.name,
                  })),
                ]}
                error={errors.supplier}
                required
                disabled={!!formData.purchaseOrder}
                helperText={formData.purchaseOrder ? "Nhà cung cấp được lấy tự động từ đơn đặt hàng" : ""}
              />

              <Select
                label="Đơn đặt hàng"
                name="purchaseOrder"
                value={formData.purchaseOrder}
                onChange={(e) => {
                  const selectedOrderId = e.target.value;
                  const selectedOrder = purchaseOrders.find(
                    (o) => String(o._id ?? o.id) === String(selectedOrderId)
                  );

                  if (selectedOrder) {
                    // Cảnh báo nếu đã có sản phẩm trong form
                    const currentItems = normalizeItems(formData.items);
                    if (currentItems.length > 0) {
                      if (
                        !confirm(
                          "Bạn đã có sản phẩm trong phiếu nhập. Chọn đơn đặt hàng sẽ thay thế danh sách sản phẩm hiện tại. Bạn có muốn tiếp tục?"
                        )
                      ) {
                        return; // Không làm gì nếu người dùng hủy
                      }
                    }

                    // Tự động điền thông tin từ đơn đặt hàng
                    const orderItems = Array.isArray(selectedOrder.items) 
                      ? selectedOrder.items 
                      : typeof selectedOrder.items === 'string' 
                        ? JSON.parse(selectedOrder.items) 
                        : [];
                    
                    // Lấy nhà cung cấp từ đơn đặt hàng (tự động, không phụ thuộc vào orderType)
                    const supplierId = selectedOrder.supplierId ||
                                      selectedOrder.supplier?._id || 
                                      selectedOrder.supplier?.id || 
                                      (typeof selectedOrder.supplier === 'number' ? selectedOrder.supplier : null) ||
                                      (typeof selectedOrder.supplier === 'string' ? selectedOrder.supplier : null) ||
                                      "";
                    
                    setFormData({
                      ...formData,
                      purchaseOrder: selectedOrderId,
                      // Điền nhà cung cấp tự động từ đơn đặt hàng (nếu có)
                      supplier: supplierId || formData.supplier,
                      // Điền kho nhập nếu chưa chọn
                      warehouse:
                        formData.warehouse ||
                        selectedOrder.warehouse?._id || selectedOrder.warehouse?.id || selectedOrder.warehouse ||
                        "",
                      // Điền danh sách sản phẩm từ đơn đặt hàng
                      items: orderItems.length > 0
                        ? orderItems.map((item) => ({
                            product: item.product?._id || item.product?.id || item.product || "",
                            quantity: item.quantity || 0,
                            price: item.price || 0,
                            amount:
                              item.amount ||
                              (item.quantity || 0) * (item.price || 0),
                          }))
                        : currentItems,
                    });

                    // Thông báo thành công
                    if (orderItems.length > 0) {
                      alert(
                        `Đã tự động điền ${orderItems.length} sản phẩm từ đơn đặt hàng ${selectedOrder.code}`
                      );
                    }
                  } else {
                    // Nếu bỏ chọn đơn đặt hàng, reset nhà cung cấp và items
                    setFormData({
                      ...formData,
                      purchaseOrder: "",
                      supplier: "", // Reset nhà cung cấp khi bỏ chọn đơn đặt hàng
                      items: [], // Reset items khi bỏ chọn đơn đặt hàng
                    });
                  }
                }}
                options={[
                  { value: "", label: "Chọn đơn đặt hàng (tùy chọn)" },
                  ...purchaseOrders
                    // Chỉ cho phép chọn đơn đã duyệt và chưa nhận hàng (mỗi đơn chỉ dùng cho 1 phiếu nhập)
                    .filter((o) => o?.status === "APPROVED")
                    .filter(
                      (o) =>
                        !formData.warehouse ||
                        String(o.warehouse?._id ?? o.warehouse?.id ?? o.warehouse) === String(formData.warehouse)
                    )
                    .map((o) => ({
                      value: o._id ?? o.id,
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
                  // Tìm product bằng cách so sánh ID (hỗ trợ cả _id và id)
                  const selectedProd = filteredProducts.find((p) => {
                    const pId = String(p._id ?? p.id);
                    return pId === String(productId);
                  });
                  setSelectedProduct({
                    ...selectedProduct,
                    product: productId,
                    price: selectedProd?.price || "",
                  });
                }}
                options={[
                  { value: "", label: formData.warehouse ? "Chọn sản phẩm" : "Vui lòng chọn kho trước" },
                  ...filteredProducts.map((p) => {
                    const pId = p._id ?? p.id;
                    return {
                      value: String(pId), // Đảm bảo value là string
                      label: `${p.code} - ${p.name}`,
                    };
                  }),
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

            {normalizeItems(formData.items).length > 0 && (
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
                      // Tìm product bằng cách so sánh ID (hỗ trợ cả _id và id, cả string và number)
                      const product = products.find((p) => {
                        const pId = String(p._id ?? p.id);
                        const itemProductId = String(item.product ?? item.productId);
                        return pId === itemProductId;
                      });
                      
                      // Nếu không tìm thấy, thử tìm trong tất cả products (không filter theo warehouse)
                      const allProducts = products.length > 0 ? products : [];
                      const foundProduct = product || allProducts.find((p) => {
                        const pId = String(p._id ?? p.id);
                        const itemProductId = String(item.product ?? item.productId);
                        return pId === itemProductId;
                      });
                      
                      return (
                        <tr key={index} className="border-b">
                          <td className="px-4 py-2">
                            {foundProduct
                              ? `${foundProduct.code} - ${foundProduct.name}`
                              : `Product ID: ${item.product ?? item.productId ?? 'N/A'}`}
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
                { value: "PENDING", label: "Chờ xác nhận" },
                { value: "CONFIRMED", label: "Đã xác nhận" },
                { value: "COMPLETED", label: "Hoàn thành" },
              ]}
              disabled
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
