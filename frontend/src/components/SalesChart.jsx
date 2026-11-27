import { formatRupiah } from '../utils/format';

export function SalesLineChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="h-48 flex items-center justify-center text-sm text-[#7A5B47]">
        Belum ada data transaksi pada rentang waktu ini.
      </div>
    );
  }

  const width = 560;
  const height = 210;
  const padX = 44;
  const padY = 24;
  const maxVal = Math.max(...data.map((d) => d.total), 10000);
  const stepX = data.length > 1 ? (width - padX * 2) / (data.length - 1) : 0;

  const points = data.map((d, i) => {
    const x = data.length === 1 ? width / 2 : padX + i * stepX;
    const y = height - padY - ((d.total / maxVal) * (height - padY * 2));
    return { x, y, ...d };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`
      : '';

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[360px] h-52">
        <defs>
          <linearGradient id="bianconeroArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6D1D26" stopOpacity="0.30" />
            <stop offset="100%" stopColor="#6D1D26" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - padY - ratio * (height - padY * 2);
          const val = Math.round(maxVal * ratio);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - 16}
                y2={y}
                stroke="#E2CCB5"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text x={padX - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#7A5B47">
                {val >= 1000000
                  ? `${(val / 1000000).toFixed(1)}jt`
                  : val >= 1000
                    ? `${Math.round(val / 1000)}rb`
                    : val}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#bianconeroArea)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="#6D1D26" strokeWidth="3" strokeLinecap="round" />
        )}

        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="5" fill="#FCF9F5" stroke="#6D1D26" strokeWidth="2.5" />
            <title>{`${p.tanggal}: ${formatRupiah(p.total)}`}</title>
            <text x={p.x} y={height - 6} textAnchor="middle" fontSize="10" fill="#543324">
              {new Date(p.tanggal).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
              })}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SalesBarChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="h-52 flex items-center justify-center text-sm text-[#7A5B47]">
        Belum ada transaksi lunas pada periode yang dipilih.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.total), 10000);

  return (
    <div className="h-56 flex items-end gap-3 sm:gap-4 pt-6 pb-2 px-2 overflow-x-auto">
      {data.map((item, idx) => {
        const pct = Math.max(Math.round((item.total / maxVal) * 100), 6);
        return (
          <div key={idx} className="flex-1 min-w-[46px] flex flex-col items-center h-full justify-end group">
            <span className="text-[10px] font-semibold text-[#543324] mb-1 opacity-80 group-hover:opacity-100 whitespace-nowrap">
              {item.total >= 1000000
                ? `${(item.total / 1000000).toFixed(1)}jt`
                : `${Math.round(item.total / 1000)}k`}
            </span>
            <div className="w-full max-w-[44px] h-40 flex items-end">
              <div
                style={{ height: `${pct}%` }}
                title={`${item.label}: ${formatRupiah(item.total)} (${item.jumlah} transaksi)`}
                className="w-full rounded-t-xl bg-gradient-to-t from-[#58151D] to-[#842631] transition-all duration-300 group-hover:brightness-110 shadow-sm"
              />
            </div>
            <span className="mt-2 text-[11px] font-medium text-[#543324] whitespace-nowrap">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
