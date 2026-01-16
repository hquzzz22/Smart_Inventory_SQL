import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { getFilteredWarehouses } from "../utils/warehouseFilter";
import Table from "../components/Table";
import Button from "../components/Button";
import Input from "../components/Input";
import Select from "../components/Select";
import { Download, FileText, Calendar, RefreshCw } from "lucide-react";
import {
  exportInventoryMovementReportToExcel,
  exportInventoryMovementReportToPDF,
} from "../utils/exportReport";

const PERIOD_OPTIONS = [
  { value: "DAY", label: "Theo ngày" },
  { value: "WEEK", label: "Theo tuần" },
  { value: "MONTH", label: "Theo tháng" },
  { value: "QUARTER", label: "Theo quý" },
  { value: "YEAR", label: "Theo năm" },
  { value: "CUSTOM", label: "Tùy chọn" },
];

export default function InventoryMovementReport() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [warehouses, setWarehouses] = useState([]);
  const [allWarehouses, setAllWarehouses] = useState([]);
  const [filters, setFilters] = useState({
    warehouse: "",
    period: "MONTH",
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    fetchWarehouses();
    // Set default dates
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    setFilters((prev) => ({
      ...prev,
      startDate: firstDayOfMonth.toISOString().split("T")[0],
      endDate: today.toISOString().split("T")[0],
    }));
  }, []);

  useEffect(() => {
    // Auto calculate dates based on period
    if (filters.period !== "CUSTOM" && filters.period !== "DAY") {
      calculatePeriodDates();
    }
  }, [filters.period]);

  const fetchWarehouses = async () => {
    try {
      const response = await api.get("/inventory-reports/warehouses");
      const warehousesData = response.data?.data || [];
      setAllWarehouses(warehousesData);
      const filtered = getFilteredWarehouses(warehousesData, user);
      setWarehouses(filtered);
      
      // Auto select if only one warehouse
      if (filtered.length === 1) {
        setFilters((prev) => ({ ...prev, warehouse: filtered[0]._id }));
      }
    } catch (error) {
      console.error("Error fetching warehouses:", error);
    }
  };

  const calculatePeriodDates = () => {
    const today = new Date();
    let startDate, endDate;

    switch (filters.period) {
      case "WEEK":
        const dayOfWeek = today.getDay();
        const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        startDate = new Date(today.setDate(diff));
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date();
        endDate.setHours(23, 59, 59, 999);
        break;
      case "MONTH":
        startDate = new Date(today.getFullYear(), today.getMonth(), 1);
        endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        endDate.setHours(23, 59, 59, 999);
        break;
      case "QUARTER":
        const quarter = Math.floor(today.getMonth() / 3);
        startDate = new Date(today.getFullYear(), quarter * 3, 1);
        endDate = new Date(today.getFullYear(), (quarter + 1) * 3, 0);
        endDate.setHours(23, 59, 59, 999);
        break;
      case "YEAR":
        startDate = new Date(today.getFullYear(), 0, 1);
        endDate = new Date(today.getFullYear(), 11, 31);
        endDate.setHours(23, 59, 59, 999);
        break;
      default:
        return;
    }

    setFilters((prev) => ({
      ...prev,
      startDate: startDate.toISOString().split("T")[0],
      endDate: endDate.toISOString().split("T")[0],
    }));
  };

  const fetchReport = async () => {
    if (!filters.startDate || !filters.endDate) {
      alert("Vui lòng chọn khoảng thời gian báo cáo");
      return;
    }

    try {
      setLoading(true);
      const params = {
        startDate: filters.startDate,
        endDate: filters.endDate,
        period: filters.period,
      };
      if (filters.warehouse) {
        params.warehouse = filters.warehouse;
      }

      const response = await api.get("/inventory-reports/movement", { params });
      setReportData(response.data?.data);
    } catch (error) {
      console.error("Error fetching report:", error);
      alert(error.response?.data?.message || "Có lỗi xảy ra khi tải báo cáo");
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = () => {
    exportInventoryMovementReportToPDF(reportData, user);
  };

  const handleExportExcel = () => {
    exportInventoryMovementReportToExcel(reportData, user);
  };

  const formatDate = (date) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("vi-VN");
  };

  const columns = [
    {
      header: "STT",
      accessor: "_index",
      render: (value, row, index) => index + 1,
    },
    {
      header: "Mã sản phẩm",
      accessor: "product.code",
      render: (value, row) => row.product?.code || "-",
    },
    {
      header: "Tên sản phẩm",
      accessor: "product.name",
      render: (value, row) => row.product?.name || "-",
    },
    {
      header: "Đơn vị tính",
      accessor: "product.unit",
      render: (value, row) => row.product?.unit || "-",
    },
    {
      header: "Tồn đầu kỳ",
      accessor: "openingStock",
      render: (value) => (value || 0).toLocaleString(),
    },
    {
      header: "Tổng nhập",
      accessor: "totalReceipt",
      render: (value) => (value || 0).toLocaleString(),
    },
    {
      header: "Tổng xuất",
      accessor: "totalIssue",
      render: (value) => (value || 0).toLocaleString(),
    },
    {
      header: "Tồn cuối kỳ",
      accessor: "closingStock",
      render: (value) => (value || 0).toLocaleString(),
    },
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Báo cáo biến động kho hàng
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Báo cáo tồn kho đầu kỳ, nhập, xuất và tồn cuối kỳ
          </p>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select
            label="Kho"
            name="warehouse"
            value={filters.warehouse}
            onChange={(e) =>
              setFilters({ ...filters, warehouse: e.target.value })
            }
            options={[
              { value: "", label: "Tất cả các kho" },
              ...warehouses.map((w) => ({
                value: w._id,
                label: `${w.code} - ${w.name}`,
              })),
            ]}
            disabled={warehouses.length === 1}
          />

          <Select
            label="Kỳ báo cáo"
            name="period"
            value={filters.period}
            onChange={(e) =>
              setFilters({ ...filters, period: e.target.value })
            }
            options={PERIOD_OPTIONS}
          />

          <Input
            label="Từ ngày"
            type="date"
            name="startDate"
            value={filters.startDate}
            onChange={(e) =>
              setFilters({ ...filters, startDate: e.target.value, period: "CUSTOM" })
            }
            disabled={filters.period !== "CUSTOM" && filters.period !== "DAY"}
          />

          <Input
            label="Đến ngày"
            type="date"
            name="endDate"
            value={filters.endDate}
            onChange={(e) =>
              setFilters({ ...filters, endDate: e.target.value, period: "CUSTOM" })
            }
            disabled={filters.period !== "CUSTOM" && filters.period !== "DAY"}
          />
        </div>

        <div className="flex gap-3 mt-4">
          <Button
            onClick={fetchReport}
            disabled={loading}
            className="flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Đang tải...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Tải báo cáo
              </>
            )}
          </Button>
          {reportData && (
            <>
              <Button
                onClick={handleExportPDF}
                variant="outline"
                className="flex items-center gap-2"
              >
                <FileText className="w-4 h-4" />
                Xuất PDF
              </Button>
              <Button
                onClick={handleExportExcel}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Xuất Excel
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Report Section */}
      {reportData && (
        <div className="bg-white rounded-lg shadow">
          {/* Report Header */}
          <div className="p-6 border-b">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  BÁO CÁO BIẾN ĐỘNG KHO HÀNG
                </h2>
                {reportData.warehouse && (
                  <p className="text-sm text-gray-600 mt-1">
                    Kho: {reportData.warehouse.code} - {reportData.warehouse.name}
                  </p>
                )}
                <p className="text-sm text-gray-600">
                  Kỳ báo cáo: {formatDate(reportData.period.startDate)} -{" "}
                  {formatDate(reportData.period.endDate)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">
                  Ngày lập: {new Date().toLocaleDateString("vi-VN")}
                </p>
                <p className="text-sm text-gray-600">
                  Người lập: {user?.fullName || user?.username || "-"}
                </p>
              </div>
            </div>
          </div>

          {/* Summary */}
          {reportData.summary && (
            <div className="p-6 bg-gray-50 border-b">
              <h3 className="font-semibold text-gray-900 mb-3">Tổng hợp</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Tổng số sản phẩm</p>
                  <p className="text-lg font-bold text-gray-900">
                    {reportData.summary.totalProducts}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Tổng tồn đầu kỳ</p>
                  <p className="text-lg font-bold text-gray-900">
                    {reportData.summary.totalOpeningStock.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Tổng nhập</p>
                  <p className="text-lg font-bold text-green-600">
                    {reportData.summary.totalReceipt.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Tổng xuất</p>
                  <p className="text-lg font-bold text-red-600">
                    {reportData.summary.totalIssue.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Tổng tồn cuối kỳ</p>
                  <p className="text-lg font-bold text-blue-600">
                    {reportData.summary.totalClosingStock.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Report Table */}
          <div className="overflow-x-auto">
            <Table
              columns={columns}
              data={reportData.report || []}
            />
          </div>

          {/* Footer */}
          <div className="p-6 border-t bg-gray-50">
            <div className="flex justify-between items-center text-sm text-gray-600">
              <p>
                Tổng số dòng: {reportData.report?.length || 0}
              </p>
              <p>
                Báo cáo được tạo tự động bởi hệ thống quản lý kho
              </p>
            </div>
          </div>
        </div>
      )}

      {!reportData && !loading && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">
            Vui lòng chọn khoảng thời gian và nhấn "Tải báo cáo" để xem dữ liệu
          </p>
        </div>
      )}
    </div>
  );
}


