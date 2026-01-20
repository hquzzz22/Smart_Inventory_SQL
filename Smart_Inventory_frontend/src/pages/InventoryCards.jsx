import { useState, useEffect, useMemo } from "react";
import api from "../services/api";
import { inventoryService } from "../services/inventoryService";
import Table from "../components/Table";
import Input from "../components/Input";
import Button from "../components/Button";
import Select from "../components/Select";
import Pagination from "../components/Pagination";
import { FileText, Eye, X, Calendar, Search } from "lucide-react";

const WAREHOUSE_TYPES = {
  NGUYEN_LIEU: "NGUYEN_LIEU",
  NHIEN_LIEU: "NHIEN_LIEU",
  PHU_TUNG: "PHU_TUNG",
  THANH_PHAM: "THANH_PHAM",
};

const WAREHOUSE_TYPE_LABELS = {
  NGUYEN_LIEU: "Kho nguyên liệu",
  NHIEN_LIEU: "Kho nhiên liệu",
  PHU_TUNG: "Kho phụ tùng",
  THANH_PHAM: "Kho thành phẩm",
};

export default function InventoryCards() {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [cardData, setCardData] = useState(null);
  const [loadingCard, setLoadingCard] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Filters
  const [warehouseTypeFilter, setWarehouseTypeFilter] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(10);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [productsRes, warehousesRes] = await Promise.all([
        api.get("/products", { params: { limit: 1000 } }), // Lấy tất cả sản phẩm để filter
        api.get("/warehouses", { params: { limit: 1000 } }), // Lấy tất cả kho
      ]);

      const productsData = productsRes.data?.data;
      setProducts(productsData?.products || productsData || []);

      const warehousesData = warehousesRes.data?.data;
      setWarehouses(warehousesData?.warehouses || warehousesData || []);
    } catch (error) {
      console.error("Error fetching initial data:", error);
      setProducts([]);
      setWarehouses([]);
    } finally {
      setLoading(false);
    }
  };

  // Lọc danh sách kho theo loại kho
  const filteredWarehouses = useMemo(() => {
    if (!warehouseTypeFilter) return warehouses;
    return warehouses.filter((w) => w.type === warehouseTypeFilter);
  }, [warehouses, warehouseTypeFilter]);

  // Lọc danh sách sản phẩm
  const filteredProducts = useMemo(() => {
    let filtered = products;

    // Chỉ hiển thị sản phẩm có warehouse (đã được gán kho)
    filtered = filtered.filter((p) => {
      // Kiểm tra cả warehouseId và warehouse object
      const hasWarehouseId = p.warehouseId !== null && p.warehouseId !== undefined;
      const hasWarehouse = p.warehouse !== null && p.warehouse !== undefined;
      return hasWarehouseId || hasWarehouse;
    });

    // Lọc theo kho
    if (warehouseFilter) {
      const normalizedWarehouseFilter = String(warehouseFilter);
      filtered = filtered.filter((p) => {
        // Lấy warehouseId từ nhiều nguồn
        let warehouseId = p.warehouseId || 
                         (p.warehouse?._id ?? p.warehouse?.id) || 
                         (typeof p.warehouse === 'string' ? p.warehouse : null) ||
                         (typeof p.warehouse === 'number' ? p.warehouse : null);
        
        // Chuẩn hóa thành string để so sánh
        const normalizedWarehouseId = warehouseId ? String(warehouseId) : null;
        return normalizedWarehouseId === normalizedWarehouseFilter;
      });
    } else if (warehouseTypeFilter) {
      // Nếu chỉ chọn loại kho, lọc theo loại kho
      const warehouseIds = filteredWarehouses.map((w) => String(w._id ?? w.id));
      filtered = filtered.filter((p) => {
        // Lấy warehouseId từ nhiều nguồn
        let warehouseId = p.warehouseId || 
                         (p.warehouse?._id ?? p.warehouse?.id) || 
                         (typeof p.warehouse === 'string' ? p.warehouse : null) ||
                         (typeof p.warehouse === 'number' ? p.warehouse : null);
        
        // Chuẩn hóa thành string để so sánh
        const normalizedWarehouseId = warehouseId ? String(warehouseId) : null;
        return normalizedWarehouseId && warehouseIds.includes(normalizedWarehouseId);
      });
    }

    // Tìm kiếm theo mã hoặc tên
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.code?.toLowerCase().includes(term) ||
          p.name?.toLowerCase().includes(term)
      );
    }

    return filtered;
  }, [
    products,
    warehouseFilter,
    warehouseTypeFilter,
    filteredWarehouses,
    searchTerm,
  ]);

  // Phân trang cho danh sách sản phẩm đã lọc
  const paginatedProducts = useMemo(() => {
    const startIndex = (currentPage - 1) * limit;
    const endIndex = startIndex + limit;
    return filteredProducts.slice(startIndex, endIndex);
  }, [filteredProducts, currentPage, limit]);

  const totalPages = Math.ceil(filteredProducts.length / limit);

  // Reset về trang 1 khi filter thay đổi
  useEffect(() => {
    setCurrentPage(1);
  }, [warehouseTypeFilter, warehouseFilter, searchTerm]);

  // Reset warehouse filter khi đổi loại kho
  useEffect(() => {
    if (warehouseTypeFilter) {
      const availableWarehouses = warehouses.filter(
        (w) => w.type === warehouseTypeFilter
      );
      if (
        warehouseFilter &&
        !availableWarehouses.find((w) => w._id === warehouseFilter)
      ) {
        setWarehouseFilter("");
      }
    }
  }, [warehouseTypeFilter, warehouseFilter, warehouses]);

  const handleViewCard = async (product) => {
    // Lấy productId từ nhiều nguồn
    const productId = product._id ?? product.id;
    
    // Lấy warehouseId từ nhiều nguồn
    let warehouseId = product.warehouseId || 
                     (product.warehouse?._id ?? product.warehouse?.id) || 
                     (typeof product.warehouse === 'string' ? product.warehouse : null) ||
                     (typeof product.warehouse === 'number' ? product.warehouse : null);

    console.log("View card - Product:", product);
    console.log("View card - ProductId:", productId);
    console.log("View card - WarehouseId:", warehouseId);

    if (!warehouseId) {
      alert("Sản phẩm chưa được gán kho. Vui lòng gán kho cho sản phẩm trước khi xem thẻ kho.");
      return;
    }

    if (!productId) {
      alert("Không tìm thấy mã sản phẩm");
      return;
    }
    
    // Chuẩn hóa warehouseId thành string/number để gửi API
    if (typeof warehouseId === 'string' && !isNaN(warehouseId)) {
      warehouseId = parseInt(warehouseId);
    }

    setSelectedProductId(productId);
    setLoadingCard(true);
    setCardData(null);

    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      console.log("Fetching card history:", {
        productId,
        warehouseId,
        params,
      });

      const response = await inventoryService.getTransactionHistory(
        productId,
        warehouseId,
        params
      );

      console.log("Response:", response);

      // Backend trả về { success: true, data: {...} }
      // Service đã trả về response.data (là { success: true, data: {...} })
      if (response.success && response.data) {
        setCardData(response.data);
      } else {
        throw new Error("Dữ liệu không hợp lệ");
      }
    } catch (error) {
      console.error("Error fetching card history:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
      });
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Không thể tải dữ liệu thẻ kho";
      alert(errorMessage);
      setSelectedProductId(null);
      setCardData(null);
    } finally {
      setLoadingCard(false);
    }
  };

  const handleCloseCard = () => {
    setSelectedProductId(null);
    setCardData(null);
    setStartDate("");
    setEndDate("");
  };

  const handleRefreshCard = async () => {
    if (!selectedProductId) return;

    const product = products.find((p) => p._id === selectedProductId);
    if (product) {
      await handleViewCard(product);
    }
  };

  const handleResetFilters = () => {
    setWarehouseTypeFilter("");
    setWarehouseFilter("");
    setSearchTerm("");
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const columns = [
    { header: "Mã SP", accessor: "code" },
    { header: "Tên sản phẩm", accessor: "name" },
    {
      header: "Danh mục",
      accessor: "category",
      render: (value) => value?.name || value || "-",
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
      render: (value) => value?.name || value || "-",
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
        <h1 className="text-2xl font-bold text-gray-900">Thẻ kho</h1>
        <p className="text-sm text-gray-600 mt-1">
          Theo dõi tình hình nhập - xuất - tồn của từng mặt hàng
        </p>
      </div>

      {/* Bộ lọc */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Select
            label="Loại kho"
            name="warehouseType"
            value={warehouseTypeFilter}
            onChange={(e) => setWarehouseTypeFilter(e.target.value)}
            options={Object.entries(WAREHOUSE_TYPES).map(([, value]) => ({
              value,
              label: WAREHOUSE_TYPE_LABELS[value],
            }))}
            placeholder="Tất cả loại kho"
          />

          <Select
            label="Tên kho"
            name="warehouse"
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            options={[
              { value: "", label: "Tất cả kho" },
              ...filteredWarehouses.map((w) => ({
                value: String(w._id ?? w.id),
                label: w.name,
              })),
            ]}
            placeholder="Tất cả kho"
            disabled={!warehouseTypeFilter && warehouses.length === 0}
          />

          <div className="lg:col-span-2">
            <Input
              label="Tìm kiếm sản phẩm"
              name="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nhập mã hoặc tên sản phẩm..."
              className="w-full"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-4">
          <Button
            onClick={handleResetFilters}
            variant="outline"
            className="flex items-center gap-2"
          >
            <X className="w-4 h-4" />
            Đặt lại bộ lọc
          </Button>
          <div className="text-sm text-gray-600 flex items-center">
            Tìm thấy:{" "}
            <span className="font-semibold ml-1">
              {filteredProducts.length}
            </span>{" "}
            sản phẩm
          </div>
        </div>
      </div>

      {/* Danh sách sản phẩm */}
      <div className="bg-white rounded-lg shadow mb-6">
        <Table
          columns={columns}
          data={paginatedProducts}
          actions={(row) => (
            <div className="flex gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleViewCard(row);
                }}
                className="text-blue-600 hover:text-blue-800 flex items-center gap-1 px-3 py-1 rounded hover:bg-blue-50 transition"
                title="Xem thẻ kho"
              >
                <Eye className="w-4 h-4" />
                <span className="text-sm font-medium">Xem thẻ kho</span>
              </button>
            </div>
          )}
        />
        {totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            total={filteredProducts.length}
            limit={limit}
            onPageChange={handlePageChange}
          />
        )}
      </div>

      {/* Chi tiết thẻ kho */}
      {selectedProductId && (
      <div className="bg-white rounded-lg shadow">
          {/* Header với nút đóng và bộ lọc */}
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">
                  Chi tiết thẻ kho
                </h2>
              </div>
              <button
                onClick={handleCloseCard}
                className="text-gray-400 hover:text-gray-600 transition"
                title="Đóng"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Bộ lọc thời gian */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Từ ngày"
                type="date"
                name="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <Input
                label="Đến ngày"
                type="date"
                name="endDate"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
              <div className="flex items-end">
                <Button
                  onClick={handleRefreshCard}
                  disabled={loadingCard}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <Calendar className="w-4 h-4" />
                  Lọc theo thời gian
                </Button>
              </div>
            </div>
          </div>

          {/* Nội dung thẻ kho */}
          <div className="p-6">
            {loadingCard ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
              </div>
            ) : cardData ? (
              <div className="space-y-6">
                {/* Thông tin sản phẩm */}
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">
                    Thông tin sản phẩm
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">
                        Tên vật tư/hàng hóa
                      </p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.name || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Mã hàng</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.code || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Đơn vị tính</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.unit || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Đơn giá</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.price
                          ? `${cardData.product.price.toLocaleString()} đ`
                          : "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">
                        Mức dự trữ tối thiểu
                      </p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.minStock || 0}{" "}
                        {cardData.product?.unit || ""}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Mức dự trữ tối đa</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.maxStock || 0}{" "}
                        {cardData.product?.unit || ""}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Mẫu mã</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.model || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Kho</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.warehouse?.name || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Danh mục</p>
                      <p className="text-base font-semibold text-gray-900">
                        {cardData.product?.category?.name || "-"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Tổng kết */}
                {cardData.summary && (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">
                      Tổng kết
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white rounded-lg p-4">
                        <p className="text-sm text-gray-600">Tồn đầu kỳ</p>
                        <p className="text-2xl font-bold text-blue-600">
                          {cardData.summary.openingBalance || 0}{" "}
                          {cardData.product?.unit || ""}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-4">
                        <p className="text-sm text-gray-600">Tổng nhập</p>
                        <p className="text-2xl font-bold text-green-600">
                          {cardData.summary.totalReceipt || 0}{" "}
                          {cardData.product?.unit || ""}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-4">
                        <p className="text-sm text-gray-600">Tổng xuất</p>
                        <p className="text-2xl font-bold text-red-600">
                          {cardData.summary.totalIssue || 0}{" "}
                          {cardData.product?.unit || ""}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg p-4">
                        <p className="text-sm text-gray-600">Tồn cuối kỳ</p>
                        <p className="text-2xl font-bold text-purple-600">
                          {cardData.summary.closingBalance || 0}{" "}
                          {cardData.product?.unit || ""}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Bảng lịch sử giao dịch */}
                <div className="overflow-hidden">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">
                    Lịch sử giao dịch
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ngày phát sinh nghiệp vụ
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Số chứng từ
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Số lượng nhập
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Số lượng xuất
                          </th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Số lượng tồn
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {cardData.history && cardData.history.length > 0 ? (
                          cardData.history.map((transaction, index) => (
                            <tr
                              key={transaction._id || index}
                              className="hover:bg-gray-50"
                            >
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {transaction.transactionDate
                                  ? new Date(
                                      transaction.transactionDate
                                    ).toLocaleDateString("vi-VN")
                                  : "-"}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {transaction.referenceCode || "-"}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {transaction.quantityIn > 0
                                  ? `${transaction.quantityIn.toLocaleString()} ${
                                      cardData.product?.unit || ""
                                    }`
                                  : "-"}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {transaction.quantityOut > 0
                                  ? `${transaction.quantityOut.toLocaleString()} ${
                                      cardData.product?.unit || ""
                                    }`
                                  : "-"}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900">
                                {transaction.balance !== undefined
                                  ? `${transaction.balance.toLocaleString()} ${
                                      cardData.product?.unit || ""
                                    }`
                                  : "-"}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan="5"
                              className="px-6 py-8 text-center text-gray-500"
                            >
                              Không có dữ liệu giao dịch
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                Không có dữ liệu thẻ kho
              </div>
            )}
      </div>
        </div>
      )}
    </div>
  );
}
