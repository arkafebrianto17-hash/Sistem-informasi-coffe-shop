export function formatRupiah(value) {
  const num = Number(value || 0);
  return 'Rp' + num.toLocaleString('id-ID');
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateShort(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Menunggu Pembayaran':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'Menunggu':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Diproses':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Selesai':
    case 'Lunas':
    case 'Tersedia':
    case 'Aktif':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Dibatalkan':
    case 'Gagal':
    case 'Terisi':
    case 'Nonaktif':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    case 'Pending':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    default:
      return 'bg-stone-100 text-stone-700 border-stone-200';
  }
}

export function getRoleHomeRoute(role) {
  switch (role) {
    case 'ADMIN':
      return '/admin';
    case 'KASIR':
      return '/kasir';
    case 'BARISTA':
      return '/barista';
    case 'PELANGGAN':
      return '/pelanggan';
    default:
      return '/login';
  }
}
