import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import { Plus } from "lucide-react";

export default function GoodsReceipts() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReceipts();
  }, []);

  const fetchReceipts = async () => {
    try {
      setLoading(true);
      const response = await api.get("/goods-receipts");
      // Backend trả về { success: true, data: [...] } hoặc { success: true, data: { receipts: [...] } }
      const data = response.data?.data;
      if (Array.isArray(data)) {
        setReceipts(data);
      } else if (data?.receipts) {
        setReceipts(data.receipts);
      } else {
        setReceipts([]);
      }
    } catch (error) {
      console.error("Error fetching receipts:", error);
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Số phiếu", accessor: "code" },
    { header: "Ngày nhập", accessor: "receiptDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
    { header: "Kho", accessor: "warehouse", render: (value) => value?.name || "-" },
    { header: "Nguồn", accessor: "sourceType" },
    { header: "Trạng thái", accessor: "status" },
    { header: "Tổng tiền", accessor: "totalAmount", render: (value) => `${value?.toLocaleString() || 0} đ` },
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Phiếu nhập</h1>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Tạo phiếu nhập
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={receipts} />
      </div>
    </div>
  );
}

