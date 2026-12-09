import React from 'react';
import { ArrowDownToLine, PlusCircle, QrCode } from 'lucide-react';
import {
  MortgageInputs,
  MortgageSummary,
  formatCurrency,
  formatDateLabel,
} from '../utils/mortgage';

interface PaymentSummaryPanelProps {
  inputs: MortgageInputs;
  summary: MortgageSummary;
  onSaveScenario: () => void;
  onJumpToQr: () => void;
  justSavedScenario: boolean;
}

export const PaymentSummaryPanel: React.FC<PaymentSummaryPanelProps> = ({
  inputs,
  summary,
  onSaveScenario,
  onJumpToQr,
  justSavedScenario,
}) => {
  const total = Math.max(1, summary.totalMonthlyPayment);
  const segments = [
    {
      label: 'Principal & Interest',
      amount: summary.monthlyPrincipalAndInterest,
      color: '#0f766e',
      pct: (summary.monthlyPrincipalAndInterest / total) * 100,
    },
    {
      label: 'Property Tax',
      amount: summary.monthlyPropertyTax,
      color: '#1e40af',
      pct: (summary.monthlyPropertyTax / total) * 100,
    },
    {
      label: 'Home Insurance',
      amount: summary.monthlyHomeInsurance,
      color: '#d97706',
      pct: (summary.monthlyHomeInsurance / total) * 100,
    },
    {
      label: 'PMI',
      amount: summary.monthlyPmi,
      color: '#64748b',
      pct: (summary.monthlyPmi / total) * 100,
    },
    {
      label: 'HOA Dues',
      amount: summary.monthlyHoa,
      color: '#0f172a',
      pct: (summary.monthlyHoa / total) * 100,
    },
  ];

  const startLabel = formatDateLabel(inputs.startMonth, inputs.startYear);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-4 border-b border-slate-100">
          <span>
            {inputs.loanType} · {inputs.purpose === 'Buy' ? 'Home Purchase' : 'Refinance'} ·{' '}
            {inputs.loanTermYears}-Year Fixed
          </span>
          <span className="font-mono tabular-nums">
            {inputs.interestRate.toFixed(2)}% APR
          </span>
        </div>

        {/* Hero Monthly Estimate */}
        <div className="pt-6 pb-6">
          <p className="text-sm font-medium text-slate-600">
            Estimated Monthly Payment
          </p>
          <div className="flex items-baseline gap-2 mt-1.5">
            <span
              className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 font-mono tabular-nums"
              data-testid="total-monthly-payment"
            >
              {formatCurrency(summary.totalMonthlyPayment, 2)}
            </span>
            <span className="text-sm text-slate-500 font-medium">/month</span>
          </div>
          {inputs.shareNote ? (
            <p className="mt-2 text-sm text-teal-800 font-medium">
              Quote Note: {inputs.shareNote}
            </p>
          ) : null}
        </div>

        {/* Proportional Payment Breakdown Bar */}
        <div className="pb-6">
          <div
            className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100"
            role="img"
            aria-label="Monthly payment breakdown bar"
          >
            {segments.map((seg) =>
              seg.amount > 0 ? (
                <div
                  key={seg.label}
                  style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                  className="h-full transition-all duration-200"
                  title={`${seg.label}: ${formatCurrency(seg.amount, 2)}`}
                />
              ) : null
            )}
          </div>
        </div>

        {/* Itemized Monthly Ledger */}
        <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
          {segments.map((seg) => (
            <div
              key={seg.label}
              className="flex items-center justify-between py-3 text-sm"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="text-slate-700 font-medium truncate">
                  {seg.label}
                </span>
                {seg.label === 'PMI' && summary.monthlyPmi === 0 && inputs.pmiRate > 0 ? (
                  <span className="text-xs text-slate-400">
                    (Waived ≥20% equity)
                  </span>
                ) : null}
                {seg.label === 'PMI' &&
                summary.monthlyPmi > 0 &&
                summary.pmiDropOffDateLabel ? (
                  <span className="text-xs text-slate-400">
                    (Ends {summary.pmiDropOffDateLabel})
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs text-slate-400 font-mono tabular-nums w-11 text-right">
                  {seg.pct.toFixed(0)}%
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 w-24 text-right">
                  {formatCurrency(seg.amount, 2)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Lifetime Totals Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 pt-6">
          <div>
            <p className="text-xs text-slate-500">Loan Amount</p>
            <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatCurrency(summary.loanAmount)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">
              Down Payment ({summary.downPaymentPercent.toFixed(1)}%)
            </p>
            <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatCurrency(inputs.downPayment)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Interest</p>
            <p className="text-base font-bold text-amber-700 font-mono tabular-nums mt-0.5">
              {formatCurrency(summary.totalInterestPaid)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total {inputs.loanTermYears * 12} P&amp;I Payments</p>
            <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {formatCurrency(summary.totalPiPayments)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Start Date</p>
            <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {startLabel}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Estimated Payoff</p>
            <p className="text-base font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {summary.payoffDateLabel}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-7 mt-6 border-t border-slate-100">
        <button
          type="button"
          onClick={onSaveScenario}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-teal-700" aria-hidden="true" />
          {justSavedScenario ? 'Added to Comparison' : 'Add to Compare'}
        </button>

        <button
          type="button"
          onClick={onJumpToQr}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          Generate Share QR
        </button>
      </div>

      <div className="pt-3 flex items-center justify-between text-xs text-slate-400">
        <span>Instant recalculation on every adjustment</span>
        <a
          href="#amortization"
          className="inline-flex items-center gap-1 text-slate-600 hover:text-teal-700 font-medium transition-colors whitespace-nowrap"
        >
          <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
          View schedule
        </a>
      </div>
    </div>
  );
};
