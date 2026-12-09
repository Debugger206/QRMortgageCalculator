export type LoanType = 'Conventional' | 'FHA' | 'VA' | 'USDA' | 'Jumbo';
export type LoanPurpose = 'Buy' | 'Refi';

export interface MortgageInputs {
  homeValue: number;
  downPayment: number;
  interestRate: number;
  loanTermYears: number;
  startMonth: number; // 1-12
  startYear: number;
  propertyTaxAnnual: number;
  pmiRate: number;
  autoWaivePmi: boolean;
  homeInsuranceAnnual: number;
  monthlyHoa: number;
  loanType: LoanType;
  purpose: LoanPurpose;
  shareNote?: string;
}

export interface MonthlyAmortizationRow {
  monthIndex: number; // 1..N
  yearIndex: number; // 1..loanTermYears
  month: number; // 1..12
  year: number;
  dateLabel: string;
  principal: number;
  interest: number;
  pmi: number;
  propertyTax: number;
  homeInsurance: number;
  hoa: number;
  principalAndInterest: number;
  totalMonthlyPayment: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
  cumulativePiPayment: number;
  endingBalance: number;
}

export interface AnnualAmortizationRow {
  yearIndex: number;
  spanLabel: string;
  principal: number;
  interest: number;
  pmi: number;
  taxesAndInsurance: number;
  hoa: number;
  principalAndInterest: number;
  totalAnnualPayment: number;
  cumulativeInterest: number;
  cumulativePiPayment: number;
  endingBalance: number;
}

export interface MortgageSummary {
  loanAmount: number;
  downPaymentPercent: number;
  ltvPercent: number;
  monthlyPrincipalAndInterest: number;
  monthlyPropertyTax: number;
  monthlyPmi: number;
  pmiActiveInitially: boolean;
  pmiDropOffDateLabel: string | null;
  monthlyHomeInsurance: number;
  monthlyHoa: number;
  totalMonthlyPayment: number;
  totalPrincipalPaid: number;
  totalInterestPaid: number;
  totalPmiPaid: number;
  totalPiPayments: number;
  totalAllPayments: number;
  payoffDateLabel: string;
  monthlySchedule: MonthlyAmortizationRow[];
  annualSchedule: AnnualAmortizationRow[];
}

export interface MortgageScenario {
  id: string;
  name: string;
  inputs: MortgageInputs;
  createdAt: number;
}

export const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const DEFAULT_INPUTS: MortgageInputs = {
  homeValue: 400000,
  downPayment: 80000,
  interestRate: 6.48,
  loanTermYears: 30,
  startMonth: 12,
  startYear: 2026,
  propertyTaxAnnual: 3000,
  pmiRate: 0.5,
  autoWaivePmi: true,
  homeInsuranceAnnual: 1500,
  monthlyHoa: 0,
  loanType: 'Conventional',
  purpose: 'Refi',
  shareNote: '',
};

