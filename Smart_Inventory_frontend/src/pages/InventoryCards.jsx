import { useState, useEffect } from "react";
import api from "../services/api";
import Table from "../components/Table";

export default function InventoryCards() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCards();
  }, []);

  const fetchCards = async () => {
    try {
      setLoading(true);
      const response = await api.get("/inventory-cards");
      const data = response.data?.data;
      setCards(Array.isArray(data) ? data : (data?.cards || []));
    } catch (error) {
      console.error("Error fetching cards:", error);
      setCards([]);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { header: "Ngày giao dịch", accessor: "transactionDate", render: (value) => value ? new Date(value).toLocaleDateString() : "-" },
    { header: "Sản phẩm", accessor: "product", render: (value) => value?.name || "-" },
    { header: "Kho", accessor: "warehouse", render: (value) => value?.name || "-" },
    { header: "Loại", accessor: "transactionType" },
    { header: "Nhập", accessor: "quantityIn" },
    { header: "Xuất", accessor: "quantityOut" },
    { header: "Tồn", accessor: "balance" },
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
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Thẻ kho</h1>
      <div className="bg-white rounded-lg shadow">
        <Table columns={columns} data={cards} />
      </div>
    </div>
  );
}

