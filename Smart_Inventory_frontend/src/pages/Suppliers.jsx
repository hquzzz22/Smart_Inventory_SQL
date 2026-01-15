import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import { Plus } from "lucide-react";

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const response = await api.get("/suppliers");
      setSuppliers(response.data.data || []);
    } catch (error) {
      console.error("Error fetching suppliers:", error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Mã", accessor: "code" },
    { header: "Tên nhà cung cấp", accessor: "name" },
    { header: "Điện thoại", accessor: "phone" },
    { header: "Email", accessor: "email" },
    { header: "Địa chỉ", accessor: "address" },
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Nhà cung cấp</h1>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Thêm nhà cung cấp
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={suppliers} />
      </div>
    </div>
  );
}

