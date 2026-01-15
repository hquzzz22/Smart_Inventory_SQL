import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import { Plus } from "lucide-react";

export default function StockTaking() {
  const [stockTakings, setStockTakings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStockTakings();
  }, []);

  const fetchStockTakings = async () => {
    try {
      setLoading(true);
      const response = await api.get("/stock-taking");
      const data = response.data?.data;
      setStockTakings(Array.isArray(data) ? data : (data?.stockTakings || []));
    } catch (error) {
      console.error("Error fetching stock takings:", error);
      setStockTakings([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Mã phiếu", accessor: "code" },
    { header: "Ngày kiểm kê", accessor: "stockTakingDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
    { header: "Kho", accessor: "warehouse", render: (value) => value?.name || "-" },
    { header: "Trạng thái", accessor: "status" },
    { header: "Tổng chênh lệch", accessor: "totalDifference" },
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Kiểm kê</h1>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Tạo phiếu kiểm kê
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={stockTakings} />
      </div>
    </div>
  );
}

