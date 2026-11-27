import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import AdminDashboard from './pages/AdminDashboard';
import BaristaDashboard from './pages/BaristaDashboard';
import KasirDashboard from './pages/KasirDashboard';
import LaporanPage from './pages/LaporanPage';
import LoginPage from './pages/LoginPage';
import MejaPage from './pages/MejaPage';
import MenuPage from './pages/MenuPage';
import PelangganPage from './pages/PelangganPage';
import PembayaranPage from './pages/PembayaranPage';
import PemesananPage from './pages/PemesananPage';
import PenggunaPage from './pages/PenggunaPage';
import { getRoleHomeRoute } from './utils/format';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHomeRoute(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/pelanggan" element={<PelangganPage />} />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/kasir"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KASIR']}>
                <KasirDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/barista"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'BARISTA']}>
                <BaristaDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pesanan"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KASIR']}>
                <PemesananPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pembayaran"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KASIR']}>
                <PembayaranPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/meja"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KASIR']}>
                <MejaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/menu"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KASIR']}>
                <MenuPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/laporan"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'KASIR']}>
                <LaporanPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pengguna"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <PenggunaPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
