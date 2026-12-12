import React from 'react';

export default function ToastBanner({ toast, toastKey, floatingReactions = [] }) {
  const message = typeof toast === 'string' ? toast : toast?.message || '';
  const activeKey = toastKey ?? (typeof toast === 'object' ? toast?.id : message);

  return (
    <>
      {message && (
        <div
          role="status"
          aria-live="polite"
          style={{ top: 'calc(var(--app-safe-top, 0px) + 16px)' }}
          className="pointer-events-none fixed inset-x-0 md:absolute z-50 flex justify-center px-4"
        >
          <div
            key={activeKey}
            className="w-full max-w-[380px] rounded-[18px] bg-[#1F2937] dark:bg-[#F4F4F5] text-white dark:text-[#18181B] px-4 py-3 text-sm font-bold text-center shadow-[0_6px_16px_rgba(0,0,0,0.22)] animate-card-pop"
          >
            {message}
          </div>
        </div>
      )}

      {/* Floating Quick Reactions */}
      <div className="pointer-events-none absolute inset-x-0 bottom-28 z-40 overflow-hidden h-44">
        {floatingReactions.map((r) => (
          <div
            key={r.id}
            style={{ left: `${25 + (r.offset || 0) * 50}%` }}
            className="absolute bottom-0 -translate-x-1/2"
          >
            <div className="flex flex-col items-center animate-float-reaction">
              <span className="text-4xl drop-shadow-sm">{r.emoji}</span>
              {r.senderName && (
                <span className="mt-0.5 px-2 py-0.5 rounded-full bg-[#1F2937]/85 text-white text-[11px] font-bold whitespace-nowrap">
                  {r.senderName}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
