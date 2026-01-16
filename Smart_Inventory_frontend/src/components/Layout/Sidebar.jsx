import {
  LayoutDashboard,
  Package,
  Warehouse,
  FolderTree,
  Truck,
  Users,
  ShoppingCart,
  ArrowDownCircle,
  ArrowUpCircle,
  FileText,
  ClipboardList,
  BarChart3,
  UserCog,
  Factory,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const menuItems = [
  { path: "/", icon: LayoutDashboard, label: "Dashboard", roles: ["ALL"] },
  {
    path: "/warehouses",
    icon: Warehouse,
    label: "Kho hàng",
    roles: ["ADMIN", "MANAGER"],
  },
  {
    path: "/products",
    icon: Package,
    label: "Sản phẩm",
    roles: ["ALL"],
  },
  {
    path: "/categories",
    icon: FolderTree,
    label: "Danh mục",
    roles: ["ADMIN", "MANAGER"],
  },
  {
    path: "/suppliers",
    icon: Truck,
    label: "Nhà cung cấp",
    roles: ["ADMIN", "MANAGER", "SUPPLY"],
  },
  {
    path: "/agents",
    icon: Users,
    label: "Đại lý",
    roles: ["ADMIN", "MANAGER", "SALES"],
  },
  {
    path: "/workshops",
    icon: Factory,
    label: "Phân xưởng",
    roles: ["ADMIN", "MANAGER", "SUPPLY"],
  },
  {
    path: "/users",
    icon: UserCog,
    label: "Người dùng",
    roles: ["ADMIN"],
  },
  {
    path: "/purchase-orders",
    icon: ShoppingCart,
    label: "Đơn đặt hàng",
    roles: ["ADMIN", "MANAGER", "SUPPLY", "DIRECTOR"],
  },
  {
    path: "/production-orders",
    icon: Factory,
    label: "Lệnh sản xuất",
    roles: ["ADMIN", "DIRECTOR"],
  },
  {
    path: "/goods-receipts",
    icon: ArrowDownCircle,
    label: "Phiếu nhập",
    roles: ["ALL"],
  },
  {
    path: "/goods-issues",
    icon: ArrowUpCircle,
    label: "Phiếu xuất",
    roles: ["ALL"],
  },
  {
    path: "/stock-taking",
    icon: ClipboardList,
    label: "Kiểm kê",
    roles: ["ADMIN", "MANAGER", "WAREHOUSE_KEEPER"],
  },
  {
    path: "/inventory-cards",
    icon: FileText,
    label: "Thẻ kho",
    roles: ["ALL"],
  },
  {
    path: "/reports",
    icon: BarChart3,
    label: "Báo cáo",
    roles: ["ADMIN", "MANAGER", "ACCOUNTANT"],
  },
  {
    path: "/inventory-movement-report",
    icon: FileText,
    label: "Báo cáo biến động kho",
    roles: ["ADMIN", "MANAGER", "DIRECTOR"],
  },
];

export default function Sidebar() {
  const { user } = useAuth();

  const filteredMenuItems = menuItems.filter((item) => {
    if (item.roles.includes("ALL")) return true;
    return item.roles.includes(user?.role);
  });

  return (
    <aside className="w-64 bg-gray-900 h-full flex flex-col">
      <nav className="p-4 flex-1 overflow-y-auto">
        <ul className="space-y-2">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
                    }`
                  }
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
