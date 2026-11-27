import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Coffee,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  ShoppingBag,
  Store,
  Table2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  {
    to: '/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['ADMIN'],
  },
  {
    to: '/kasir',
    label: 'Dashboard Kasir',
    icon: LayoutDashboard,
    roles: ['KASIR'],
  },
  {
    to: '/barista',
    label: 'Dashboard Barista',
    icon: Coffee,
    roles: ['ADMIN', 'BARISTA'],
  },
  {
    to: '/pesanan',
    label: 'Pesanan',
    icon: Utensils,
    roles: ['ADMIN', 'KASIR'],
  },
  {
    to: '/pembayaran',
    label: 'Pembayaran',
    icon: CreditCard,
    roles: ['ADMIN', 'KASIR'],
  },
  {
    to: '/meja',
    label: 'Meja',
    icon: Table2,
    roles: ['ADMIN', 'KASIR'],
  },
  {
    to: '/menu',
    label: 'Menu',
    icon: ShoppingBag,
    roles: ['ADMIN', 'KASIR'],
  },
  {
    to: '/laporan',
    label: 'Laporan',
    icon: BarChart3,
    roles: ['ADMIN', 'KASIR'],
  },
  {
    to: '/pengguna',
    label: 'Pengguna',
    icon: Users,
    roles: ['ADMIN'],
  },
  {
    to: '/pelanggan',
    label: 'Halaman Pelanggan',
    icon: Store,
    roles: ['ADMIN', 'PELANGGAN'],
  },
];

export default function AppLayout({ title, subtitle, headerActions, children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  const visibleNav = NAV_ITEMS.filter((item) => user && item.roles.includes(user.role));

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const timeFormatted = now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const dateFormatted = now.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const SidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#2B1810] via-[#24130C] to-[#1A0D08] text-[#F7EFE5]">
      <div className="p-5 flex flex-col items-center text-center border-b border-white/10">
        <div className="w-20 h-20 rounded-full p-1 bg-[#F7EFE5]/10 border border-[#E2CCB5]/30 shadow-lg mb-3">
          <img
            src="/assets/logo-bianconero.png"
            alt="Logo BIANCONERO Coffee Corner"
            className="w-full h-full object-contain rounded-full"
          />
        </div>
        <h1 className="font-extrabold tracking-wider text-lg text-[#FCF9F5]">BIANCONERO</h1>
        <p className="text-xs text-[#D7BEA5] font-medium">Coffee Corner</p>
        <p className="mt-1.5 text-[10px] italic text-[#C5A486] leading-snug px-2">
          “Budaya Ngopi tanpa Alkohol, tanpa Narkoba”
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-[#6D1D26] text-white shadow-md shadow-black/25'
                  : 'text-[#E6D5C3] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
          <p className="text-xs text-[#C5A486]">Masuk sebagai</p>
          <p className="text-sm font-semibold text-white truncate">{user?.nama}</p>
          <span className="inline-block mt-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full bg-[#6D1D26] text-white">
            {user?.role}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#F2D5CE] hover:bg-[#6D1D26]/60 hover:text-white transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7EFE5] text-[#2B1810]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print shadow-xl z-20">
        {SidebarContent}
      </aside>

      {/* Mobile/Tablet Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu"
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 text-white hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 bg-[#FCF9F5]/95 backdrop-blur border-b border-[#E2CCB5] px-4 sm:px-6 py-3 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden p-2 rounded-xl border border-[#E2CCB5] bg-[#F7EFE5] text-[#2B1810] hover:bg-[#EFE1D1]"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold text-[#2B1810] truncate">{title}</h2>
              {subtitle && <p className="text-xs text-[#7A5B47] truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            {headerActions}
            <div className="hidden sm:block text-right border-r border-[#E2CCB5] pr-4">
              <p className="text-sm font-bold text-[#2B1810] leading-none">{timeFormatted}</p>
              <p className="text-[11px] text-[#7A5B47] mt-1">{dateFormatted}</p>
            </div>
            <div className="flex items-center gap-2 bg-[#F7EFE5] border border-[#E2CCB5] rounded-full px-3 py-1.5">
              <div className="w-6 h-6 rounded-full bg-[#6D1D26] text-white text-xs font-bold flex items-center justify-center">
                {user?.nama?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <span className="hidden md:inline text-xs font-semibold text-[#2B1810]">
                {user?.role}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
