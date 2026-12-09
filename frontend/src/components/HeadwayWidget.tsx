'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { Sparkle } from '@phosphor-icons/react';

declare global {
  interface Window {
    Headway?: {
      init: (config: {
        selector: string;
        account: string;
        trigger?: string;
        translations?: Record<string, string>;
        callbacks?: {
          onWidgetReady?: (widget: unknown) => void;
          onShowWidget?: () => void;
          onHideWidget?: () => void;
        };
      }) => void;
      show?: () => void;
      hide?: () => void;
    };
  }
}

const HEADWAY_ACCOUNT_ID = (process.env.NEXT_PUBLIC_HEADWAY_ACCOUNT_ID || '').trim();
const HEADWAY_URL = (process.env.NEXT_PUBLIC_HEADWAY_URL || '').trim();

const SELECTOR = '.dfn-headway-badge';
const TRIGGER = '.dfn-headway-trigger';

function initHeadwayWidget() {
  if (typeof window === 'undefined' || !HEADWAY_ACCOUNT_ID || !window.Headway) {
    return;
  }

  const badgeEl = document.querySelector(SELECTOR);
  if (!badgeEl) return;

  // Prevent duplicate badge mounts across client-side navigations
  if (badgeEl.getAttribute('data-headway-initialized') === 'true') {
    return;
  }

  try {
    window.Headway.init({
      selector: SELECTOR,
      trigger: TRIGGER,
      account: HEADWAY_ACCOUNT_ID,
      translations: {
        title: 'DFN Changelog',
        readMore: 'Read full update',
        labels: {
          new: 'New',
          improvement: 'Improvement',
          fix: 'Fix',
        },
      } as unknown as Record<string, string>,
    });
    badgeEl.setAttribute('data-headway-initialized', 'true');
  } catch {
    // Ignore double-init errors from Headway script
  }
}

export function HeadwayChangelogButton({ className = '' }: { className?: string }) {
  useEffect(() => {
    initHeadwayWidget();
  }, []);

  if (HEADWAY_ACCOUNT_ID) {
    return (
      <>
        <Script
          src="https://cdn.headwayapp.co/widget.js"
          strategy="afterInteractive"
          onLoad={initHeadwayWidget}
        />
        <button
          type="button"
          className={`dfn-headway-trigger relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-[#006098] ${className}`}
          aria-label="Open product changelog"
        >
          <Sparkle size={15} weight="duotone" className="text-[#006098]" />
          <span>Changelog</span>
          <span className="dfn-headway-badge inline-flex items-center" />
        </button>
      </>
    );
  }

  if (HEADWAY_URL) {
    return (
      <a
        href={HEADWAY_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-[#006098] ${className}`}
      >
        <Sparkle size={15} weight="duotone" className="text-[#006098]" />
        <span>Changelog</span>
      </a>
    );
  }

  return (
    <Link
      href="/changelog"
      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100/80 hover:text-[#006098] ${className}`}
    >
      <Sparkle size={15} weight="duotone" className="text-[#006098]" />
      <span>Changelog</span>
    </Link>
  );
}
