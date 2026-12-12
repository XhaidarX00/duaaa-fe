import React from 'react';

export default function Avatar({ name = 'D', color = '#EF4444', size = 'md', className = '' }) {
  const initial = (name || 'D').trim().charAt(0).toUpperCase();
  const isLightBg = color.toUpperCase() === '#FACC15';

  const sizeMap = {
    sm: 'w-9 h-9 text-sm',
    md: 'w-12 h-12 text-lg',
    lg: 'w-16 h-16 text-2xl',
  };

  return (
    <div
      style={{ backgroundColor: color, color: isLightBg ? '#1F2937' : '#FFFFFF' }}
      className={[
        'rounded-full font-display font-bold flex items-center justify-center shrink-0 border-2 border-black/15 shadow-[0_3px_0_0_rgba(0,0,0,0.18)] select-none',
        sizeMap[size] || sizeMap.md,
        className,
      ].join(' ')}
    >
      {initial}
    </div>
  );
}
