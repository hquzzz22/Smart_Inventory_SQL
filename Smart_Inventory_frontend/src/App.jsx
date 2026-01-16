import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import ErrorBoundary from "./components/ErrorBoundary";
import MainLayout from "./components/Layout/MainLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Warehouses from "./pages/Warehouses";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Suppliers from "./pages/Suppliers";
import Agents from "./pages/Agents";
import Workshops from "./pages/Workshops";
import Users from "./pages/Users";
import PurchaseOrders from "./pages/PurchaseOrders";
import ProductionOrders from "./pages/ProductionOrders";
import GoodsReceipts from "./pages/GoodsReceipts";
import GoodsIssues from "./pages/GoodsIssues";
import StockTaking from "./pages/StockTaking";
import InventoryCards from "./pages/InventoryCards";
import Reports from "./pages/Reports";
import InventoryMovementReport from "./pages/InventoryMovementReport";

function AppRoutes() {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Dashboard />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/warehouses"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Warehouses />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Products />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/categories"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Categories />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/suppliers"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Suppliers />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/agents"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Agents />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/workshops"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Workshops />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute requiredRole="ADMIN">
            <MainLayout>
              <Users />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/purchase-orders"
        element={
          <ProtectedRoute>
            <MainLayout>
              <PurchaseOrders />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/production-orders"
        element={
          <ProtectedRoute>
            <MainLayout>
              <ProductionOrders />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/goods-receipts"
        element={
          <ProtectedRoute>
            <MainLayout>
              <GoodsReceipts />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/goods-issues"
        element={
          <ProtectedRoute>
            <MainLayout>
              <GoodsIssues />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/stock-taking"
        element={
          <ProtectedRoute>
            <MainLayout>
              <StockTaking />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/inventory-cards"
        element={
          <ProtectedRoute>
            <MainLayout>
              <InventoryCards />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/reports"
        element={
          <ProtectedRoute>
            <MainLayout>
              <Reports />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/inventory-movement-report"
        element={
          <ProtectedRoute>
            <MainLayout>
              <InventoryMovementReport />
            </MainLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;

