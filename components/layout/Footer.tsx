import Image from 'next/image';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="relative mt-auto border-t border-white/[0.08] bg-[#141d19] text-gray-300 font-alliance">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-6 py-10 sm:px-8 md:flex-row md:items-center">
        {/* Brand & Logo */}
        <div className="flex items-center gap-3.5">
          <div className="relative h-10 w-10 shrink-0">
            <Image
              src="/favicons/LIGHT-GREEN-LOGO.svg"
              alt="Climora Logo"
              fill
              className="object-contain"
              unoptimized
            />
          </div>
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold tracking-tight text-[#ecefe8]">Climora</span>
              <span className="text-xs text-[#91b1a2]/80">© 2026</span>
            </div>
            <p className="text-xs text-[#91b1a2]">
              Climate Intelligence for Cooler, Healthier Cities
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-gray-400">
          <Link href="/dashboard" className="hover:text-emerald-300 transition-colors">
            Live Map
          </Link>
          <Link href="/analytics" className="hover:text-emerald-300 transition-colors">
            Analytics
          </Link>
          <Link href="/mitigation" className="hover:text-emerald-300 transition-colors">
            Mitigation
          </Link>
          <Link href="/reports" className="hover:text-emerald-300 transition-colors">
            Reports & HAP
          </Link>
          <Link href="/citizen" className="hover:text-emerald-300 transition-colors">
            Citizen Action
          </Link>
          <a
            href="https://github.com/hema-hema123/climora-dashboard"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
          >
            GitHub ↗
          </a>
        </div>

        {/* Team Credits */}
        <div className="text-xs text-gray-400 md:text-right">
          <p className="font-medium text-gray-300">Dept. of CS&E, SJMIT Chitradurga</p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            Hema S · Rakshitha M H · Sahana G S · Sagar K R
          </p>
        </div>
      </div>
    </footer>
  );
}
