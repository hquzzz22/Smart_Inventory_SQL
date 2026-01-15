import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import { FileText } from "lucide-react";

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await api.get("/reports");
      const data = response.data?.data;
      setReports(Array.isArray(data) ? data : (data?.reports || []));
    } catch (error) {
      console.error("Error fetching reports:", error);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Mã báo cáo", accessor: "code" },
    { header: "Loại báo cáo", accessor: "reportType" },
    { header: "Kho", accessor: "warehouse", render: (value) => value?.name || "Tất cả" },
    { header: "Từ ngày", accessor: "startDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
    { header: "Đến ngày", accessor: "endDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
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
        <h1 className="text-2xl font-bold text-gray-900">Báo cáo Tồn kho</h1>
        <Button className="flex items-center gap-2">
          <FileText className="w-4 h-4" />
          Tạo báo cáo
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={reports} />
      </div>
    </div>
  );
}

