import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import MainLayout from "./components/MainLayout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import SheetList from "./pages/SheetList";
import NewSheet from "./pages/NewSheet";
import SheetDetail from "./pages/SheetDetail";
import AssetManagement from "./pages/AssetManagement";
import UserManagement from "./pages/UserManagement";
import AuditLog from "./pages/AuditLog";
import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Routes KHÔNG có layout (Login, Register) */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Routes CÓ layout (tất cả trang còn lại) */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <SheetList />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/assets"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <AssetManagement />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/sheets/new"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <NewSheet />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/sheets/:id"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <SheetDetail />
                </MainLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <UserManagement />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/audit-logs"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <AuditLog />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
