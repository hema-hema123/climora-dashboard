'use client';

import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Droplets,
  Shield,
  Sparkles,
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

export default function LandingPage() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authRole, setAuthRole] = useState<UserRole>('government');

  // Interactive Front-Page Sandbox
  const [sandboxTrees, setSandboxTrees] = useState(false);
  const [sandboxRoofs, setSandboxRoofs] = useState(false);
  const [sandboxMisting, setSandboxMisting] = useState(false);

  const baseTemp = 43.9;
  const coolingOffset =
    (sandboxTrees ? 0.8 : 0) + (sandboxRoofs ? 0.6 : 0) + (sandboxMisting ? 0.5 : 0);
  const currentTemp = (baseTemp - coolingOffset).toFixed(1);
  const citizensSaved = Math.round(coolingOffset * 85000);

  const handleOpenAuth = (role: UserRole) => {
    setAuthRole(role);
    setAuthModalOpen(true);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip flex flex-col bg-[#ecefe8] text-[#1f2b26] font-alliance">
      {/* Subtle Original Map Background */}
      <div className="fixed inset-0 -z-0 pointer-events-none">
        <Image src="/MAP BG.svg" alt="" fill className="object-cover opacity-75" priority />
      </div>

      {/* Header */}
      <header className="sticky top-0 left-0 right-0 z-50 h-16 bg-[#1f2b26]/95 backdrop-blur-md border-b border-white/10 shadow-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 hover:opacity-90 transition-opacity">
            <div className="relative h-8 w-8 shrink-0">
              <Image
                src="/favicons/LIGHT-GREEN-LOGO.svg"
                alt="Climora Logo"
                fill
                className="object-contain"
                unoptimized
                priority
              />
            </div>
            <span className="font-alliance text-xl font-bold text-[#ecefe8] tracking-tight">
              Climora
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-5">
            <Link
              href="/dashboard"
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors"
            >
              Live Map
            </Link>
            <Link
              href="/analytics"
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors"
            >
              Analytics
            </Link>
            <Link
              href="/mitigation"
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors"
            >
              Mitigation
            </Link>
            <Link
              href="/reports"
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors"
            >
              Reports & HAP
            </Link>
            <Link
              href="/citizen"
              className="text-xs font-semibold text-gray-300 hover:text-white transition-colors"
            >
              Citizen Action
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAuth('citizen')}
              className="hidden sm:inline-flex items-center rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium px-3.5 py-2 text-xs transition-colors border border-white/15 cursor-pointer"
            >
              Citizen Portal
            </button>
            <button
              type="button"
              onClick={() => handleOpenAuth('government')}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-gray-950 font-bold px-4 py-2 text-xs transition-colors shadow-sm cursor-pointer"
            >
              Launch Platform
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl px-4 sm:px-8 pt-10 sm:pt-14 pb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1f2b26]/10 border border-[#1f2b26]/15 mb-4">
            <Sparkles className="h-3.5 w-3.5 text-[#1f2b26]" />
            <span className="text-[11px] font-bold text-[#1f2b26] tracking-wide uppercase">
              Urban Heat Island Intelligence Platform · 100+ Indian Cities
            </span>
          </div>

          <h1 className="font-alliance text-4xl sm:text-5xl md:text-6xl lg:text-[76px] leading-[1.04] text-[#1f2b26] tracking-tight lg:tracking-[-2.5px] max-w-4xl">
            <span className="block">
              the new <span className="text-[#010103] font-extrabold">blueprint</span>
            </span>
            <span className="block">for a climate resilient city.</span>
          </h1>

          <p className="mt-4 text-base sm:text-lg font-semibold text-[#1f2b26]/85">
            Climate Intelligence for Cooler, Healthier Cities
          </p>

          {/* Role Access Gate */}
          <div className="mt-9 max-w-6xl">
            <div className="mb-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1f2b26] bg-[#c0ffbd] px-2.5 py-0.5 rounded inline-block">
                Select Your Access Role to Enter
              </span>
              <p className="text-xs sm:text-sm text-gray-700 mt-1.5 font-medium">
                Verify your role to open tailored dashboard controls, live NASA POWER layers, and action plans:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {/* Government Portal Card */}
              <div className="bg-[#1f2b26] text-white rounded-2xl p-5 sm:p-6 border border-[#1f2b26] hover:border-emerald-400/70 transition-all shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Official Tier
                    </span>
                  </div>
                  <h3 className="font-alliance text-lg font-bold text-white mb-1.5">
                    Municipal Authority & Urban Planners
                  </h3>
                  <p className="text-xs text-gray-300 leading-relaxed mb-4">
                    For MCD, BBMP, Town Planning Authorities, and Disaster Management Cells (SDMA).
                  </p>
                  <ul className="text-xs text-gray-300 space-y-2 mb-6">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      Statutory Heat Action Plan (HAP) Dossiers
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      Municipal Budget Simulation (₹ Cr)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      Ward Project Rollout Sanctions
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('government')}
                  className="w-full bg-emerald-400 hover:bg-emerald-300 text-gray-950 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  Verify & Enter Municipal Portal
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Citizen Portal Card */}
              <div className="bg-white/95 text-gray-950 rounded-2xl p-5 sm:p-6 border border-[#1f2b26]/15 hover:border-sky-500/70 transition-all shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="p-2.5 rounded-xl bg-sky-100 text-sky-700">
                      <Users className="h-5 w-5" />
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200">
                      Public Tier
                    </span>
                  </div>
                  <h3 className="font-alliance text-lg font-bold text-gray-950 mb-1.5">
                    Citizens & Community Action
                  </h3>
                  <p className="text-xs text-gray-600 leading-relaxed mb-4">
                    For residents, community advocates, and local environmental volunteer groups.
                  </p>
                  <ul className="text-xs text-gray-700 space-y-2 mb-6">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0" />
                      Shaded Walk Navigator & Cool Routes
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0" />
                      Find Nearest AC Municipal Shelters
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-sky-600 shrink-0" />
                      1-Click Hotspot & Shade Reporting
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('citizen')}
                  className="w-full bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  Verify & Enter Citizen Portal
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Researcher Portal Card */}
              <div className="bg-white/95 text-gray-950 rounded-2xl p-5 sm:p-6 border border-[#1f2b26]/15 hover:border-purple-500/70 transition-all shadow-lg flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                      <Shield className="h-5 w-5" />
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">
                      Academic Tier
                    </span>
                  </div>
                  <h3 className="font-alliance text-lg font-bold text-gray-950 mb-1.5">
                    Climate Scientists & Researchers
                  </h3>
                  <p className="text-xs text-gray-600 leading-relaxed mb-4">
                    For atmospheric research labs, IIT/IISc scholars, and urban meteorologists.
                  </p>
                  <ul className="text-xs text-gray-700 space-y-2 mb-6">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-purple-600 shrink-0" />
                      NASA POWER Telemetry Observations
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-purple-600 shrink-0" />
                      5×5 Spatial Grid & NDVI Overlays
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-purple-600 shrink-0" />
                      Raw CSV / JSON Dataset Export
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenAuth('researcher')}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  Verify & Enter Research Portal
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Interactive Live Cooling Sandbox */}
            <div className="mt-6 bg-[#1f2b26] text-white rounded-2xl p-5 sm:p-6 border border-white/10 shadow-xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4 mb-4">
                <div>
                  <span className="text-[10px] font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/30 inline-block mb-1.5">
                    Interactive Cooling Sandbox
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-white">
                    Try an Action Plan: Simulate urban cooling in real time
                  </h3>
                  <p className="text-xs text-gray-300 mt-0.5">
                    Toggle interventions to estimate surface heat reduction for Delhi.
                  </p>
                </div>

                <div className="flex items-center gap-4 bg-black/30 px-4 py-2.5 rounded-xl border border-white/10 shrink-0">
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-semibold text-gray-400 block">
                      Delhi Peak Heat
                    </span>
                    <span
                      className={`text-2xl font-bold tabular-nums ${
                        coolingOffset > 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {currentTemp}°C
                    </span>
                  </div>
                  {coolingOffset > 0 && (
                    <div className="border-l border-white/10 pl-4">
                      <span className="text-[10px] uppercase font-semibold text-emerald-400 block">
                        Cooling Drop
                      </span>
                      <span className="text-xl font-bold tabular-nums text-emerald-300">
                        -{coolingOffset.toFixed(1)}°C
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setSandboxTrees(!sandboxTrees)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    sandboxTrees
                      ? 'bg-emerald-500/15 border-emerald-400/70'
                      : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Trees className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-400">-0.8°C</span>
                  </div>
                  <p className="text-xs font-bold text-white">1. Plant 1,200 Shade Trees</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Expands roadside canopy cover</p>
                </button>

                <button
                  type="button"
                  onClick={() => setSandboxRoofs(!sandboxRoofs)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    sandboxRoofs
                      ? 'bg-sky-500/15 border-sky-400/70'
                      : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Building2 className="h-4 w-4 text-sky-400" />
                    <span className="text-xs font-bold text-sky-400">-0.6°C</span>
                  </div>
                  <p className="text-xs font-bold text-white">2. Solar-Reflective Cool Roofs</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Reflects rooftop solar heat</p>
                </button>

                <button
                  type="button"
                  onClick={() => setSandboxMisting(!sandboxMisting)}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    sandboxMisting
                      ? 'bg-cyan-500/15 border-cyan-400/70'
                      : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <Droplets className="h-4 w-4 text-cyan-400" />
                    <span className="text-xs font-bold text-cyan-400">-0.5°C</span>
                  </div>
                  <p className="text-xs font-bold text-white">3. Water Misting Cannons</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Transit hub evaporative mist</p>
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <span className="text-gray-300">
                  {coolingOffset > 0 ? (
                    <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      Simulated Impact: ~{citizensSaved.toLocaleString('en-IN')} residents protected from severe heat stress.
                    </span>
                  ) : (
                    'Select any intervention above to preview cooling impact.'
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => handleOpenAuth('government')}
                  className="bg-emerald-400 hover:bg-emerald-300 text-gray-950 font-bold px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                >
                  Launch Full Platform
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Live Platform Preview Section */}
        <section className="mx-auto max-w-7xl px-4 sm:px-8 pt-6 pb-16 border-t border-[#1f2b26]/10">
          <div className="max-w-6xl">
            <h2 className="font-alliance text-3xl sm:text-5xl text-[#1f2b26] tracking-tight mb-6">
              live platform preview
            </h2>

            <div className="relative w-full aspect-[1141/412] rounded-2xl overflow-hidden shadow-2xl border border-[#1f2b26]/15 bg-[#090d11]">
              <Image
                src={dashboardImage}
                alt="Climora Dashboard - Indian cities heat intelligence"
                fill
                className="object-cover"
              />
            </div>

            <div className="mt-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="text-xs sm:text-sm leading-relaxed text-[#1f2b26]">
                <p className="font-bold">Climora GIS Heat Intelligence · Indian Metropolitan Coverage</p>
                <p className="text-gray-700">
                  Active monitoring across Delhi, Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata, and 100+ Indian cities.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="px-4 py-2.5 bg-[#1f2b26] hover:bg-black text-white font-semibold rounded-xl text-xs transition-colors shadow-md shrink-0 inline-flex items-center gap-1.5"
              >
                Open Interactive Live Map
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Role Verification & Authentication Dialog */}
      <AuthModal open={authModalOpen} onOpenChange={setAuthModalOpen} defaultRole={authRole} />
    </div>
  );
}
