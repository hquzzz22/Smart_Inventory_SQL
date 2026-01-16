import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { getFilteredWarehouses } from "../utils/warehouseFilter";
import { stockTakingService } from "../services/stockTakingService";
import Table from "../components/Table";
import Button from "../components/Button";
import Modal from "../components/Modal";
import Input from "../components/Input";
import Select from "../components/Select";
import { Plus, Edit, Trash2, Eye, X } from "lucide-react";

export default function StockTaking() {
  const { user } = useAuth();
  const [stockTakings, setStockTakings] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [allWarehouses, setAllWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingStockTaking, setEditingStockTaking] = useState(null);
  const [selectedStockTaking, setSelectedStockTaking] = useState(null);
  const [formData, setFormData] = useState({
    code: "",
    warehouse: "",
    stockTakingDate: new Date().toISOString().split("T")[0],
    items: [],
    reason: "",
    solution: "",
    note: "",
  });
  const [errors, setErrors] = useState({});
  const [selectedProduct, setSelectedProduct] = useState({
    product: "",
    actualQuantity: "",
  });
  const [filteredProducts, setFilteredProducts] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (formData.warehouse) {
      const filtered = products.filter(
        (p) => (p.warehouse?._id || p.warehouse) === formData.warehouse
      );
      setFilteredProducts(filtered);
    } else {
      setFilteredProducts([]);
    }
  }, [formData.warehouse, products]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [stockTakingsRes, warehousesRes, productsRes] = await Promise.all([
        stockTakingService.getAll(),
        api.get("/warehouses"),
        api.get("/products"),
      ]);

      const stockTakingsData = stockTakingsRes.data;
      setStockTakings(
        Array.isArray(stockTakingsData)
          ? stockTakingsData
          : stockTakingsData?.stockTakings || []
      );

      const warehousesData = warehousesRes.data?.data;
      const allWarehousesList = warehousesData?.warehouses || warehousesData || [];
      setAllWarehouses(allWarehousesList);
      // Filter warehouses theo quyền người dùng
      const filtered = getFilteredWarehouses(allWarehousesList, user);
      setWarehouses(filtered);

      const productsData = productsRes.data?.data;
      setProducts(productsData?.products || productsData || []);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (stockTaking = null) => {
    if (stockTaking) {
      setEditingStockTaking(stockTaking);
      setFormData({
        code: stockTaking.code || "",
        warehouse: stockTaking.warehouse?._id || stockTaking.warehouse || "",
        stockTakingDate: stockTaking.stockTakingDate
          ? new Date(stockTaking.stockTakingDate).toISOString().split("T")[0]
          : new Date().toISOString().split("T")[0],
        items: stockTaking.items || [],
        reason: stockTaking.reason || "",
        solution: stockTaking.solution || "",
        note: stockTaking.note || "",
      });
    } else {
      setEditingStockTaking(null);
      // Tự động chọn kho nếu user chỉ có 1 kho
      const autoWarehouse = warehouses.length === 1 ? warehouses[0]._id : "";
      setFormData({
        code: "",
        warehouse: autoWarehouse,
        stockTakingDate: new Date().toISOString().split("T")[0],
        items: [],
        reason: "",
        solution: "",
        note: "",
      });
    }
    setErrors({});
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingStockTaking(null);
    setFormData({
      code: "",
      warehouse: "",
      stockTakingDate: new Date().toISOString().split("T")[0],
      items: [],
      reason: "",
      solution: "",
      note: "",
    });
    setSelectedProduct({
      product: "",
      actualQuantity: "",
    });
    setErrors({});
  };

  const handleViewDetail = async (stockTaking) => {
    try {
      const response = await stockTakingService.getById(stockTaking._id);
      setSelectedStockTaking(response.data);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error("Error fetching stock taking detail:", error);
      alert("Không thể tải chi tiết phiếu kiểm kê");
    }
  };

  const handleAddItem = () => {
    if (!selectedProduct.product || !selectedProduct.actualQuantity) {
      alert("Vui lòng chọn sản phẩm và nhập số lượng thực tế");
      return;
    }

    const product = filteredProducts.find(
      (p) => p._id === selectedProduct.product
    );
    if (!product) {
      alert("Không tìm thấy sản phẩm");
      return;
    }

    // Kiểm tra sản phẩm đã có trong danh sách chưa
    if (formData.items.some((item) => item.product === selectedProduct.product)) {
      alert("Sản phẩm này đã được thêm vào danh sách");
      return;
    }

    const newItem = {
      product: selectedProduct.product,
      systemQuantity: product.currentStock || 0,
      actualQuantity: Number(selectedProduct.actualQuantity),
      price: product.price || 0,
      note: "",
    };

    setFormData({
      ...formData,
      items: [...formData.items, newItem],
    });

    setSelectedProduct({
      product: "",
      actualQuantity: "",
    });
  };

  const handleRemoveItem = (index) => {
    const newItems = formData.items.filter((_, i) => i !== index);
    setFormData({ ...formData, items: newItems });
  };

  const handleUpdateItem = (index, field, value) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.code.trim()) {
      newErrors.code = "Vui lòng nhập mã phiếu kiểm kê";
    }

    if (!formData.warehouse) {
      newErrors.warehouse = "Vui lòng chọn kho";
    }

    if (!formData.stockTakingDate) {
      newErrors.stockTakingDate = "Vui lòng chọn ngày kiểm kê";
    }

    if (formData.items.length === 0) {
      newErrors.items = "Vui lòng thêm ít nhất một sản phẩm";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const payload = {
        ...formData,
        createdBy: JSON.parse(localStorage.getItem("user"))?.id,
      };

      if (editingStockTaking) {
        await stockTakingService.update(editingStockTaking._id, payload);
        alert("Cập nhật phiếu kiểm kê thành công");
      } else {
        await stockTakingService.create(payload);
        alert("Tạo phiếu kiểm kê thành công");
      }

      await fetchData();
      handleCloseModal();
    } catch (error) {
      console.error("Error saving stock taking:", error);
      alert(
        error.response?.data?.message || "Có lỗi xảy ra khi lưu phiếu kiểm kê"
      );
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa phiếu kiểm kê này?")) {
      return;
    }

    try {
      await stockTakingService.delete(id);
      alert("Xóa phiếu kiểm kê thành công");
      await fetchData();
    } catch (error) {
      console.error("Error deleting stock taking:", error);
      alert("Có lỗi xảy ra khi xóa phiếu kiểm kê");
    }
  };

  const calculateTotalDifference = () => {
    return formData.items.reduce(
      (total, item) => total + (item.actualQuantity - item.systemQuantity),
      0
    );
  };

  const calculateTotalDifferenceValue = () => {
    return formData.items.reduce(
      (total, item) =>
        total + (item.actualQuantity - item.systemQuantity) * item.price,
      0
    );
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      DRAFT: { label: "Nháp", color: "bg-gray-100 text-gray-800" },
      IN_PROGRESS: { label: "Đang kiểm kê", color: "bg-blue-100 text-blue-800" },
      COMPLETED: { label: "Hoàn thành", color: "bg-green-100 text-green-800" },
      APPROVED: { label: "Đã duyệt", color: "bg-purple-100 text-purple-800" },
    };
    const statusInfo = statusMap[status] || { label: status, color: "bg-gray-100 text-gray-800" };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusInfo.color}`}>
        {statusInfo.label}
      </span>
    );
  };

  const columns = [
    { header: "Mã phiếu", accessor: "code" },
    {
      header: "Ngày kiểm kê",
      accessor: "stockTakingDate",
      render: (value) =>
        value ? new Date(value).toLocaleDateString("vi-VN") : "-",
    },
    {
      header: "Kho",
      accessor: "warehouse",
      render: (value) => value?.name || "-",
    },
    {
      header: "Trạng thái",
      accessor: "status",
      render: (value) => getStatusBadge(value),
    },
    {
      header: "Tổng chênh lệch",
      accessor: "totalDifference",
      render: (value) => (value || 0).toLocaleString(),
    },
    {
      header: "Giá trị chênh lệch",
      accessor: "totalDifferenceValue",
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
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Kiểm kê</h1>
        <p className="text-sm text-gray-600 mt-1">
          Kiểm kê và đối chiếu tồn kho thực tế với tồn kho hệ thống
        </p>
      </div>

      <div className="flex justify-between items-center mb-6">
        <div></div>
        <Button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tạo phiếu kiểm kê
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table
          columns={columns}
          data={stockTakings}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewDetail(row);
                }}
                className="text-blue-600 hover:text-blue-800 flex items-center gap-1 px-3 py-1 rounded hover:bg-blue-50 transition"
                title="Xem chi tiết"
              >
                <Eye className="w-4 h-4" />
                <span className="text-sm font-medium">Xem</span>
              </button>
              {(row.status === "DRAFT" || row.status === "IN_PROGRESS") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleOpenModal(row);
                  }}
                  className="text-yellow-600 hover:text-yellow-800 flex items-center gap-1 px-3 py-1 rounded hover:bg-yellow-50 transition"
                  title="Chỉnh sửa"
                >
                  <Edit className="w-4 h-4" />
                  <span className="text-sm font-medium">Sửa</span>
                </button>
              )}
              {(row.status === "DRAFT" || row.status === "IN_PROGRESS") && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(row._id);
                  }}
                  className="text-red-600 hover:text-red-800 flex items-center gap-1 px-3 py-1 rounded hover:bg-red-50 transition"
                  title="Xóa"
                >
                  <Trash2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Xóa</span>
                </button>
              )}
            </div>
          )}
        />
      </div>

      {/* Modal tạo/sửa phiếu kiểm kê */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        title={editingStockTaking ? "Chỉnh sửa phiếu kiểm kê" : "Tạo phiếu kiểm kê mới"}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Mã phiếu kiểm kê *"
              name="code"
              value={formData.code}
              onChange={(e) =>
                setFormData({ ...formData, code: e.target.value.toUpperCase() })
              }
              error={errors.code}
              required
              disabled={!!editingStockTaking}
            />

            <Select
              label="Kho *"
              name="warehouse"
              value={formData.warehouse}
              onChange={(e) =>
                setFormData({ ...formData, warehouse: e.target.value, items: [] })
              }
              disabled={warehouses.length === 1 && !editingStockTaking}
              options={[
                { value: "", label: "Chọn kho..." },
                ...warehouses.map((w) => ({
                  value: w._id,
                  label: `${w.code} - ${w.name}`,
                })),
              ]}
              error={errors.warehouse}
              required
              disabled={!!editingStockTaking}
            />

            <Input
              label="Ngày kiểm kê *"
              type="date"
              name="stockTakingDate"
              value={formData.stockTakingDate}
              onChange={(e) =>
                setFormData({ ...formData, stockTakingDate: e.target.value })
              }
              error={errors.stockTakingDate}
              required
            />
          </div>

          {/* Thêm sản phẩm */}
          {formData.warehouse && (
            <div className="border rounded-lg p-4 bg-gray-50">
              <h3 className="font-semibold text-gray-900 mb-3">
                Thêm sản phẩm kiểm kê
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Select
                  label="Sản phẩm"
                  name="product"
                  value={selectedProduct.product}
                  onChange={(e) =>
                    setSelectedProduct({
                      ...selectedProduct,
                      product: e.target.value,
                    })
                  }
                  options={[
                    { value: "", label: "Chọn sản phẩm..." },
                    ...filteredProducts
                      .filter(
                        (p) =>
                          !formData.items.some(
                            (item) => item.product === p._id
                          )
                      )
                      .map((p) => ({
                        value: p._id,
                        label: `${p.code} - ${p.name}`,
                      })),
                  ]}
                  placeholder="Chọn sản phẩm..."
                />

                <Input
                  label="Số lượng thực tế"
                  type="number"
                  name="actualQuantity"
                  value={selectedProduct.actualQuantity}
                  onChange={(e) =>
                    setSelectedProduct({
                      ...selectedProduct,
                      actualQuantity: e.target.value,
                    })
                  }
                  placeholder="Nhập số lượng thực tế"
                  min="0"
                  step="0.01"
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
            </div>
          )}

          {/* Danh sách sản phẩm đã thêm */}
          {formData.items.length > 0 && (
            <div className="border rounded-lg overflow-hidden">
              <h3 className="font-semibold text-gray-900 p-4 bg-gray-50 border-b">
                Danh sách sản phẩm kiểm kê ({formData.items.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                        Sản phẩm
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        Tồn hệ thống
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        Tồn thực tế
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        Chênh lệch
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                        Giá trị chênh lệch
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {formData.items.map((item, index) => {
                      const product = filteredProducts.find(
                        (p) => p._id === item.product
                      );
                      const difference = item.actualQuantity - item.systemQuantity;
                      const differenceValue = difference * item.price;

                      return (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-medium text-gray-900">
                                {product?.code || "-"}
                              </p>
                              <p className="text-sm text-gray-500">
                                {product?.name || "-"}
                              </p>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-900">
                            {item.systemQuantity.toLocaleString()}{" "}
                            {product?.unit || ""}
                          </td>
                          <td className="px-4 py-3">
                            <Input
                              type="number"
                              value={item.actualQuantity}
                              onChange={(e) =>
                                handleUpdateItem(
                                  index,
                                  "actualQuantity",
                                  Number(e.target.value)
                                )
                              }
                              min="0"
                              step="0.01"
                              className="text-right"
                            />
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-semibold ${
                              difference > 0
                                ? "text-green-600"
                                : difference < 0
                                ? "text-red-600"
                                : "text-gray-900"
                            }`}
                          >
                            {difference > 0 ? "+" : ""}
                            {difference.toLocaleString()} {product?.unit || ""}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-semibold ${
                              differenceValue > 0
                                ? "text-green-600"
                                : differenceValue < 0
                                ? "text-red-600"
                                : "text-gray-900"
                            }`}
                          >
                            {differenceValue > 0 ? "+" : ""}
                            {differenceValue.toLocaleString()} đ
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(index)}
                              className="text-red-600 hover:text-red-800"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-gray-50">
                    <tr>
                      <td className="px-4 py-3 font-semibold text-gray-900">
                        TỔNG CỘNG
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">
                        {formData.items
                          .reduce((sum, item) => sum + item.systemQuantity, 0)
                          .toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-gray-900">
                        {formData.items
                          .reduce((sum, item) => sum + item.actualQuantity, 0)
                          .toLocaleString()}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold ${
                          calculateTotalDifference() > 0
                            ? "text-green-600"
                            : calculateTotalDifference() < 0
                            ? "text-red-600"
                            : "text-gray-900"
                        }`}
                      >
                        {calculateTotalDifference() > 0 ? "+" : ""}
                        {calculateTotalDifference().toLocaleString()}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-bold ${
                          calculateTotalDifferenceValue() > 0
                            ? "text-green-600"
                            : calculateTotalDifferenceValue() < 0
                            ? "text-red-600"
                            : "text-gray-900"
                        }`}
                      >
                        {calculateTotalDifferenceValue() > 0 ? "+" : ""}
                        {calculateTotalDifferenceValue().toLocaleString()} đ
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {errors.items && (
            <p className="text-sm text-red-600">{errors.items}</p>
          )}

          <Input
            label="Lý do chênh lệch"
            type="textarea"
            name="reason"
            value={formData.reason}
            onChange={(e) =>
              setFormData({ ...formData, reason: e.target.value })
            }
            placeholder="Nhập lý do chênh lệch (nếu có)"
          />

          <Input
            label="Biện pháp xử lý"
            type="textarea"
            name="solution"
            value={formData.solution}
            onChange={(e) =>
              setFormData({ ...formData, solution: e.target.value })
            }
            placeholder="Nhập biện pháp xử lý (nếu có)"
          />

          <Input
            label="Ghi chú"
            type="textarea"
            name="note"
            value={formData.note}
            onChange={(e) =>
              setFormData({ ...formData, note: e.target.value })
            }
            placeholder="Nhập ghi chú (nếu có)"
          />

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Hủy
            </Button>
            <Button type="submit">
              {editingStockTaking ? "Cập nhật" : "Tạo phiếu"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal xem chi tiết */}
      <Modal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        title="Chi tiết phiếu kiểm kê"
        size="xl"
      >
        {selectedStockTaking && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Mã phiếu</p>
                <p className="font-semibold text-gray-900">
                  {selectedStockTaking.code}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Ngày kiểm kê</p>
                <p className="font-semibold text-gray-900">
                  {selectedStockTaking.stockTakingDate
                    ? new Date(
                        selectedStockTaking.stockTakingDate
                      ).toLocaleDateString("vi-VN")
                    : "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Kho</p>
                <p className="font-semibold text-gray-900">
                  {selectedStockTaking.warehouse?.name || "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Trạng thái</p>
                <div className="mt-1">
                  {getStatusBadge(selectedStockTaking.status)}
                </div>
              </div>
            </div>

            {selectedStockTaking.items && selectedStockTaking.items.length > 0 && (
              <div className="border rounded-lg overflow-hidden">
                <h3 className="font-semibold text-gray-900 p-4 bg-gray-50 border-b">
                  Danh sách sản phẩm ({selectedStockTaking.items.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Sản phẩm
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          Tồn hệ thống
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          Tồn thực tế
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          Chênh lệch
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                          Giá trị chênh lệch
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedStockTaking.items.map((item, index) => {
                        const product = item.product;
                        const difference =
                          item.actualQuantity - item.systemQuantity;
                        const differenceValue = difference * item.price;

                        return (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div>
                                <p className="font-medium text-gray-900">
                                  {product?.code || "-"}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {product?.name || "-"}
                                </p>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right text-gray-900">
                              {item.systemQuantity.toLocaleString()}{" "}
                              {product?.unit || ""}
                            </td>
                            <td className="px-4 py-3 text-right text-gray-900">
                              {item.actualQuantity.toLocaleString()}{" "}
                              {product?.unit || ""}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold ${
                                difference > 0
                                  ? "text-green-600"
                                  : difference < 0
                                  ? "text-red-600"
                                  : "text-gray-900"
                              }`}
                            >
                              {difference > 0 ? "+" : ""}
                              {difference.toLocaleString()}{" "}
                              {product?.unit || ""}
                            </td>
                            <td
                              className={`px-4 py-3 text-right font-semibold ${
                                differenceValue > 0
                                  ? "text-green-600"
                                  : differenceValue < 0
                                  ? "text-red-600"
                                  : "text-gray-900"
                              }`}
                            >
                              {differenceValue > 0 ? "+" : ""}
                              {differenceValue.toLocaleString()} đ
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-gray-50">
                      <tr>
                        <td className="px-4 py-3 font-semibold text-gray-900">
                          TỔNG CỘNG
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">
                          {selectedStockTaking.items
                            .reduce(
                              (sum, item) => sum + item.systemQuantity,
                              0
                            )
                            .toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">
                          {selectedStockTaking.items
                            .reduce(
                              (sum, item) => sum + item.actualQuantity,
                              0
                            )
                            .toLocaleString()}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold ${
                            selectedStockTaking.totalDifference > 0
                              ? "text-green-600"
                              : selectedStockTaking.totalDifference < 0
                              ? "text-red-600"
                              : "text-gray-900"
                          }`}
                        >
                          {selectedStockTaking.totalDifference > 0 ? "+" : ""}
                          {selectedStockTaking.totalDifference.toLocaleString()}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold ${
                            selectedStockTaking.totalDifferenceValue > 0
                              ? "text-green-600"
                              : selectedStockTaking.totalDifferenceValue < 0
                              ? "text-red-600"
                              : "text-gray-900"
                          }`}
                        >
                          {selectedStockTaking.totalDifferenceValue > 0 ? "+" : ""}
                          {selectedStockTaking.totalDifferenceValue.toLocaleString()}{" "}
                          đ
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            {selectedStockTaking.reason && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Lý do chênh lệch</p>
                <p className="text-gray-900">{selectedStockTaking.reason}</p>
              </div>
            )}

            {selectedStockTaking.solution && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Biện pháp xử lý</p>
                <p className="text-gray-900">{selectedStockTaking.solution}</p>
              </div>
            )}

            {selectedStockTaking.note && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Ghi chú</p>
                <p className="text-gray-900">{selectedStockTaking.note}</p>
              </div>
            )}

            <div className="flex justify-end pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDetailModalOpen(false)}
              >
                Đóng
              </Button>
      </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
