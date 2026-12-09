import { useEffect, useMemo, useState } from 'react';
import { AmortizationSection } from './components/AmortizationSection';
import { CalculatorControls } from './components/CalculatorControls';
import { PaymentSummaryPanel } from './components/PaymentSummaryPanel';
import { QrShareSection } from './components/QrShareSection';
import { ScenarioComparison } from './components/ScenarioComparison';
import {
  DEFAULT_INPUTS,
  MortgageInputs,
  MortgageScenario,
  PRESET_SCENARIOS,
  calculateMortgage,
  decodeInputsFromSearch,
  encodeInputsToQuery,
} from './utils/mortgage';

const HERO_IMAGE = '/src/assets/images/hero_modern_home_1796854364245.jpg';
const LOGO_URL = '/assets/aistudio/QRMC_mark__square__1x_a2696c4f.png';
const SCENARIO_STORAGE_KEY = 'qrmc_saved_scenarios_v1';

function loadInitialScenarios(): MortgageScenario[] {
  if (typeof window === 'undefined') return PRESET_SCENARIOS;
  try {
    const raw = window.localStorage.getItem(SCENARIO_STORAGE_KEY);
    if (!raw) return PRESET_SCENARIOS;
    const parsed = JSON.parse(raw) as MortgageScenario[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 4);
    }
  } catch {
    // Ignore storage errors
  }
  return PRESET_SCENARIOS;
}

export default function App() {
  const [inputs, setInputs] = useState<MortgageInputs>(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      return decodeInputsFromSearch(window.location.search);
    }
    return DEFAULT_INPUTS;
  });

  const [scenarios, setScenarios] = useState<MortgageScenario[]>(loadInitialScenarios);
  const [justSavedScenario, setJustSavedScenario] = useState(false);
  const [heroImageError, setHeroImageError] = useState(false);

  const summary = useMemo(() => calculateMortgage(inputs), [inputs]);

  // Keep URL query string synchronized so browser URL and QR link stay identical
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setTimeout(() => {
      const qs = encodeInputsToQuery(inputs);
      const nextUrl = `${window.location.pathname}?${qs}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [inputs]);

  // Persist saved comparison scenarios in localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(scenarios));
    } catch {
      // Ignore storage errors
    }
  }, [scenarios]);

  const handleSaveCurrentScenario = () => {
    const label =
      inputs.shareNote?.trim() ||
      `${inputs.loanTermYears}-Yr ${inputs.loanType} @ ${inputs.interestRate.toFixed(2)}%`;

    const newScenario: MortgageScenario = {
      id: `scn-${Date.now()}`,
      name: label,
      inputs: { ...inputs },
      createdAt: Date.now(),
    };

    setScenarios((prev) => {
      const trimmed = prev.length >= 4 ? prev.slice(1) : prev;
      return [...trimmed, newScenario];
    });
    setJustSavedScenario(true);
    window.setTimeout(() => setJustSavedScenario(false), 2000);
  };

  const handleLoadScenario = (scenarioInputs: MortgageInputs) => {
    setInputs({ ...scenarioInputs });
    const el = document.getElementById('calculator');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDeleteScenario = (id: string) => {
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const handleResetScenarios = () => {
    setScenarios(PRESET_SCENARIOS);
  };

  const handleJumpToQr = () => {
    const el = document.getElementById('share-qr');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <img
              src={LOGO_URL}
              alt="QRMortgageCalculator QRMC logo"
              className="w-8 h-8 object-contain shrink-0"
            />
            <span>QRMortgageCalculator · QRMC</span>
          </a>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            aria-label="Primary Navigation"
          >
            <a
              href="#calculator"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Calculator
            </a>
            <a
              href="#amortization"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Amortization
            </a>
            <a
              href="#compare"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Compare
            </a>
            <a
              href="#share-qr"
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Share QR
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <a
              href="#share-qr"
              className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Get QR Link
            </a>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Backdrop Banner */}
        <section className="relative bg-slate-900 text-white overflow-hidden">
          {!heroImageError && (
            <img
              src={HERO_IMAGE}
              alt="Modern sunlit residential home exterior"
              referrerPolicy="no-referrer"
              onError={() => setHeroImageError(true)}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          )}
          <div
            className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-slate-900/55"
            aria-hidden="true"
          />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-24 sm:pt-16 sm:pb-28">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-medium text-teal-300 tracking-wide">
                Home Purchase &amp; Refinance Estimator · Amortization · QR Sharing
              </p>
              <h1
                className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mt-3 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Instant Mortgage Estimates with Shareable QR Quotes
              </h1>
              <p className="text-base sm:text-lg text-slate-200 mt-4 leading-relaxed max-w-xl">
                Calculate monthly principal, interest, taxes, PMI, insurance, and HOA in real time—then compare scenarios or generate a scannable QR code link.
              </p>
            </div>
          </div>
        </section>

        {/* Primary Calculator Workspace */}
        <section
          id="calculator"
          className="relative -mt-12 sm:-mt-16 pb-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7">
              <CalculatorControls
                inputs={inputs}
                summary={summary}
                onChange={setInputs}
                onReset={() => setInputs({ ...DEFAULT_INPUTS })}
              />
            </div>
            <div className="lg:col-span-5 flex">
              <div className="w-full flex flex-col">
                <PaymentSummaryPanel
                  inputs={inputs}
                  summary={summary}
                  onSaveScenario={handleSaveCurrentScenario}
                  onJumpToQr={handleJumpToQr}
                  justSavedScenario={justSavedScenario}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Amortization Chart & Annual / Monthly Schedules */}
        <AmortizationSection
          summary={summary}
          loanTermYears={inputs.loanTermYears}
        />

        {/* Side-by-Side Scenario Comparison */}
        <ScenarioComparison
          currentInputs={inputs}
          scenarios={scenarios}
          onSaveCurrent={handleSaveCurrentScenario}
          onLoadScenario={handleLoadScenario}
          onDeleteScenario={handleDeleteScenario}
          onResetScenarios={handleResetScenarios}
        />

        {/* QR Code Generator & Multi-Channel Share */}
        <QrShareSection
          inputs={inputs}
          summary={summary}
          onUpdateShareNote={(shareNote) => setInputs((prev) => ({ ...prev, shareNote }))}
        />
      </main>

      {/* Quiet Footer */}
      <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-start gap-3.5">
            <div className="bg-white p-1.5 rounded-lg shrink-0">
              <img
                src={LOGO_URL}
                alt="QRMortgageCalculator QRMC logo"
                className="w-8 h-8 object-contain"
              />
            </div>
            <div>
              <p className="text-sm font-bold text-white">
                QRMortgageCalculator - QRMC
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-md">
                Estimates are for planning purposes. Actual lender terms, APR, property tax assessments, and escrow requirements may vary.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
            <a href="#calculator" className="hover:text-white transition-colors whitespace-nowrap">
              Calculator
            </a>
            <a href="#amortization" className="hover:text-white transition-colors whitespace-nowrap">
              Amortization
            </a>
            <a href="#compare" className="hover:text-white transition-colors whitespace-nowrap">
              Compare Scenarios
            </a>
            <a href="#share-qr" className="hover:text-white transition-colors whitespace-nowrap">
              QR Generator
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
