import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import { Plus } from "lucide-react";

export default function GoodsIssues() {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const response = await api.get("/goods-issues");
      const data = response.data?.data;
      setIssues(Array.isArray(data) ? data : (data?.issues || []));
    } catch (error) {
      console.error("Error fetching issues:", error);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Số phiếu", accessor: "code" },
    { header: "Ngày xuất", accessor: "issueDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
    { header: "Kho", accessor: "warehouse", render: (value) => value?.name || "-" },
    { header: "Loại xuất", accessor: "issueType" },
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Phiếu xuất</h1>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Tạo phiếu xuất
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={issues} />
      </div>
    </div>
  );
}

