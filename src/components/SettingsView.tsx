import { Monitor, Moon, RotateCcw, Sun } from 'lucide-react';
import { BillColorTheme, PrintFormat, ShopProfile, ThemeMode } from '../types/billing';
import {
  BILL_COLOR_THEMES,
  buildUpiUri,
  DEFAULT_SHOP_PROFILE,
} from '../utils/billingStorage';
import UpiQrCode from './UpiQrCode';

interface SettingsViewProps {
  profile: ShopProfile;
  onChange: (updated: ShopProfile) => void;
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    id: 'light',
    label: 'Light',
    description: 'Bright daylight counter view',
    icon: Sun,
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Low-glare night mode',
    icon: Moon,
  },
  {
    id: 'system',
    label: 'System',
    description: 'Match device preference',
    icon: Monitor,
  },
];

export default function SettingsView({
  profile,
  onChange,
  themeMode,
  onThemeModeChange,
}: SettingsViewProps) {
  const update = <K extends keyof ShopProfile>(field: K, value: ShopProfile[K]) => {
    onChange({ ...profile, [field]: value });
  };

  const sampleUpiUri = profile.upiId.trim()
    ? buildUpiUri(
        profile.upiId,
        profile.upiPayeeName || profile.shopName,
        100,
        `${profile.invoicePrefix || 'CCC'}-TEST`
      )
    : '';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-5xl items-start">
      <div className="lg:col-span-8 space-y-6">
        {/* App Theme & Appearance */}
        <section className="surface-3d rounded-xl p-5 space-y-3">
          <div className="border-b border-slate-200/80 dark:border-slate-700/80 pb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              App Theme & Display
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch between Light, Dark, or System appearance. Receipts always print cleanly on white paper.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onThemeModeChange(opt.id)}
                  className={`flex items-start gap-2.5 p-3 rounded-lg border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-500 border-b-[3px] border-b-slate-950 dark:border-b-blue-800 shadow-sm'
                      : 'btn-3d-secondary text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      active ? 'text-white' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active
                          ? 'text-slate-200 dark:text-blue-100'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {opt.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Shop Identity & Registration */}
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-700/80 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Shop & CSC Kendra Details
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Automatically saved in your browser for all future invoices.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChange(DEFAULT_SHOP_PROFILE)}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Defaults</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Shop Name
              </label>
              <input
                type="text"
                value={profile.shopName}
                onChange={(e) => update('shopName', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Subtitle / Kendra Type
              </label>
              <input
                type="text"
                value={profile.subtitle}
                onChange={(e) => update('subtitle', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Address
              </label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => update('address', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => update('phone', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                CSC / Reg. Number
              </label>
              <input
                type="text"
                value={profile.regNumber}
                onChange={(e) => update('regNumber', e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                value={profile.gstNumber}
                onChange={(e) => update('gstNumber', e.target.value.toUpperCase())}
                placeholder="Leave blank if non-GST"
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Invoice Prefix
              </label>
              <input
                type="text"
                value={profile.invoicePrefix}
                onChange={(e) =>
                  update('invoicePrefix', e.target.value.toUpperCase().slice(0, 8))
                }
                placeholder="CCC"
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </section>

        {/* Receipt & Tax Preferences */}
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white border-b border-slate-200/80 dark:border-slate-700/80 pb-3">
            Invoice & Print Preferences
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Default Print Paper Format
              </label>
              <select
                value={profile.printFormat}
                onChange={(e) =>
                  update('printFormat', e.target.value as PrintFormat)
                }
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="standard">Standard A4 / A5 Sheet</option>
                <option value="thermal">80mm Thermal POS Receipt</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Default GST % (0 for No GST)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step="any"
                value={profile.defaultGstPercent}
                onChange={(e) =>
                  update(
                    'defaultGstPercent',
                    Math.max(0, parseFloat(e.target.value) || 0)
                  )
                }
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Bill / Receipt Color Theme
              </label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(BILL_COLOR_THEMES) as BillColorTheme[]).map((key) => {
                  const t = BILL_COLOR_THEMES[key];
                  const selected = (profile.billColor || 'blue') === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => update('billColor', key)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border transition-all cursor-pointer ${
                        selected
                          ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-500 shadow-sm'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/15 dark:border-white/25"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Receipt Footer Note
              </label>
              <input
                type="text"
                value={profile.footerNote}
                onChange={(e) => update('footerNote', e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>
        </section>
      </div>

      {/* UPI QR Code Configuration */}
      <div className="lg:col-span-4 space-y-6">
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <div className="border-b border-slate-200/80 dark:border-slate-700/80 pb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              UPI QR Code on Receipts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Embeds a dynamic scannable QR code with the exact bill amount.
            </p>
          </div>

          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={profile.showUpiQrOnReceipt}
              onChange={(e) => update('showUpiQrOnReceipt', e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
            />
            <span>Show UPI QR on printed receipt</span>
          </label>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Merchant UPI ID (VPA)
            </label>
            <input
              type="text"
              value={profile.upiId}
              onChange={(e) => update('upiId', e.target.value)}
              placeholder="e.g. charvicyber@okicici"
              className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              UPI Payee Name
            </label>
            <input
              type="text"
              value={profile.upiPayeeName}
              onChange={(e) => update('upiPayeeName', e.target.value)}
              placeholder="Charvi Cyber Centre"
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col items-center text-center">
            {sampleUpiUri ? (
              <>
                <div className="bg-white p-2 rounded-lg border border-slate-200">
                  <UpiQrCode uri={sampleUpiUri} size={128} />
                </div>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-300 mt-2">
                  {profile.upiId}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                  Sample ₹100.00 payment QR preview
                </p>
              </>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                Enter your UPI ID above to preview the scannable payment QR code.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
