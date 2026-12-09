import React, { useMemo } from 'react';
import { ArrowUpRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  MortgageInputs,
  MortgageScenario,
  calculateMortgage,
  formatCurrency,
} from '../utils/mortgage';

interface ScenarioComparisonProps {
  currentInputs: MortgageInputs;
  scenarios: MortgageScenario[];
  onSaveCurrent: () => void;
  onLoadScenario: (inputs: MortgageInputs) => void;
  onDeleteScenario: (id: string) => void;
  onResetScenarios: () => void;
}

const INTERIOR_BACKDROP =
  '/src/assets/images/interior_living_backdrop_1796854364222.jpg';

export const ScenarioComparison: React.FC<ScenarioComparisonProps> = ({
  currentInputs,
  scenarios,
  onSaveCurrent,
  onLoadScenario,
  onDeleteScenario,
  onResetScenarios,
}) => {
  const currentSummary = useMemo(
    () => calculateMortgage(currentInputs),
    [currentInputs]
  );

  const computedScenarios = useMemo(
    () =>
      scenarios.map((s) => ({
        ...s,
        summary: calculateMortgage(s.inputs),
      })),
    [scenarios]
  );

  const baselineInterest = currentSummary.totalInterestPaid;
  const baselineMonthly = currentSummary.totalMonthlyPayment;

  return (
    <section
      id="compare"
      className="relative py-16 overflow-hidden border-b border-slate-200"
    >
      {/* Atmospheric architectural interior background with high-contrast scrim */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <img
          src={INTERIOR_BACKDROP}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-50/92 backdrop-blur-[2px]" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
          <div>
            <p className="text-xs font-semibold text-teal-700 tracking-wide">
              Side-by-Side Comparison
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
              Compare Mortgage Scenarios
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Evaluate monthly cash flow against lifetime interest costs. Save your live estimate to compare different rates, terms, or down payments side by side.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onResetScenarios}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Presets
            </button>
            <button
              type="button"
              onClick={onSaveCurrent}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Save Current Estimate ({scenarios.length}/4)
            </button>
          </div>
        </div>

        {/* Comparison Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Live Calculator Column */}
          <div className="bg-white border-2 border-teal-700 rounded-xl p-5 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <span className="text-xs font-semibold text-teal-800">
                  Live Calculator
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Baseline
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 mt-3">
                {currentInputs.loanTermYears}-Yr {currentInputs.loanType} ({currentInputs.purpose})
              </h3>

              <div className="mt-4 pb-4 border-b border-slate-100">
                <p className="text-xs text-slate-500">Monthly Payment</p>
                <p className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                  {formatCurrency(currentSummary.totalMonthlyPayment, 2)}
                </p>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-1">
                  P&amp;I: {formatCurrency(currentSummary.monthlyPrincipalAndInterest, 2)}
                </p>
              </div>

              <dl className="space-y-2.5 pt-4 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Home Value</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(currentInputs.homeValue)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Down Payment</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(currentInputs.downPayment)} ({currentSummary.downPaymentPercent.toFixed(0)}%)
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Loan Amount</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(currentSummary.loanAmount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Interest Rate</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900">
                    {currentInputs.interestRate.toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Monthly PMI</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrency(currentSummary.monthlyPmi, 2)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
                  <dt className="text-slate-600 font-medium">Total Interest</dt>
                  <dd className="font-mono tabular-nums font-bold text-amber-700">
                    {formatCurrency(currentSummary.totalInterestPaid)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Payoff Date</dt>
                  <dd className="font-mono tabular-nums font-semibold text-slate-900">
                    {currentSummary.payoffDateLabel}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="pt-5 mt-5 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                Adjust sliders above to compare against saved options.
              </p>
            </div>
          </div>

          {/* Saved Scenarios */}
          {computedScenarios.map((scenario) => {
            const monthlyDiff = scenario.summary.totalMonthlyPayment - baselineMonthly;
            const interestDiff = scenario.summary.totalInterestPaid - baselineInterest;

            return (
              <div
                key={scenario.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <span className="text-xs font-medium text-slate-500 truncate">
                      {scenario.inputs.loanType} · {scenario.inputs.purpose}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteScenario(scenario.id)}
                      aria-label={`Remove ${scenario.name}`}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mt-3 line-clamp-2 min-h-[2.5rem]">
                    {scenario.name}
                  </h3>

                  <div className="mt-3 pb-4 border-b border-slate-100">
                    <p className="text-xs text-slate-500">Monthly Payment</p>
                    <p className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                      {formatCurrency(scenario.summary.totalMonthlyPayment, 2)}
                    </p>
                    <p className="text-xs font-mono tabular-nums mt-1">
                      {Math.abs(monthlyDiff) < 1 ? (
                        <span className="text-slate-500">Same as baseline</span>
                      ) : monthlyDiff < 0 ? (
                        <span className="text-teal-700 font-semibold">
                          {formatCurrency(Math.abs(monthlyDiff), 0)}/mo lower
                        </span>
                      ) : (
                        <span className="text-amber-700 font-semibold">
                          +{formatCurrency(monthlyDiff, 0)}/mo higher
                        </span>
                      )}
                    </p>
                  </div>

                  <dl className="space-y-2.5 pt-4 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Home Value</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(scenario.inputs.homeValue)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Down Payment</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(scenario.inputs.downPayment)} (
                        {scenario.summary.downPaymentPercent.toFixed(0)}%)
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Loan Amount</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(scenario.summary.loanAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Rate &amp; Term</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900">
                        {scenario.inputs.interestRate.toFixed(2)}% / {scenario.inputs.loanTermYears}y
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Monthly PMI</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(scenario.summary.monthlyPmi, 2)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 pt-2 border-t border-slate-100">
                      <dt className="text-slate-600 font-medium">Total Interest</dt>
                      <dd className="font-mono tabular-nums font-bold text-slate-900">
                        {formatCurrency(scenario.summary.totalInterestPaid)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-500">Interest vs Baseline</dt>
                      <dd
                        className={`font-mono tabular-nums font-semibold ${
                          interestDiff < -10
                            ? 'text-teal-700'
                            : interestDiff > 10
                            ? 'text-amber-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {Math.abs(interestDiff) < 10
                          ? 'Even'
                          : interestDiff < 0
                          ? `Saves ${formatCurrency(Math.abs(interestDiff))}`
                          : `+${formatCurrency(interestDiff)}`}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-5 mt-5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onLoadScenario(scenario.inputs)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Load into Calculator
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
