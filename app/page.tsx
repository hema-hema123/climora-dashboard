'use client';

import {
  ArrowRight,
  BarChart3,
  Building2,
  CheckCircle2,
  Droplets,
  Layers,
  MapPin,
  Satellite,
  Shield,
  TreeDeciduous,
  Trees,
  Users,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { AuthModal } from '@/components/auth/AuthModal';
import Footer from '@/components/layout/Footer';
import type { UserRole } from '@/types';
import dashboardImage from './dashboard/verdantimage.png';

const CAPABILITIES = [
  {
    icon: Satellite,
    title: 'NASA POWER Satellite Data',
    description: 'Live 2-metre air temperature (T2M, T2M_MAX, T2M_MIN) with 50 km rural baseline comparison.',
  },
  {
    icon: MapPin,
    title: '110+ Indian Cities',
    description: 'Metropolitan centers and Smart Cities Mission locations across all states and union territories.',
  },
  {
    icon: Layers,
    title: '2D & 3D GIS Heat Mapping',
    description: 'Interactive Leaflet heat zones with IMD/NDMA severity tiers plus WebGL Mapbox 3D extrusions.',
  },
  {
    icon: TreeDeciduous,
    title: 'Green Infrastructure Engine',
    description: 'Prioritised cooling interventions with INR cost estimates, canopy impact, and benefit scores.',
  },
  {
    icon: BarChart3,
    title: 'Trends & UHI Analytics',
    description: '30-day urban–rural differentials, 12-month average bar charts, and cross-city benchmarks.',
  },
  {
    icon: Shield,
    title: 'Policy-Ready Exports',
    description: 'Download structured CSV datasets, JSON schemas, PNG map snapshots, and printable PDF dossiers.',
  },
];

export default function LandingPage() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('government');

  // Compact Cooling Preview
  const [sandboxTrees, setSandboxTrees] = useState(true);
  const [sandboxRoofs, setSandboxRoofs] = useState(false);
  const [sandboxMisting, setSandboxMisting] = useState(false);

  const baseTemp = 43.9;
  const coolingOffset =
    (sandboxTrees ? 0.8 : 0) + (sandboxRoofs ? 0.6 : 0) + (sandboxMisting ? 0.5 : 0);
  const currentTemp = (baseTemp - coolingOffset).toFixed(1);
  const citizensProtected = Math.round(coolingOffset * 85000);

  const handleOpenAuth = (role: UserRole) => {
    setAuthRole(role);
    setAuthModalOpen(true);
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#090d11] text-gray-100 font-alliance overflow-x-clip">
      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[620px] -z-0 opacity-60"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 0%, rgba(16, 185, 129, 0.16) 0%, rgba(15, 23, 20, 0.0) 70%)',
        }}
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#090d11]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="relative h-8 w-8 shrink-0">
              <Image
                src="/favicons/LIGHT-GREEN-LOGO.svg"
                alt="Climora Logo"
                fill
                className="object-contain transition-transform group-hover:scale-105"
                unoptimized
                priority
              />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">Climora</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
            <Link
              href="/dashboard"
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              Live Map
            </Link>
            <Link
              href="/analytics"
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              Analytics
            </Link>
            <Link
              href="/mitigation"
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              Mitigation
            </Link>
            <Link
              href="/reports"
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              Reports
            </Link>
            <Link
              href="/citizen"
              className="rounded-full px-3.5 py-1.5 text-xs font-medium text-gray-300 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              Citizen
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAuth('citizen')}
              className="hidden sm:inline-flex items-center rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-gray-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              Citizen Portal
            </button>
            <button
              type="button"
              onClick={() => handleOpenAuth('government')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-gray-950 hover:bg-emerald-400 transition-colors cursor-pointer shadow-sm"
            >
              Launch Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-5 pt-16 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Urban Heat Island Intelligence Platform
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl leading-[1.08]">
              Climate Intelligence for{' '}
              <span className="text-emerald-400">Cooler, Healthier Cities</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-gray-400 sm:text-lg">
              Combine live NASA POWER satellite temperature data with OpenStreetMap context to
              detect urban heat hotspots, quantify UHI intensity across 110+ Indian cities, and
              prioritise costed green infrastructure interventions.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => handleOpenAuth('government')}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-gray-950 hover:bg-emerald-400 transition-all cursor-pointer shadow-lg shadow-emerald-950/50"
              >
                Enter Platform
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-6 py-3 text-sm font-medium text-gray-200 hover:bg-white/[0.08] hover:text-white transition-all"
              >
                Explore Live Map
              </Link>
            </div>
          </div>

          {/* Clean Framed Dashboard Preview */}
          <div className="mx-auto mt-14 max-w-6xl">
            <div className="overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0f161d] shadow-2xl shadow-black/50">
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-[#0b1016] px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <span className="text-[11px] text-gray-400">
                  climora.app / dashboard · Live Satellite Intelligence
                </span>
                <span className="text-[11px] font-medium text-emerald-400">NASA POWER</span>
              </div>
              <div className="relative aspect-[1141/460] w-full bg-[#090d11]">
                <Image
                  src={dashboardImage}
                  alt="Climora interactive urban heat island dashboard preview"
                  fill
                  className="object-cover object-top"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* Role Access Portals */}
        <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Role-Based Access
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Choose your workspace
              </h2>
            </div>
            <p className="max-w-md text-sm text-gray-400">
              Tailored controls, data granularity, and reporting workflows for every stakeholder.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Municipal Authority */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0f161d] p-6 transition-colors hover:border-emerald-500/40">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    Official
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">Municipal Planners</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-400">
                  For town planning authorities, municipal corporations, and disaster management cells.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    Heat Action Plan (HAP) dossiers
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    Budget simulation in INR (₹ Cr)
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    Ward-level intervention rollout
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOpenAuth('government')}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-gray-950 hover:bg-emerald-400 transition-colors cursor-pointer"
              >
                Enter Municipal Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Citizen Portal */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0f161d] p-6 transition-colors hover:border-sky-500/40">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
                    <Users className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                    Public
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">Citizens & Community</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-400">
                  For residents, commuters, and local community climate resilience groups.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
                    Shaded route & heat advisories
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
                    Nearest public cooling shelters
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-400" />
                    Local hotspot & shade reporting
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOpenAuth('citizen')}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/15 px-4 py-2.5 text-sm font-semibold text-sky-200 hover:bg-sky-500/25 transition-colors cursor-pointer"
              >
                Enter Citizen Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Researchers */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0f161d] p-6 transition-colors hover:border-purple-500/40">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400">
                    <Shield className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-medium text-purple-300">
                    Academic
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-white">Climate Researchers</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-400">
                  For atmospheric labs, university scholars, and urban climatologists.
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-gray-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-purple-400" />
                    NASA POWER daily & monthly feeds
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-purple-400" />
                    5×5 spatial heat grid sampling
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-purple-400" />
                    Raw CSV / JSON dataset export
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOpenAuth('researcher')}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/15 px-4 py-2.5 text-sm font-semibold text-purple-200 hover:bg-purple-500/25 transition-colors cursor-pointer"
              >
                Enter Research Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Interactive Cooling Simulation Preview */}
        <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0f161d] p-6 sm:p-8">
            <div className="flex flex-col gap-6 border-b border-white/[0.08] pb-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  Interactive Preview
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                  Simulate urban cooling in seconds
                </h2>
                <p className="mt-1.5 text-sm text-gray-400">
                  Toggle interventions below to estimate peak temperature reduction for Delhi.
                </p>
              </div>

              <div className="flex items-center gap-6 rounded-xl border border-white/[0.08] bg-[#090d11] px-5 py-3.5 shrink-0">
                <div>
                  <span className="block text-[11px] text-gray-400">Estimated Peak</span>
                  <span
                    className={`text-3xl font-bold tabular-nums ${
                      coolingOffset > 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {currentTemp}°C
                  </span>
                </div>
                <div className="h-10 w-px bg-white/[0.08]" />
                <div>
                  <span className="block text-[11px] text-gray-400">Net Reduction</span>
                  <span className="text-xl font-semibold tabular-nums text-white">
                    -{coolingOffset.toFixed(1)}°C
                  </span>
                  <span className="block text-[11px] text-emerald-400">
                    ~{citizensProtected.toLocaleString('en-IN')} protected
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setSandboxTrees(!sandboxTrees)}
                className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  sandboxTrees
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-white/[0.08] bg-[#090d11] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Trees className="h-5 w-5 text-emerald-400" />
                  <span className="text-xs font-semibold text-emerald-400">-0.8°C</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Roadside Shade Trees</p>
                  <p className="text-xs text-gray-400 mt-0.5">1,200 native canopy trees</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSandboxRoofs(!sandboxRoofs)}
                className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  sandboxRoofs
                    ? 'border-sky-500/50 bg-sky-500/10'
                    : 'border-white/[0.08] bg-[#090d11] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Building2 className="h-5 w-5 text-sky-400" />
                  <span className="text-xs font-semibold text-sky-400">-0.6°C</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">High-Albedo Cool Roofs</p>
                  <p className="text-xs text-gray-400 mt-0.5">Reflective municipal rooftops</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSandboxMisting(!sandboxMisting)}
                className={`flex flex-col gap-2 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  sandboxMisting
                    ? 'border-cyan-500/50 bg-cyan-500/10'
                    : 'border-white/[0.08] bg-[#090d11] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Droplets className="h-5 w-5 text-cyan-400" />
                  <span className="text-xs font-semibold text-cyan-400">-0.5°C</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Transit Misting Hubs</p>
                  <p className="text-xs text-gray-400 mt-0.5">Evaporative station cooling</p>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Core Capabilities Grid */}
        <section className="mx-auto max-w-7xl px-5 pt-10 pb-20 sm:px-8">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Platform Capabilities
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Built for real-world urban heat planning
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/[0.07] bg-[#0f161d]/70 p-5"
              >
                <item.icon className="h-5 w-5 text-emerald-400" />
                <h3 className="mt-3 text-sm font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-gray-400">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <Footer />

      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} defaultRole={authRole} />
    </div>
  );
}
