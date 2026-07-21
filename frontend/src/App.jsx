import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import StockIn from './pages/StockIn';
import StockOut from './pages/StockOut';
import RecordSale from './pages/RecordSale';
import UserManagement from './pages/UserManagement';
import CategoriesSuppliers from './pages/CategoriesSuppliers';
import ProductManagement from './pages/ProductManagement';
import PurchaseOrders from './pages/PurchaseOrders';
import Reports from './pages/Reports';
import ActivityLog from './pages/ActivityLog';
import ChangePassword from './pages/ChangePassword';
import NotFound from './pages/NotFound';
import SupplierDetail from './pages/SupplierDetail';
import Profile from './pages/Profile';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center text-slate-400">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<ProductManagement />} />
        <Route path="stock-in" element={<StockIn />} />
        <Route path="stock-out" element={<StockOut />} />
        <Route path="record-sale" element={<RecordSale />} />
        <Route path="purchase-orders" element={<PurchaseOrders />} />
        <Route path="reports" element={<Reports />} />
        <Route path="categories-suppliers" element={<CategoriesSuppliers />} />
        <Route path="suppliers/:id" element={<SupplierDetail />} />
        <Route path="users" element={<UserManagement />} />
        <Route path="activity-log" element={<ActivityLog />} />
        <Route path="change-password" element={<ChangePassword />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
