import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  Download,
  Globe,
  Mail,
  MessageCircle,
  QrCode,
  Share2,
  Smartphone,
} from 'lucide-react';
import {
  MortgageInputs,
  MortgageSummary,
  encodeInputsToQuery,
  formatCurrency,
  formatDateLabel,
} from '../utils/mortgage';

interface QrShareSectionProps {
  inputs: MortgageInputs;
  summary: MortgageSummary;
  onUpdateShareNote: (note: string) => void;
}

type QrMode = 'quote' | 'website';

const DESK_IMAGE = '/src/assets/images/desk_keys_planning_1796854363972.jpg';
const LOGO_URL = '/assets/aistudio/QRMC_mark__square__1x_a2696c4f.png';

function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const QrShareSection: React.FC<QrShareSectionProps> = ({
  inputs,
  summary,
  onUpdateShareNote,
}) => {
  const defaultBaseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://qrmortgagecalculator.com';

  const [qrMode, setQrMode] = useState<QrMode>('quote');
  const [customWebsiteUrl, setCustomWebsiteUrl] = useState<string>(defaultBaseUrl);
  const [customWebsiteLabel, setCustomWebsiteLabel] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrSvg, setQrSvg] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const quoteShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?${encodeInputsToQuery(inputs)}`
      : `?${encodeInputsToQuery(inputs)}`;

  const normalizedWebsiteUrl = normalizeWebsiteUrl(customWebsiteUrl);
  const activeQrTarget =
    qrMode === 'quote' ? quoteShareUrl : normalizedWebsiteUrl || defaultBaseUrl;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(activeQrTarget, {
      width: 480,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    QRCode.toString(activeQrTarget, {
      type: 'svg',
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });

    return () => {
      active = false;
    };
  }, [activeQrTarget]);

  const shareMessage =
    qrMode === 'quote'
      ? `QRMortgageCalculator (QRMC) Estimate: ${formatCurrency(
          summary.totalMonthlyPayment,
          2
        )}/mo for a ${formatCurrency(summary.loanAmount)} ${
          inputs.loanTermYears
        }-yr ${inputs.loanType} ${inputs.purpose} at ${inputs.interestRate.toFixed(
          2
        )}%. Open full interactive schedule: ${activeQrTarget}`
      : `${customWebsiteLabel.trim() ? `${customWebsiteLabel.trim()} — ` : ''}Visit ${activeQrTarget}`;

  const emailSubject =
    qrMode === 'quote'
      ? `Mortgage Estimate: ${formatCurrency(summary.totalMonthlyPayment, 2)}/mo (${formatCurrency(
          summary.loanAmount
        )} @ ${inputs.interestRate.toFixed(2)}%)`
      : customWebsiteLabel.trim() || 'Website Link via QRMortgageCalculator (QRMC)';

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const smsHref = `sms:?&body=${encodeURIComponent(shareMessage)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(
    shareMessage
  )}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(activeQrTarget);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeQrTarget;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const filePrefix =
    qrMode === 'quote'
      ? `qrmc-mortgage-${Math.round(summary.loanAmount)}`
      : 'qrmc-website-qr';

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${filePrefix}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filePrefix}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: emailSubject,
          text: shareMessage,
          url: activeQrTarget,
        });
      } catch {
        // User dismissed share sheet
      }
    }
  };

  const supportsNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <section id="share-qr" className="py-16 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: QR Studio & Share Actions */}
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <img
                    src={LOGO_URL}
                    alt="QRMC logo"
                    className="w-7 h-7 object-contain shrink-0"
                  />
                  <p className="text-xs font-semibold text-teal-700 tracking-wide">
                    Instant QR Code Generator
                  </p>
                </div>

                {/* Mode Switcher: Mortgage Quote QR vs Your Website URL */}
                <div
                  className="inline-flex items-center gap-1 p-1 bg-slate-200/75 rounded-lg"
                  role="tablist"
                  aria-label="QR Code Mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={qrMode === 'quote'}
                    onClick={() => setQrMode('quote')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      qrMode === 'quote'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    Mortgage Quote
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={qrMode === 'website'}
                    onClick={() => setQrMode('website')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      qrMode === 'website'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    Your Website URL
                  </button>
                </div>
              </div>

              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mt-3">
                {qrMode === 'quote'
                  ? 'Share This Mortgage Calculation Anywhere'
                  : 'Generate a QR Code for Your Website URL'}
              </h2>
              <p className="text-sm text-slate-600 mt-2 max-w-xl">
                {qrMode === 'quote'
                  ? 'Every slider adjustment updates your QR code and link automatically. Send it via WhatsApp, text message, or email—recipients scan or tap to open your exact numbers and amortization schedule.'
                  : 'Enter your personal, brokerage, listing, or calculator website URL to create a standalone scannable QR code ready for flyers, business cards, WhatsApp, or email.'}
              </p>

              {/* Mode-Specific Inputs */}
              {qrMode === 'quote' ? (
                <div className="mt-6">
                  <label
                    htmlFor="share-note-input"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Optional Quote Label (embedded in QR link)
                  </label>
                  <input
                    id="share-note-input"
                    type="text"
                    maxLength={80}
                    placeholder="e.g., Oak Street Refinance Option A"
                    value={inputs.shareNote ?? ''}
                    onChange={(e) => onUpdateShareNote(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                  />
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label
                        htmlFor="website-url-input"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Your Website URL
                      </label>
                      <button
                        type="button"
                        onClick={() => setCustomWebsiteUrl(defaultBaseUrl)}
                        className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Use QRMC Homepage URL
                      </button>
                    </div>
                    <input
                      id="website-url-input"
                      type="url"
                      placeholder="https://yourwebsite.com"
                      value={customWebsiteUrl}
                      onChange={(e) => setCustomWebsiteUrl(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="website-label-input"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Optional Title / Caption
                    </label>
                    <input
                      id="website-label-input"
                      type="text"
                      maxLength={80}
                      placeholder="e.g., Apply Now or View Property Listing"
                      value={customWebsiteLabel}
                      onChange={(e) => setCustomWebsiteLabel(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700/20 focus:border-teal-700"
                    />
                  </div>
                </div>
              )}

              {/* QR + Summary Preview */}
              <div className="mt-6 flex flex-col sm:flex-row items-center gap-6 p-5 bg-white border border-slate-200 rounded-xl">
                <div className="w-44 h-44 shrink-0 bg-white border border-slate-200 rounded-lg p-2 flex items-center justify-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={
                        qrMode === 'quote'
                          ? 'QR code linking to this exact mortgage calculation'
                          : `QR code linking to ${activeQrTarget}`
                      }
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-xs text-slate-400">Generating QR...</div>
                  )}
                </div>

                {qrMode === 'quote' ? (
                  <div className="flex-1 min-w-0 space-y-2.5 text-sm w-full">
                    <div className="text-xs text-slate-500">
                      Encoded Quote Summary
                    </div>
                    <div className="text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                      {formatCurrency(summary.totalMonthlyPayment, 2)}
                      <span className="text-xs font-normal text-slate-500"> /mo</span>
                    </div>
                    <div className="text-xs text-slate-600 font-mono tabular-nums space-y-1">
                      <div>
                        Home {formatCurrency(inputs.homeValue)} · Down{' '}
                        {formatCurrency(inputs.downPayment)} (
                        {summary.downPaymentPercent.toFixed(0)}%)
                      </div>
                      <div>
                        Loan {formatCurrency(summary.loanAmount)} ·{' '}
                        {inputs.interestRate.toFixed(2)}% · {inputs.loanTermYears} yrs
                      </div>
                      <div>
                        Start {formatDateLabel(inputs.startMonth, inputs.startYear)} ·{' '}
                        {inputs.loanType} {inputs.purpose}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-w-0 space-y-2 text-sm w-full">
                    <div className="text-xs text-slate-500">
                      Encoded Website Destination
                    </div>
                    <div className="text-lg font-bold text-slate-900 truncate">
                      {customWebsiteLabel.trim() || 'Custom Website QR'}
                    </div>
                    <p className="text-xs font-mono text-teal-800 break-all bg-slate-50 border border-slate-200/80 rounded-lg p-2.5">
                      {activeQrTarget}
                    </p>
                    <p className="text-xs text-slate-500">
                      Scan with any mobile camera to open this URL directly.
                    </p>
                  </div>
                )}
              </div>

              {/* Direct Link Box */}
              <div className="mt-5">
                <label
                  htmlFor="share-url-readonly"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {qrMode === 'quote' ? 'Shareable Calculation Link' : 'Encoded Website Link'}
                </label>
                <div className="flex items-stretch gap-2">
                  <input
                    id="share-url-readonly"
                    type="text"
                    readOnly
                    value={activeQrTarget}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono text-slate-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Share Channel Buttons */}
            <div className="pt-6 mt-6 border-t border-slate-200/80">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download QR (PNG)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  SVG
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  WhatsApp
                </a>

                <a
                  href={smsHref}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Smartphone className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  Text / SMS
                </a>

                <a
                  href={emailHref}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                  Email
                </a>

                {supportsNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Share
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Editorial Visual & How QRMC Works */}
          <div className="lg:col-span-5 flex flex-col justify-between bg-slate-900 text-white rounded-xl overflow-hidden border border-slate-800">
            <div className="relative h-64 lg:h-72 w-full bg-slate-800 overflow-hidden">
              {!imageFailed ? (
                <img
                  src={DESK_IMAGE}
                  alt="Architectural floor plan, house key, and pen on travertine desk"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-6 text-slate-400 text-sm">
                  QRMortgageCalculator · QRMC
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent" />
            </div>

            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-tight text-white">
                  Built for Homebuyers, Realtors &amp; Loan Officers
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  Print the downloaded QR code on open-house flyers, attach it to pre-approval emails, or switch to Your Website URL to share your custom portal or property page.
                </p>

                <ol className="mt-6 space-y-3 text-sm text-slate-200">
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-teal-400 font-semibold mt-0.5">
                      01.
                    </span>
                    <span>
                      Configure home price, down payment, rate, taxes, insurance, and HOA with instant sliders.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-teal-400 font-semibold mt-0.5">
                      02.
                    </span>
                    <span>
                      Compare 15-year, 30-year, or low-down-payment options side by side.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-teal-400 font-semibold mt-0.5">
                      03.
                    </span>
                    <span>
                      Generate a QR code for either your live mortgage quote or any custom website URL.
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
