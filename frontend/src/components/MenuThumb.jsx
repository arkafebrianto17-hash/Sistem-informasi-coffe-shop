import { Coffee, CupSoda, Flame, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState } from 'react';

const CATEGORY_STYLE = {
  'Bianconero Coffee': {
    bg: 'bg-gradient-to-br from-[#3D2419] to-[#6D4533]',
    icon: Coffee,
    accent: 'text-[#F7EFE5]',
    tag: 'Signature',
  },
  'Black Coffee': {
    bg: 'bg-gradient-to-br from-[#1D0F0A] to-[#3D2419]',
    icon: Flame,
    accent: 'text-[#EBDCCB]',
    tag: 'Black',
  },
  'Non Coffee': {
    bg: 'bg-gradient-to-br from-[#58151D] to-[#842631]',
    icon: CupSoda,
    accent: 'text-[#FCF9F5]',
    tag: 'Fresh',
  },
  'Bianco Snack': {
    bg: 'bg-gradient-to-br from-[#7A4B2A] to-[#A66E3E]',
    icon: UtensilsCrossed,
    accent: 'text-[#FCF9F5]',
    tag: 'Snack',
  },
};

export default function MenuThumb({ item, size = 'md', className = '' }) {
  const [imageFailed, setImageFailed] = useState(false);
  const style = CATEGORY_STYLE[item?.kategori] || CATEGORY_STYLE['Bianconero Coffee'];
  const Icon = style.icon;

  useEffect(() => {
    setImageFailed(false);
  }, [item?.foto_url]);

  const sizeMap = {
    sm: 'w-11 h-11 rounded-xl',
    md: 'w-16 h-16 rounded-2xl',
    lg: 'w-full aspect-square h-auto sm:aspect-video sm:h-36 rounded-2xl',
  };

  if (item?.foto_url && !imageFailed) {
    return (
      <img
        src={item.foto_url}
        alt={item.nama_menu}
        loading="lazy"
        decoding="async"
        onError={() => setImageFailed(true)}
        className={`${sizeMap[size]} object-cover border border-[#E2CCB5] shadow-sm shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeMap[size]} ${style.bg} flex flex-col items-center justify-center relative overflow-hidden border border-[#E2CCB5]/50 shadow-sm shrink-0 ${className}`}
    >
      <div className="absolute -right-2 -bottom-2 w-10 h-10 rounded-full bg-white/10" />
      <Icon className={`${size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7'} ${style.accent}`} />
      {size === 'lg' && (
        <span className="mt-1.5 text-[11px] font-medium tracking-wide uppercase text-white/80">
          {item?.kategori}
        </span>
      )}
    </div>
  );
}
