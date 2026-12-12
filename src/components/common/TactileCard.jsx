import React from 'react';

export default function TactileCard({
  children,
  highlight = false,
  interactive = false,
  className = '',
  onClick,
}) {
  const baseBg = highlight
    ? 'bg-[#FEF3C7] dark:bg-[#3F361C] border-[#FACC15] dark:border-[#CA8A04] text-[#1F2937] dark:text-[#FEF9C3]'
    : 'bg-[#F9FAFB] dark:bg-[#27272A] border-[#E5E7EB] dark:border-[#3F3F46] text-[#1F2937] dark:text-[#F4F4F5]';

  const interactiveClasses = interactive
    ? 'cursor-pointer transition-transform duration-150 hover:-translate-y-[2px] active:translate-y-[3px] active:shadow-[0_3px_0_0_#D1D5DB] dark:active:shadow-[0_3px_0_0_#09090B]'
    : '';

  return (
    <div
      onClick={onClick}
      className={[
        'rounded-[20px] border-2 p-5 shadow-[0_6px_0_0_#D1D5DB] dark:shadow-[0_6px_0_0_#09090B]',
        baseBg,
        interactiveClasses,
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}