export function formatCurrency(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatCompactCurrency(value: number): string {
  if (value >= 1_000_000) {
    const m = value / 1_000_000;
    return `$${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (value >= 1_000) {
    const k = value / 1_000;
    return `$${Number.isInteger(k) ? k : Math.round(k)}K`;
  }
  return `$${Math.round(value)}`;
}

export function formatDateLabel(month: number, year: number): string {
  const mIdx = ((month - 1) % 12 + 12) % 12;
  return `${MONTH_NAMES[mIdx]} ${year}`;
}

export function calculateMortgage(raw: MortgageInputs): MortgageSummary {
  const homeValue = Math.max(10000, Number.isFinite(raw.homeValue) ? raw.homeValue : 0);
  const downPayment = Math.min(homeValue, Math.max(0, Number.isFinite(raw.downPayment) ? raw.downPayment : 0));
  const loanAmount = Math.max(0, homeValue - downPayment);
  const downPaymentPercent = homeValue > 0 ? (downPayment / homeValue) * 100 : 0;
  const ltvPercent = homeValue > 0 ? (loanAmount / homeValue) * 100 : 0;

  const interestRate = Math.max(0, Math.min(25, Number.isFinite(raw.interestRate) ? raw.interestRate : 0));
  const loanTermYears = Math.max(1, Math.min(40, Math.round(Number.isFinite(raw.loanTermYears) ? raw.loanTermYears : 30)));
  const totalMonths = loanTermYears * 12;
  const monthlyRate = interestRate / 100 / 12;

  let monthlyPrincipalAndInterest = 0;
  if (loanAmount > 0) {
    if (monthlyRate === 0) {
      monthlyPrincipalAndInterest = loanAmount / totalMonths;
    } else {
      const factor = Math.pow(1 + monthlyRate, totalMonths);
      monthlyPrincipalAndInterest = (loanAmount * (monthlyRate * factor)) / (factor - 1);
    }
  }

  const monthlyPropertyTax = Math.max(0, raw.propertyTaxAnnual) / 12;
  const monthlyHomeInsurance = Math.max(0, raw.homeInsuranceAnnual) / 12;
  const monthlyHoa = Math.max(0, raw.monthlyHoa);
  const baseMonthlyPmi = Math.max(0, (loanAmount * (Math.max(0, raw.pmiRate) / 100)) / 12);

  // Determine whether PMI applies initially
  const isVa = raw.loanType === 'VA';
  const pmiAutoWaived =
    isVa ||
    (raw.autoWaivePmi &&
      raw.loanType !== 'FHA' &&
      ltvPercent <= 80.0001);

  const initialMonthlyPmi = pmiAutoWaived ? 0 : baseMonthlyPmi;

  const monthlySchedule: MonthlyAmortizationRow[] = [];
  const annualSchedule: AnnualAmortizationRow[] = [];

  let balance = loanAmount;
  let cumulativePrincipal = 0;
  let cumulativeInterest = 0;
  let cumulativePiPayment = 0;
  let totalPmiPaid = 0;
  let pmiDropOffDateLabel: string | null = null;
  let hadPmiBefore = initialMonthlyPmi > 0;

  const startMonth = Math.min(12, Math.max(1, Math.round(raw.startMonth || 12)));
  const startYear = Math.min(2100, Math.max(2000, Math.round(raw.startYear || 2026)));

  for (let i = 1; i <= totalMonths; i++) {
    const offset = i - 1;
    const totalMonthNum = startMonth - 1 + offset;
    const currentYear = startYear + Math.floor(totalMonthNum / 12);
    const currentMonth = (totalMonthNum % 12) + 1;
    const dateLabel = formatDateLabel(currentMonth, currentYear);
    const yearIndex = Math.ceil(i / 12);

    const interest = balance * monthlyRate;
    let principal = monthlyPrincipalAndInterest - interest;
    if (principal > balance || i === totalMonths) {
      principal = balance;
    }
    const actualPi = principal + interest;
    const endingBalance = Math.max(0, balance - principal);

    // PMI check during amortization: auto-drops at 78% LTV if autoWaivePmi enabled (for non-FHA)
    let monthPmi = 0;
    if (!isVa && baseMonthlyPmi > 0) {
      if (!raw.autoWaivePmi || raw.loanType === 'FHA') {
        monthPmi = baseMonthlyPmi;
      } else {
        const currentLtv = homeValue > 0 ? (balance / homeValue) * 100 : 0;
        // Standard automatic cancellation once scheduled balance <= 78% (or initially waived if <= 80%)
        if (i === 1) {
          monthPmi = ltvPercent > 80.0001 ? baseMonthlyPmi : 0;
        } else if (hadPmiBefore && currentLtv > 78.0001) {
          monthPmi = baseMonthlyPmi;
        } else {
          if (hadPmiBefore && !pmiDropOffDateLabel) {
            pmiDropOffDateLabel = dateLabel;
          }
          monthPmi = 0;
        }
      }
    }
    if (monthPmi === 0) {
      hadPmiBefore = false;
    }

    cumulativePrincipal += principal;
    cumulativeInterest += interest;
    cumulativePiPayment += actualPi;
    totalPmiPaid += monthPmi;

    const totalMonthlyPayment =
      actualPi + monthPmi + monthlyPropertyTax + monthlyHomeInsurance + monthlyHoa;

    monthlySchedule.push({
      monthIndex: i,
      yearIndex,
      month: currentMonth,
      year: currentYear,
      dateLabel,
      principal,
      interest,
      pmi: monthPmi,
      propertyTax: monthlyPropertyTax,
      homeInsurance: monthlyHomeInsurance,
      hoa: monthlyHoa,
      principalAndInterest: actualPi,
      totalMonthlyPayment,
      cumulativePrincipal,
      cumulativeInterest,
      cumulativePiPayment,
      endingBalance,
    });

    balance = endingBalance;
  }

  for (let y = 1; y <= loanTermYears; y++) {
    const startIdx = (y - 1) * 12;
    const slice = monthlySchedule.slice(startIdx, startIdx + 12);
    if (slice.length === 0) continue;

    const first = slice[0];
    const last = slice[slice.length - 1];
    const principal = slice.reduce((acc, r) => acc + r.principal, 0);
    const interest = slice.reduce((acc, r) => acc + r.interest, 0);
    const pmi = slice.reduce((acc, r) => acc + r.pmi, 0);
    const taxesAndInsurance = slice.reduce((acc, r) => acc + r.propertyTax + r.homeInsurance, 0);
    const hoa = slice.reduce((acc, r) => acc + r.hoa, 0);
    const principalAndInterest = slice.reduce((acc, r) => acc + r.principalAndInterest, 0);
    const totalAnnualPayment = slice.reduce((acc, r) => acc + r.totalMonthlyPayment, 0);

    annualSchedule.push({
      yearIndex: y,
      spanLabel:
        first.year === last.year
          ? `${first.dateLabel}`
          : `${first.dateLabel} – ${last.dateLabel}`,
      principal,
      interest,
      pmi,
      taxesAndInsurance,
      hoa,
      principalAndInterest,
      totalAnnualPayment,
      cumulativeInterest: last.cumulativeInterest,
      cumulativePiPayment: last.cumulativePiPayment,
      endingBalance: last.endingBalance,
    });
  }

  const lastRow = monthlySchedule[monthlySchedule.length - 1];
  const totalMonthlyPayment =
    monthlyPrincipalAndInterest +
    initialMonthlyPmi +
    monthlyPropertyTax +
    monthlyHomeInsurance +
    monthlyHoa;

  return {
    loanAmount,
    downPaymentPercent,
    ltvPercent,
    monthlyPrincipalAndInterest,
    monthlyPropertyTax,
    monthlyPmi: initialMonthlyPmi,
    pmiActiveInitially: initialMonthlyPmi > 0,
    pmiDropOffDateLabel,
    monthlyHomeInsurance,
    monthlyHoa,
    totalMonthlyPayment,
    totalPrincipalPaid: cumulativePrincipal,
    totalInterestPaid: cumulativeInterest,
    totalPmiPaid,
    totalPiPayments: cumulativePiPayment,
    totalAllPayments: monthlySchedule.reduce((acc, r) => acc + r.totalMonthlyPayment, 0),
    payoffDateLabel: lastRow ? lastRow.dateLabel : formatDateLabel(startMonth, startYear + loanTermYears),
    monthlySchedule,
    annualSchedule,
  };
}

const VALID_LOAN_TYPES: LoanType[] = ['Conventional', 'FHA', 'VA', 'USDA', 'Jumbo'];
const VALID_PURPOSES: LoanPurpose[] = ['Buy', 'Refi'];

export function encodeInputsToQuery(inputs: MortgageInputs): string {
  const params = new URLSearchParams();
  params.set('hv', String(Math.round(inputs.homeValue)));
  params.set('dp', String(Math.round(inputs.downPayment)));
  params.set('ir', String(Number(inputs.interestRate.toFixed(3))));
  params.set('term', String(inputs.loanTermYears));
  params.set('sm', String(inputs.startMonth));
  params.set('sy', String(inputs.startYear));
  params.set('pt', String(Math.round(inputs.propertyTaxAnnual)));
  params.set('pmi', String(Number(inputs.pmiRate.toFixed(2))));
  params.set('awp', inputs.autoWaivePmi ? '1' : '0');
  params.set('ins', String(Math.round(inputs.homeInsuranceAnnual)));
  params.set('hoa', String(Math.round(inputs.monthlyHoa)));
  params.set('lt', inputs.loanType);
  params.set('pur', inputs.purpose);
  if (inputs.shareNote && inputs.shareNote.trim().length > 0) {
    params.set('note', inputs.shareNote.trim().slice(0, 80));
  }
  return params.toString();
}

export function decodeInputsFromSearch(search: string): MortgageInputs {
  const params = new URLSearchParams(search);
  const num = (key: string, fallback: number, min: number, max: number) => {
    const raw = params.get(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  const homeValue = num('hv', DEFAULT_INPUTS.homeValue, 25000, 10000000);
  const downPayment = num('dp', DEFAULT_INPUTS.downPayment, 0, homeValue);
  const ltRaw = params.get('lt') as LoanType | null;
  const purRaw = params.get('pur') as LoanPurpose | null;
  const awpRaw = params.get('awp');

  return {
    homeValue,
    downPayment,
    interestRate: num('ir', DEFAULT_INPUTS.interestRate, 0, 25),
    loanTermYears: Math.round(num('term', DEFAULT_INPUTS.loanTermYears, 1, 40)),
    startMonth: Math.round(num('sm', DEFAULT_INPUTS.startMonth, 1, 12)),
    startYear: Math.round(num('sy', DEFAULT_INPUTS.startYear, 2020, 2060)),
    propertyTaxAnnual: num('pt', DEFAULT_INPUTS.propertyTaxAnnual, 0, 200000),
    pmiRate: num('pmi', DEFAULT_INPUTS.pmiRate, 0, 5),
    autoWaivePmi: awpRaw === null ? DEFAULT_INPUTS.autoWaivePmi : awpRaw !== '0',
    homeInsuranceAnnual: num('ins', DEFAULT_INPUTS.homeInsuranceAnnual, 0, 50000),
    monthlyHoa: num('hoa', DEFAULT_INPUTS.monthlyHoa, 0, 10000),
    loanType: ltRaw && VALID_LOAN_TYPES.includes(ltRaw) ? ltRaw : DEFAULT_INPUTS.loanType,
    purpose: purRaw && VALID_PURPOSES.includes(purRaw) ? purRaw : DEFAULT_INPUTS.purpose,
    shareNote: (params.get('note') ?? '').slice(0, 80),
  };
}

export const PRESET_SCENARIOS: MortgageScenario[] = [
  {
    id: 'preset-30yr-refi',
    name: '30-Yr Fixed Refi (Baseline)',
    createdAt: 1796850000000,
    inputs: { ...DEFAULT_INPUTS },
  },
  {
    id: 'preset-15yr-fast',
    name: '15-Yr Accelerated Payoff',
    createdAt: 1796850001000,
    inputs: {
      ...DEFAULT_INPUTS,
      interestRate: 5.85,
      loanTermYears: 15,
    },
  },
  {
    id: 'preset-10pct-buy',
    name: '10% Down Purchase (with PMI)',
    createdAt: 1796850002000,
    inputs: {
      ...DEFAULT_INPUTS,
      downPayment: 40000,
      purpose: 'Buy',
      pmiRate: 0.5,
      autoWaivePmi: true,
    },
  },
];
