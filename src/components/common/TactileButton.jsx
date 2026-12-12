import React from 'react';

const VARIANT_CLASSES = {
  primary:
    'bg-[#EF4444] text-white border-2 border-[#DC2626] shadow-[0_6px_0_0_#B91C1C] active:translate-y-[3px] active:shadow-[0_3px_0_0_#B91C1C]',
  secondary:
    'bg-[#3B82F6] text-white border-2 border-[#2563EB] shadow-[0_6px_0_0_#1D4ED8] active:translate-y-[3px] active:shadow-[0_3px_0_0_#1D4ED8]',
  success:
    'bg-[#22C55E] text-white border-2 border-[#16A34A] shadow-[0_6px_0_0_#15803D] active:translate-y-[3px] active:shadow-[0_3px_0_0_#15803D]',
  tertiary:
    'bg-[#FACC15] text-[#1F2937] border-2 border-[#EAB308] shadow-[0_6px_0_0_#CA8A04] active:translate-y-[3px] active:shadow-[0_3px_0_0_#CA8A04]',
  ghost:
    'bg-transparent text-[#EF4444] dark:text-[#FCA5A5] border-2 border-[#EF4444] shadow-[0_4px_0_0_#FCA5A5] dark:shadow-[0_4px_0_0_#7F1D1D] active:translate-y-[2px] active:shadow-[0_2px_0_0_#FCA5A5]',
  neutral:
    'bg-[#F9FAFB] dark:bg-[#27272A] text-[#1F2937] dark:text-[#F4F4F5] border-2 border-[#E5E7EB] dark:border-[#3F3F46] shadow-[0_6px_0_0_#D1D5DB] dark:shadow-[0_6px_0_0_#09090B] active:translate-y-[3px] active:shadow-[0_3px_0_0_#D1D5DB] dark:active:shadow-[0_3px_0_0_#09090B]',
};

const SIZE_CLASSES = {
  sm: 'min-h-[48px] px-4 text-sm',
  md: 'min-h-[52px] px-5 text-base',
  lg: 'min-h-[56px] px-6 text-lg',
};

export default function TactileButton({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  disabled = false,
  className = '',
  type = 'button',
  onClick,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={[
        'inline-flex items-center justify-center gap-2 font-display font-semibold rounded-[20px] transition-all duration-100 select-none focus:outline-none focus:ring-4 focus:ring-[#3B82F6]/35',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        fullWidth ? 'w-full' : '',
        disabled ? 'opacity-45 cursor-not-allowed active:translate-y-0 pointer-events-none' : 'cursor-pointer',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
