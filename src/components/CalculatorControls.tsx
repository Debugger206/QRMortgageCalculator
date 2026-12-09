import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  LoanPurpose,
  LoanType,
  MONTH_NAMES,
  MortgageInputs,
  MortgageSummary,
  formatCurrency,
} from '../utils/mortgage';

interface CalculatorControlsProps {
  inputs: MortgageInputs;
  summary: MortgageSummary;
  onChange: (next: MortgageInputs) => void;
  onReset: () => void;
}

const LOAN_TYPES: LoanType[] = ['Conventional', 'FHA', 'VA', 'USDA', 'Jumbo'];
const LOAN_PURPOSES: LoanPurpose[] = ['Buy', 'Refi'];
const TERM_PRESETS = [10, 15, 20, 30];

export const CalculatorControls: React.FC<CalculatorControlsProps> = ({
  inputs,
  summary,
  onChange,
  onReset,
}) => {
  const update = (patch: Partial<MortgageInputs>) => {
    onChange({ ...inputs, ...patch });
  };

  const handleHomeValueChange = (val: number) => {
    const safeHv = Math.max(25000, Math.min(5000000, Number.isFinite(val) ? val : 0));
    // Preserve current down payment percentage cleanly when sliding Home Value
    const ratio = inputs.homeValue > 0 ? inputs.downPayment / inputs.homeValue : 0.2;
    const nextDp = Math.round((safeHv * ratio) / 100) * 100;
    update({
      homeValue: safeHv,
      downPayment: Math.min(safeHv, Math.max(0, nextDp)),
    });
  };

  const handleDownPaymentDollarChange = (val: number) => {
    const safeDp = Math.max(0, Math.min(inputs.homeValue, Number.isFinite(val) ? val : 0));
    update({ downPayment: safeDp });
  };

  const handleDownPaymentPercentChange = (pct: number) => {
    const safePct = Math.max(0, Math.min(95, Number.isFinite(pct) ? pct : 0));
    update({ downPayment: Math.round((inputs.homeValue * safePct) / 100) });
  };

  const handleLoanAmountChange = (loanVal: number) => {
    const safeLoan = Math.max(0, Math.min(inputs.homeValue, Number.isFinite(loanVal) ? loanVal : 0));
    update({ downPayment: Math.max(0, inputs.homeValue - safeLoan) });
  };

  const years = Array.from({ length: 15 }, (_, idx) => 2024 + idx);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Loan Parameters
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Adjust sliders or enter exact figures for real-time payment updates
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Defaults
        </button>
      </div>

      {/* Buy or Refi + Loan Type */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-6 pb-6 border-b border-slate-100">
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Buy or Refi
          </span>
          <div
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Buy or Refinance"
          >
            {LOAN_PURPOSES.map((purpose) => {
              const active = inputs.purpose === purpose;
              return (
                <button
                  key={purpose}
                  type="button"
                  onClick={() => update({ purpose })}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {purpose === 'Buy' ? 'Buy Home' : 'Refi'}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="loan-type-select"
            className="block text-xs font-semibold text-slate-700 mb-2"
          >
            Loan Type
          </label>
          <select
            id="loan-type-select"
            value={inputs.loanType}
            onChange={(e) => update({ loanType: e.target.value as LoanType })}
            className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700 transition-colors"
          >
            {LOAN_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Home Value, Down Payment ($ & %), Loan Amount */}
      <div className="space-y-6 pt-6 pb-6 border-b border-slate-100">
        {/* Home Value */}
        <div>
          <div className="flex items-center justify-between gap-4 mb-2">
            <label
              htmlFor="home-value-input"
              className="text-sm font-semibold text-slate-800"
            >
              Home Value
            </label>
            <div className="relative w-40">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                $
              </span>
              <input
                id="home-value-input"
                type="number"
                min={25000}
                max={5000000}
                step={5000}
                value={inputs.homeValue}
                onChange={(e) => handleHomeValueChange(Number(e.target.value))}
                className="w-full pl-7 pr-3 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
            </div>
          </div>
          <input
            type="range"
            aria-label="Home Value Slider"
            min={50000}
            max={2000000}
            step={5000}
            value={Math.min(2000000, inputs.homeValue)}
            onChange={(e) => handleHomeValueChange(Number(e.target.value))}
            className="qrmc-slider"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-1.5">
            <span>$50K</span>
            <span>$500K</span>
            <span>$1M</span>
            <span>$2M</span>
          </div>
        </div>

        {/* Down Payment ($ and %) */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <label
              htmlFor="down-payment-input"
              className="text-sm font-semibold text-slate-800"
            >
              Down Payment
            </label>
            <div className="flex items-center gap-2">
              <div className="relative w-32">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  $
                </span>
                <input
                  id="down-payment-input"
                  type="number"
                  min={0}
                  max={inputs.homeValue}
                  step={1000}
                  value={Math.round(inputs.downPayment)}
                  onChange={(e) => handleDownPaymentDollarChange(Number(e.target.value))}
                  className="w-full pl-7 pr-2.5 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
              </div>
              <div className="relative w-24">
                <input
                  id="down-payment-pct"
                  aria-label="Down Payment Percentage"
                  type="number"
                  min={0}
                  max={95}
                  step={0.5}
                  value={Number(summary.downPaymentPercent.toFixed(1))}
                  onChange={(e) => handleDownPaymentPercentChange(Number(e.target.value))}
                  className="w-full pl-2.5 pr-7 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                  %
                </span>
              </div>
            </div>
          </div>
          <input
            type="range"
            aria-label="Down Payment Percentage Slider"
            min={0}
            max={60}
            step={1}
            value={Math.min(60, Math.round(summary.downPaymentPercent))}
            onChange={(e) => handleDownPaymentPercentChange(Number(e.target.value))}
            className="qrmc-slider"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-1.5">
            <span>0%</span>
            <span>10%</span>
            <span>20%</span>
            <span>40%</span>
            <span>60%</span>
          </div>
        </div>

        {/* Loan Amount */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div>
            <label
              htmlFor="loan-amount-input"
              className="block text-sm font-semibold text-slate-800"
            >
              Loan Amount
            </label>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              LTV {summary.ltvPercent.toFixed(1)}%
            </span>
          </div>
          <div className="relative w-44">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
              $
            </span>
            <input
              id="loan-amount-input"
              type="number"
              min={0}
              max={inputs.homeValue}
              step={1000}
              value={Math.round(summary.loanAmount)}
              onChange={(e) => handleLoanAmountChange(Number(e.target.value))}
              className="w-full pl-7 pr-3 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            />
          </div>
        </div>
      </div>

      {/* Interest Rate, Loan Term, Start Date */}
      <div className="space-y-6 pt-6 pb-6 border-b border-slate-100">
        {/* Interest Rate */}
        <div>
          <div className="flex items-center justify-between gap-4 mb-2">
            <label
              htmlFor="interest-rate-input"
              className="text-sm font-semibold text-slate-800"
            >
              Interest Rate
            </label>
            <div className="relative w-32">
              <input
                id="interest-rate-input"
                type="number"
                min={0}
                max={20}
                step={0.01}
                value={inputs.interestRate}
                onChange={(e) =>
                  update({
                    interestRate: Math.max(0, Math.min(20, Number(e.target.value) || 0)),
                  })
                }
                className="w-full pl-3 pr-7 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                %
              </span>
            </div>
          </div>
          <input
            type="range"
            aria-label="Interest Rate Slider"
            min={2}
            max={12}
            step={0.05}
            value={Math.min(12, Math.max(2, inputs.interestRate))}
            onChange={(e) => update({ interestRate: Number(e.target.value) })}
            className="qrmc-slider"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-1.5">
            <span>2%</span>
            <span>5%</span>
            <span>6.5%</span>
            <span>9%</span>
            <span>12%</span>
          </div>
        </div>

        {/* Loan Term */}
        <div>
          <div className="flex items-center justify-between gap-4 mb-2">
            <label
              htmlFor="loan-term-input"
              className="text-sm font-semibold text-slate-800"
            >
              Loan Term
            </label>
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {TERM_PRESETS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => update({ loanTermYears: term })}
                    className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inputs.loanTermYears === term
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {term}y
                  </button>
                ))}
              </div>
              <div className="relative w-28">
                <input
                  id="loan-term-input"
                  type="number"
                  min={1}
                  max={40}
                  step={1}
                  value={inputs.loanTermYears}
                  onChange={(e) =>
                    update({
                      loanTermYears: Math.max(1, Math.min(40, Math.round(Number(e.target.value) || 1))),
                    })
                  }
                  className="w-full pl-3 pr-11 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                  yrs
                </span>
              </div>
            </div>
          </div>
          <input
            type="range"
            aria-label="Loan Term Slider"
            min={5}
            max={40}
            step={1}
            value={Math.min(40, Math.max(5, inputs.loanTermYears))}
            onChange={(e) => update({ loanTermYears: Number(e.target.value) })}
            className="qrmc-slider"
          />
          <div className="flex justify-between text-[11px] text-slate-400 font-mono tabular-nums mt-1.5">
            <span>5 yrs</span>
            <span>15 yrs</span>
            <span>20 yrs</span>
            <span>30 yrs</span>
            <span>40 yrs</span>
          </div>
        </div>

        {/* Start Date */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="text-sm font-semibold text-slate-800">Start Date</span>
          <div className="flex items-center gap-2">
            <select
              aria-label="Start Month"
              value={inputs.startMonth}
              onChange={(e) => update({ startMonth: Number(e.target.value) })}
              className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              aria-label="Start Year"
              value={inputs.startYear}
              onChange={(e) => update({ startYear: Number(e.target.value) })}
              className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Taxes, PMI, Insurance, HOA */}
      <div className="space-y-5 pt-6">
        <h3 className="text-xs font-semibold text-slate-500 tracking-wide">
          Taxes, Insurance &amp; Escrow
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Property Tax */}
          <div>
            <label
              htmlFor="property-tax-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Property Tax ($/yr)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                $
              </span>
              <input
                id="property-tax-input"
                type="number"
                min={0}
                max={100000}
                step={100}
                value={inputs.propertyTaxAnnual}
                onChange={(e) =>
                  update({ propertyTaxAnnual: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full pl-7 pr-10 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                /yr
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              {formatCurrency(summary.monthlyPropertyTax, 0)}/mo
            </p>
          </div>

          {/* Home Insurance */}
          <div>
            <label
              htmlFor="home-ins-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Home Insurance ($/yr)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                $
              </span>
              <input
                id="home-ins-input"
                type="number"
                min={0}
                max={50000}
                step={100}
                value={inputs.homeInsuranceAnnual}
                onChange={(e) =>
                  update({ homeInsuranceAnnual: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full pl-7 pr-10 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                /yr
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono tabular-nums">
              {formatCurrency(summary.monthlyHomeInsurance, 0)}/mo
            </p>
          </div>

          {/* PMI */}
          <div>
            <label
              htmlFor="pmi-rate-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              PMI (%)
            </label>
            <div className="relative">
              <input
                id="pmi-rate-input"
                type="number"
                min={0}
                max={5}
                step={0.05}
                value={inputs.pmiRate}
                onChange={(e) =>
                  update({ pmiRate: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })
                }
                className="w-full pl-3 pr-7 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                %
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 mt-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={inputs.autoWaivePmi}
                onChange={(e) => update({ autoWaivePmi: e.target.checked })}
                className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
              />
              <span className="text-[11px] text-slate-500">
                {inputs.autoWaivePmi && summary.ltvPercent <= 80 && inputs.loanType !== 'FHA'
                  ? 'Waived at ≥20% equity'
                  : `Auto-drop at 78% LTV (${formatCurrency(summary.monthlyPmi)}/mo)`}
              </span>
            </label>
          </div>

          {/* Monthly HOA */}
          <div>
            <label
              htmlFor="monthly-hoa-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Monthly HOA ($)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-mono">
                $
              </span>
              <input
                id="monthly-hoa-input"
                type="number"
                min={0}
                max={10000}
                step={25}
                value={inputs.monthlyHoa}
                onChange={(e) =>
                  update({ monthlyHoa: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full pl-7 pr-11 py-2 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
              />
              <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">
                /mo
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Homeowners association dues
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
