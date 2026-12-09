import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  MortgageSummary,
  formatCompactCurrency,
  formatCurrency,
} from '../utils/mortgage';

interface AmortizationSectionProps {
  summary: MortgageSummary;
  loanTermYears: number;
}

type ScheduleTab = 'annual' | 'monthly';

export const AmortizationSection: React.FC<AmortizationSectionProps> = ({
  summary,
  loanTermYears,
}) => {
  const [activeTab, setActiveTab] = useState<ScheduleTab>('annual');
  const [selectedYearFilter, setSelectedYearFilter] = useState<number | 'all'>('all');
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const [visibleSeries, setVisibleSeries] = useState({
    balance: true,
    interest: true,
    payment: true,
  });

  // Build chart data points from year 0 to loanTermYears
  const chartPoints = useMemo(() => {
    const pts = [
      {
        year: 0,
        label: 'Start',
        balance: summary.loanAmount,
        interest: 0,
        payment: 0,
      },
    ];
    for (const row of summary.annualSchedule) {
      pts.push({
        year: row.yearIndex,
        label: `Year ${row.yearIndex}`,
        balance: row.endingBalance,
        interest: row.cumulativeInterest,
        payment: row.cumulativePiPayment,
      });
    }
    return pts;
  }, [summary]);

  // Compute Y-axis ceiling & ticks: uses $200K steps up to $800K for standard loans, scales cleanly for larger ones
  const { yMax, yTicks } = useMemo(() => {
    const maxVal = Math.max(
      summary.loanAmount,
      summary.totalPiPayments,
      summary.totalInterestPaid,
      100000
    );
    let step = 200000;
    if (maxVal > 2_000_000) step = 500000;
    else if (maxVal > 1_000_000) step = 400000;
    else if (maxVal <= 200000) step = 50000;
    else if (maxVal <= 400000) step = 100000;

    const minCeil = maxVal <= 800000 && maxVal > 400000 ? 800000 : Math.ceil(maxVal / step) * step;
    const ticks: number[] = [];
    for (let v = 0; v <= minCeil; v += step) {
      ticks.push(v);
    }
    return { yMax: minCeil, yTicks: ticks };
  }, [summary]);

  // X-axis ticks: 0, 5, 10, 15, 20, 25, 30 for 30yr, or adaptive for other terms
  const xTicks = useMemo(() => {
    const step = loanTermYears <= 12 ? 2 : 5;
    const ticks: number[] = [];
    for (let y = 0; y <= loanTermYears; y += step) {
      ticks.push(y);
    }
    if (ticks[ticks.length - 1] !== loanTermYears) {
      ticks.push(loanTermYears);
    }
    return ticks;
  }, [loanTermYears]);

  // SVG dimensions
  const width = 820;
  const height = 340;
  const pad = { top: 24, right: 24, bottom: 44, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const getX = (year: number) =>
    pad.left + (loanTermYears > 0 ? (year / loanTermYears) * plotW : 0);
  const getY = (val: number) =>
    pad.top + plotH - (yMax > 0 ? (Math.min(yMax, Math.max(0, val)) / yMax) * plotH : 0);

  const buildPath = (key: 'balance' | 'interest' | 'payment') =>
    chartPoints
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(pt.year).toFixed(1)} ${getY(pt[key]).toFixed(1)}`)
      .join(' ');

  const activePoint =
    hoverYear !== null
      ? chartPoints.find((p) => p.year === hoverYear) ?? chartPoints[chartPoints.length - 1]
      : chartPoints[Math.min(Math.floor(loanTermYears / 2), chartPoints.length - 1)];

  const handleSvgPointerMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    const ratio = (relX - pad.left) / plotW;
    const yr = Math.round(Math.min(loanTermYears, Math.max(0, ratio * loanTermYears)));
    setHoverYear(yr);
  };

  const filteredMonthlyRows = useMemo(() => {
    if (selectedYearFilter === 'all') {
      return summary.monthlySchedule;
    }
    return summary.monthlySchedule.filter((r) => r.yearIndex === selectedYearFilter);
  }, [summary.monthlySchedule, selectedYearFilter]);

  const handleDownloadCsv = () => {
    const headers =
      activeTab === 'annual'
        ? ['Year', 'Period', 'Principal', 'Interest', 'PMI', 'Taxes & Insurance', 'HOA', 'Total Payment', 'Ending Balance']
        : ['Month #', 'Date', 'Principal', 'Interest', 'PMI', 'Property Tax', 'Home Insurance', 'HOA', 'Total Payment', 'Ending Balance'];

    const rows =
      activeTab === 'annual'
        ? summary.annualSchedule.map((r) => [
            r.yearIndex,
            `"${r.spanLabel}"`,
            r.principal.toFixed(2),
            r.interest.toFixed(2),
            r.pmi.toFixed(2),
            r.taxesAndInsurance.toFixed(2),
            r.hoa.toFixed(2),
            r.totalAnnualPayment.toFixed(2),
            r.endingBalance.toFixed(2),
          ])
        : summary.monthlySchedule.map((r) => [
            r.monthIndex,
            `"${r.dateLabel}"`,
            r.principal.toFixed(2),
            r.interest.toFixed(2),
            r.pmi.toFixed(2),
            r.propertyTax.toFixed(2),
            r.homeInsurance.toFixed(2),
            r.hoa.toFixed(2),
            r.totalMonthlyPayment.toFixed(2),
            r.endingBalance.toFixed(2),
          ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `qrmc-${activeTab}-amortization-schedule.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const toggleSeries = (key: 'balance' | 'interest' | 'payment') => {
    setVisibleSeries((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.balance && !next.interest && !next.payment) {
        return prev;
      }
      return next;
    });
  };

  return (
    <section id="amortization" className="py-16 bg-white border-t border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
          <div>
            <p className="text-xs font-semibold text-teal-700 tracking-wide">
              Amortization Schedule
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-1">
              Loan Payoff &amp; Cumulative Cost Over Time
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Track how your remaining principal balance declines while cumulative interest and total payments accumulate across every year of the loan.
            </p>
          </div>

          {/* Series Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSeries('balance')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibleSeries.balance
                  ? 'bg-teal-50/70 border-teal-700/30 text-slate-900'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-teal-700" aria-hidden="true" />
              Balance
            </button>
            <button
              type="button"
              onClick={() => toggleSeries('interest')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibleSeries.interest
                  ? 'bg-amber-50/70 border-amber-600/30 text-slate-900'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-600" aria-hidden="true" />
              Interest
            </button>
            <button
              type="button"
              onClick={() => toggleSeries('payment')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                visibleSeries.payment
                  ? 'bg-blue-50/70 border-blue-700/30 text-slate-900'
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-800" aria-hidden="true" />
              Payment
            </button>
          </div>
        </div>

        {/* Interactive Chart Card */}
        <div className="bg-slate-50/60 border border-slate-200 rounded-xl p-4 sm:p-6">
          {/* Interactive Readout Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-2 border-b border-slate-200/80 text-sm">
            <div className="font-semibold text-slate-900 font-mono tabular-nums">
              {activePoint.year === 0 ? 'Loan Origination (Year 0)' : `End of Year ${activePoint.year}`}
            </div>
            <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-xs sm:text-sm">
              <span className="text-teal-800 font-semibold">
                Balance: {formatCurrency(activePoint.balance)}
              </span>
              <span className="text-amber-700 font-semibold">
                Interest: {formatCurrency(activePoint.interest)}
              </span>
              <span className="text-blue-900 font-semibold">
                Payment: {formatCurrency(activePoint.payment)}
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto min-w-[560px] select-none"
              onMouseMove={handleSvgPointerMove}
              onMouseLeave={() => setHoverYear(null)}
              role="img"
              aria-label="Mortgage Amortization Chart showing Balance, Interest, and Payment over loan term"
            >
              {/* Horizontal Gridlines & Y-Axis Labels */}
              {yTicks.map((tick) => {
                const y = getY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={width - pad.right}
                      y2={y}
                      stroke={tick === 0 ? '#94a3b8' : '#e2e8f0'}
                      strokeWidth={tick === 0 ? 1.25 : 1}
                    />
                    <text
                      x={pad.left - 12}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[12px] font-mono tabular-nums"
                    >
                      {formatCompactCurrency(tick)}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis Labels & Ticks */}
              {xTicks.map((yr) => {
                const x = getX(yr);
                return (
                  <g key={yr}>
                    <line
                      x1={x}
                      y1={pad.top}
                      x2={x}
                      y2={height - pad.bottom}
                      stroke="#e2e8f0"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={x}
                      y={height - pad.bottom + 20}
                      textAnchor="middle"
                      className="fill-slate-600 text-[12px] font-mono tabular-nums"
                    >
                      {yr}
                    </text>
                  </g>
                );
              })}
              <text
                x={pad.left + plotW / 2}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-semibold"
              >
                Year
              </text>

              {/* Curves */}
              {visibleSeries.payment && (
                <path
                  d={buildPath('payment')}
                  fill="none"
                  stroke="#1e40af"
                  strokeWidth={2.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {visibleSeries.interest && (
                <path
                  d={buildPath('interest')}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth={2.75}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {visibleSeries.balance && (
                <path
                  d={buildPath('balance')}
                  fill="none"
                  stroke="#0f766e"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Active Scrubber Line & Dots */}
              <line
                x1={getX(activePoint.year)}
                y1={pad.top}
                x2={getX(activePoint.year)}
                y2={height - pad.bottom}
                stroke="#475569"
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
              {visibleSeries.payment && (
                <circle
                  cx={getX(activePoint.year)}
                  cy={getY(activePoint.payment)}
                  r={5}
                  fill="#1e40af"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {visibleSeries.interest && (
                <circle
                  cx={getX(activePoint.year)}
                  cy={getY(activePoint.interest)}
                  r={5}
                  fill="#d97706"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
              {visibleSeries.balance && (
                <circle
                  cx={getX(activePoint.year)}
                  cy={getY(activePoint.balance)}
                  r={5.5}
                  fill="#0f766e"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </svg>
          </div>
        </div>

        {/* Schedule Controls: Annual Schedule | Monthly Schedule + Year Filter + CSV Export */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-8 mb-4">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('annual')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'annual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Annual Schedule
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('monthly')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'monthly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Schedule
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {activeTab === 'monthly' && (
              <select
                aria-label="Filter Monthly Schedule by Loan Year"
                value={selectedYearFilter}
                onChange={(e) =>
                  setSelectedYearFilter(
                    e.target.value === 'all' ? 'all' : Number(e.target.value)
                  )
                }
                className="h-9 px-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
              >
                <option value="all">All {loanTermYears} Years ({summary.monthlySchedule.length} months)</option>
                {summary.annualSchedule.map((yr) => (
                  <option key={yr.yearIndex} value={yr.yearIndex}>
                    Year {yr.yearIndex} ({yr.spanLabel})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Amortization Data Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="max-h-[440px] overflow-auto">
            {activeTab === 'annual' ? (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                  <tr className="text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Year</th>
                    <th className="py-3 px-4">Period</th>
                    <th className="py-3 px-4 text-right">Principal</th>
                    <th className="py-3 px-4 text-right">Interest</th>
                    <th className="py-3 px-4 text-right hidden sm:table-cell">Taxes &amp; Ins.</th>
                    <th className="py-3 px-4 text-right">Total Payment</th>
                    <th className="py-3 px-4 text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {summary.annualSchedule.map((row) => (
                    <tr
                      key={row.yearIndex}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900">
                        Year {row.yearIndex}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                        {row.spanLabel}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-teal-800">
                        {formatCurrency(row.principal)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700">
                        {formatCurrency(row.interest)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 hidden sm:table-cell">
                        {formatCurrency(row.taxesAndInsurance + row.pmi + row.hoa)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatCurrency(row.totalAnnualPayment)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(row.endingBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
                  <tr className="text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Principal</th>
                    <th className="py-3 px-4 text-right">Interest</th>
                    <th className="py-3 px-4 text-right hidden sm:table-cell">Tax / Ins / PMI</th>
                    <th className="py-3 px-4 text-right">Total Payment</th>
                    <th className="py-3 px-4 text-right">Ending Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredMonthlyRows.map((row) => (
                    <tr
                      key={row.monthIndex}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500">
                        {row.monthIndex}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {row.dateLabel}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-teal-800">
                        {formatCurrency(row.principal, 2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-amber-700">
                        {formatCurrency(row.interest, 2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 hidden sm:table-cell">
                        {formatCurrency(
                          row.propertyTax + row.homeInsurance + row.pmi + row.hoa,
                          2
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatCurrency(row.totalMonthlyPayment, 2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatCurrency(row.endingBalance, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
