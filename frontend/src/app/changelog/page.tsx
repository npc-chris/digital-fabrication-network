import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowUpRight, ArrowLeft, Sparkle } from '@phosphor-icons/react/dist/ssr';

import LandingNavbar from '@/components/LandingNavbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Changelog • Digital Fabrication Network',
  description:
    'Product updates, platform releases, and engineering improvements across the Digital Fabrication Network.',
};

export default function ChangelogPage() {
  const headwayUrl = (process.env.NEXT_PUBLIC_HEADWAY_URL || '').trim();

  if (headwayUrl) {
    redirect(headwayUrl);
  }

  return (
    <div className="min-h-screen bg-[#f7f9fb] text-[#191c1e] antialiased">
      <LandingNavbar />

      <main className="pt-24 pb-20">
        <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#006098] hover:underline"
            >
              <ArrowLeft size={14} weight="bold" />
              <span>Back to Home</span>
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-8 shadow-sm sm:p-12">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-[#006098]">
              <Sparkle size={14} weight="duotone" />
              <span>Powered by Headway</span>
            </div>

            <h1 className="text-3xl font-black tracking-tight text-[#191c1e] sm:text-4xl">
              DFN Product Changelog
            </h1>
            <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-600">
              Release notes, new capabilities, and platform fixes across the Digital Fabrication Network are published on Headway.
            </p>

            <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-[#f7f9fb] p-6 text-sm text-slate-600">
              <p className="font-semibold text-[#191c1e]">Changelog feed not linked yet</p>
              <p className="mt-1.5">
                Set <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_HEADWAY_ACCOUNT_ID</code> (for the in-app widget) and{' '}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">NEXT_PUBLIC_HEADWAY_URL</code> (for automatic redirect to your Headway changelog page) in your environment variables.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="https://headwayapp.co"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#006098] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#004873]"
                >
                  <span>Open Headway</span>
                  <ArrowUpRight size={14} weight="bold" />
                </a>
                <Link
                  href="/blog"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <span>Read Field Notes</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
