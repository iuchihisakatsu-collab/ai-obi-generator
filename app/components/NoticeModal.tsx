// app/components/NoticeModal.tsx
'use client';

import { useEffect } from 'react';
import { CURRENT_NOTICE } from '../lib/noticeConfig';
import { IROLAB_NAME, IROLAB_URL } from '../lib/constants';

interface NoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NoticeModal({ isOpen, onClose }: NoticeModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const secondaryLabel =
    CURRENT_NOTICE.secondaryCtaText || `格子・水玉・縞は姉妹サイト「${IROLAB_NAME}」へ`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={CURRENT_NOTICE.title}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/50 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-zinc-200 rounded-md shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* ヘッダー */}
        <div className="flex justify-between items-center px-4 py-3 border-b border-zinc-100 bg-zinc-50">
          <span className="text-[11px] font-black tracking-wider text-zinc-600">
            {CURRENT_NOTICE.category}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="p-1.5 hover:bg-zinc-200 rounded-full text-zinc-500 hover:text-zinc-950 transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* 本文 */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-5 text-left">
          <div className="space-y-2 text-center">
            {CURRENT_NOTICE.badge && (
              <span className="inline-block px-2.5 py-0.5 bg-[#8b1e2a] text-white text-[10px] font-black tracking-widest rounded-sm mb-1">
                {CURRENT_NOTICE.badge}
              </span>
            )}
            <h2 className="text-lg sm:text-xl font-black text-zinc-900 leading-snug">
              {CURRENT_NOTICE.title}
            </h2>
            <p className="text-xs font-bold text-zinc-500 leading-relaxed">
              {CURRENT_NOTICE.subtitle}
            </p>
          </div>

          {CURRENT_NOTICE.imageUrl && (
            <div className="w-full overflow-hidden border border-zinc-200 rounded">
              <img
                src={CURRENT_NOTICE.imageUrl}
                alt={CURRENT_NOTICE.title}
                className="w-full h-auto object-cover"
              />
            </div>
          )}

          <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed text-zinc-700">
            {CURRENT_NOTICE.body.map((paragraph, index) =>
              paragraph === '' ? (
                <div key={index} className="h-1" />
              ) : (
                <p key={index}>{paragraph}</p>
              )
            )}
          </div>

          {CURRENT_NOTICE.highlightBox && CURRENT_NOTICE.highlightBox.length > 0 && (
            <div className="p-3.5 bg-zinc-50 border border-zinc-200 border-l-4 border-l-zinc-950 rounded-r text-zinc-900 space-y-1.5 text-[11.5px] sm:text-xs font-bold leading-relaxed">
              {CURRENT_NOTICE.highlightBox.map((line, idx) =>
                line === '' ? <div key={idx} className="h-1" /> : <p key={idx}>{line}</p>
              )}
            </div>
          )}
        </div>

        {/* フッター（CTA ＆ イロラボ誘導リンク） */}
        <div className="p-4 bg-zinc-50 border-t border-zinc-100 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 bg-zinc-950 text-white text-xs sm:text-sm font-black tracking-wider rounded hover:bg-zinc-800 transition-colors shadow-sm"
          >
            {CURRENT_NOTICE.ctaText}
          </button>

          <a
            href={IROLAB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 px-3 bg-white border border-zinc-300 hover:border-zinc-900 hover:bg-zinc-100 text-zinc-700 hover:text-zinc-950 text-[11px] font-bold rounded transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <span>{secondaryLabel}</span>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <path d="M7 17L17 7" />
              <path d="M7 7h10v10" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
