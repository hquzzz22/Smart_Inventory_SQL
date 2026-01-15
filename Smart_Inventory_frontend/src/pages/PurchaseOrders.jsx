import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";
import Button from "../components/Button";
import { Plus } from "lucide-react";

export default function PurchaseOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const response = await api.get("/purchase-orders");
      setOrders(response.data.data || []);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Số đơn", accessor: "code" },
    { header: "Ngày đặt", accessor: "orderDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
    { header: "Loại đơn", accessor: "orderType" },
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
        <h1 className="text-2xl font-bold text-gray-900">Quản lý Đơn đặt hàng</h1>
        <Button className="flex items-center gap-2">
          <Plus className="w-4 h-4" />
          Tạo đơn đặt hàng
        </Button>
      </div>

      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={orders} />
      </div>
    </div>
  );
}

