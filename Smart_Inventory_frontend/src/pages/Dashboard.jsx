import { useEffect, useState } from "react";
import api from "../services/api";
import {
  Package,
  Warehouse,
  ArrowDownCircle,
  ArrowUpCircle,
  TrendingUp,
  AlertCircle,
} from "lucide-react";

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalWarehouses: 0,
    totalReceipts: 0,
    totalIssues: 0,
    lowStockProducts: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [productsRes, warehousesRes, receiptsRes, issuesRes] =
        await Promise.all([
          api.get("/products?limit=1"),
          api.get("/warehouses"),
          api.get("/goods-receipts?limit=1"),
          api.get("/goods-issues?limit=1"),
        ]);

      // Backend trả về { success: true, data: { products, total, ... } }
      const totalProducts = productsRes.data?.data?.total || productsRes.data?.data?.products?.length || 0;
      const totalWarehouses = warehousesRes.data?.data?.length || warehousesRes.data?.data?.warehouses?.length || 0;
      const totalReceipts = receiptsRes.data?.data?.total || receiptsRes.data?.data?.receipts?.length || 0;
      const totalIssues = issuesRes.data?.data?.total || issuesRes.data?.data?.issues?.length || 0;

      // Lấy sản phẩm tồn kho thấp
      const lowStockRes = await api.get("/products");
      const products = lowStockRes.data?.data?.products || lowStockRes.data?.data || [];
      const lowStockProducts = products.filter(
        (p) => (p.currentStock || 0) <= (p.minStock || 0) && p.minStock > 0
      ).length || 0;

      setStats({
        totalProducts,
        totalWarehouses,
        totalReceipts,
        totalIssues,
        lowStockProducts,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      // Set default values on error
      setStats({
        totalProducts: 0,
        totalWarehouses: 0,
        totalReceipts: 0,
        totalIssues: 0,
        lowStockProducts: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Tổng sản phẩm",
      value: stats.totalProducts,
      icon: Package,
      color: "blue",
    },
    {
      title: "Tổng kho",
      value: stats.totalWarehouses,
      icon: Warehouse,
      color: "green",
    },
    {
      title: "Phiếu nhập",
      value: stats.totalReceipts,
      icon: ArrowDownCircle,
      color: "purple",
    },
    {
      title: "Phiếu xuất",
      value: stats.totalIssues,
      icon: ArrowUpCircle,
      color: "orange",
    },
    {
      title: "Sản phẩm tồn thấp",
      value: stats.lowStockProducts,
      icon: AlertCircle,
      color: "red",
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
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          const colorClasses = {
            blue: "bg-blue-500",
            green: "bg-green-500",
            purple: "bg-purple-500",
            orange: "bg-orange-500",
            red: "bg-red-500",
          };

          return (
            <div
              key={index}
              className="bg-white rounded-lg shadow p-6 border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 mb-1">{card.title}</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {card.value.toLocaleString()}
                  </p>
                </div>
                <div className={`${colorClasses[card.color]} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

