import React from 'react';

export default function MobileFrame({
  children,
  isNight,
  nudgeShake,
  tmaMetrics = { isTelegram: false },
}) {
  const isTelegram = Boolean(tmaMetrics?.isTelegram);

  // Di dalam Telegram Mini App: lepas bingkai desktop & kunci ke viewportStableHeight + safe area
  if (isTelegram) {
    const heightStyle = tmaMetrics.viewportHeight
      ? `${tmaMetrics.viewportHeight}px`
      : 'var(--tg-viewport-stable-height, 100dvh)';

    const topPadding =
      tmaMetrics.safeTop > 0
        ? `${tmaMetrics.safeTop}px`
        : 'calc(var(--tg-safe-area-inset-top, 0px) + var(--tg-content-safe-area-inset-top, 0px))';

    const bottomPadding =
      tmaMetrics.safeBottom > 0
        ? `${tmaMetrics.safeBottom}px`
        : 'var(--tg-safe-area-inset-bottom, 0px)';

    return (
      <div
        className={[
          'tg-mini-app w-full overflow-hidden transition-colors duration-200',
          isNight ? 'dark bg-[#18181B]' : 'bg-[#FFFFFF]',
        ].join(' ')}
        style={{ height: heightStyle, '--app-safe-top': topPadding }}
      >
        <main
          className={[
            'relative w-full h-full bg-[#FFFFFF] dark:bg-[#18181B] text-[#1F2937] dark:text-[#F4F4F5] flex flex-col overflow-hidden',
            nudgeShake ? 'animate-nudge-shake' : '',
          ].join(' ')}
          style={{
            paddingTop: topPadding,
            paddingBottom: bottomPadding,
            paddingLeft: tmaMetrics.safeLeft ? `${tmaMetrics.safeLeft}px` : undefined,
            paddingRight: tmaMetrics.safeRight ? `${tmaMetrics.safeRight}px` : undefined,
          }}
        >
          {children}
        </main>
      </div>
    );
  }

  // Di browser web biasa: full-screen di HP, bingkai terpusat max-w-[430px] di Desktop
  return (
    <div
      className={[
        'min-h-[100dvh] w-full flex items-center justify-center md:py-6 md:px-6 transition-colors duration-200',
        isNight ? 'dark bg-[#09090B]' : 'bg-[#F3F4F6]',
      ].join(' ')}
    >
      <main
        className={[
          'relative w-full md:max-w-[430px] min-h-[100dvh] md:min-h-[820px] md:max-h-[900px] md:h-[90dvh] bg-[#FFFFFF] dark:bg-[#18181B] text-[#1F2937] dark:text-[#F4F4F5] flex flex-col overflow-hidden md:rounded-[32px] md:border-[3px] md:border-[#E5E7EB] dark:md:border-[#3F3F46] md:shadow-[0_12px_32px_rgba(0,0,0,0.16)]',
          nudgeShake ? 'animate-nudge-shake' : '',
        ].join(' ')}
      >
        {children}
      </main>
    </div>
  );
}
