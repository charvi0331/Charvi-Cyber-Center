import {
  ComputedSalaryBreakdown,
  SalarySlipRecord,
  ShopProfile,
  WorkerProfile,
} from '../types/billing';
import { BILL_COLOR_THEMES, formatINR } from '../utils/billingStorage';

interface SalarySlipPreviewProps {
  profile: ShopProfile;
  worker: WorkerProfile;
  monthKey: string;
  slip: SalarySlipRecord;
  breakdown: ComputedSalaryBreakdown;
  isPrintView?: boolean;
}

function formatMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return monthKey;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default function SalarySlipPreview({
  profile,
  worker,
  monthKey,
  slip,
  breakdown,
  isPrintView = false,
}: SalarySlipPreviewProps) {
  const theme = BILL_COLOR_THEMES[profile.billColor || 'blue'] || BILL_COLOR_THEMES.blue;
  const monthLabel = formatMonthYear(monthKey);

  return (
    <div
      className={`bg-white text-slate-900 overflow-hidden ${
        isPrintView
          ? 'print-standard p-6 text-sm'
          : 'rounded-lg p-6 text-sm receipt-3d-sheet'
      }`}
      style={{ borderTop: `4px solid ${theme.accentHex}` }}
    >
      {/* Employer Header */}
      <div
        className={`border-b ${theme.borderClass} pb-3 flex items-start justify-between gap-4`}
      >
        <div>
          <h3 className={`font-display font-bold tracking-tight text-lg ${theme.titleClass}`}>
            {profile.shopName || 'Charvi Cyber Centre'}
          </h3>
          {profile.subtitle && (
            <p className="text-xs text-slate-600 mt-0.5">{profile.subtitle}</p>
          )}
          <p className="text-xs text-slate-600 mt-1">{profile.address}</p>
          <p className="text-xs text-slate-700 font-mono tabular-nums mt-0.5">
            Ph: {profile.phone}
            {profile.regNumber ? ` · ${profile.regNumber}` : ''}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className={`text-xs font-bold tracking-wide ${theme.accentTextClass}`}>
            Salary Slip
          </div>
          <div className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
            {slip.slipNumber}
          </div>
          <div className="text-xs font-medium text-slate-700 mt-0.5">
            {monthLabel}
          </div>
          <div
            className={`text-xs font-semibold mt-0.5 ${
              slip.paymentStatus === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {slip.paymentStatus === 'Paid' ? 'Paid' : 'Pending Payment'}
          </div>
        </div>
      </div>

      {/* Employee Details Grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 py-3 border-b border-slate-200 text-xs">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Employee Name</span>
          <span className="font-semibold text-slate-900 text-right">{worker.name}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Employee ID</span>
          <span className="font-mono tabular-nums font-medium text-slate-900">
            {worker.employeeCode}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Designation</span>
          <span className="font-medium text-slate-900 text-right">
            {worker.role || 'Staff'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Phone</span>
          <span className="font-mono tabular-nums text-slate-700">
            {worker.phone || '—'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Base Salary</span>
          <span className="font-mono tabular-nums font-medium text-slate-900">
            {formatINR(worker.monthlySalary)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Pay Mode</span>
          <span className="font-medium text-slate-900">{slip.paymentMode}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Joining Date</span>
          <span className="font-mono tabular-nums text-slate-700">
            {formatDisplayDate(worker.joiningDate)}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Pay Date</span>
          <span className="font-mono tabular-nums text-slate-700">
            {slip.paymentStatus === 'Paid' ? formatDisplayDate(slip.paidDate) : '—'}
          </span>
        </div>
      </div>

      {/* Attendance Summary Strip */}
      <div className="py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700">
          <span>
            Present: <strong className="font-mono tabular-nums">{breakdown.presentDays}</strong>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Half: <strong className="font-mono tabular-nums">{breakdown.halfDays}</strong>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Leave/Off:{' '}
            <strong className="font-mono tabular-nums">
              {breakdown.paidLeaveDays + breakdown.holidayDays}
            </strong>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Absent: <strong className="font-mono tabular-nums">{breakdown.absentDays}</strong>
          </span>
          {breakdown.overtimeHours > 0 && (
            <>
              <span className="text-slate-300">·</span>
              <span>
                OT: <strong className="font-mono tabular-nums">{breakdown.overtimeHours}h</strong>
              </span>
            </>
          )}
        </div>
        <div className="font-mono tabular-nums font-semibold text-slate-900">
          Payable Days: {breakdown.payableDays} / {breakdown.workingDaysBasis}
        </div>
      </div>

      {/* Earnings & Deductions Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
        <div className="border border-slate-200 rounded-md overflow-hidden">
          <div
            className={`px-3 py-1.5 text-xs font-semibold border-b ${theme.borderClass} ${theme.headerBgClass} ${theme.headerTextClass}`}
          >
            Earnings
          </div>
          <div className="p-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">
                Earned Basic ({breakdown.payableDays}d × {formatINR(breakdown.perDayRate)})
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(breakdown.earnedBasic)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">
                Overtime ({breakdown.overtimeHours} hrs)
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(breakdown.overtimePay)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Bonus / Incentive</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(breakdown.bonus)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold text-slate-900">
              <span>Gross Earnings</span>
              <span className="font-mono tabular-nums">
                {formatINR(breakdown.grossEarnings)}
              </span>
            </div>
          </div>
        </div>

        <div className="border border-slate-200 rounded-md overflow-hidden">
          <div className="px-3 py-1.5 text-xs font-semibold border-b border-slate-200 bg-slate-100 text-slate-700">
            Deductions
          </div>
          <div className="p-3 space-y-2 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Advance Recovery</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(breakdown.advanceDeduction)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-600">Other / Late Deduction</span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatINR(breakdown.otherDeduction)}
              </span>
            </div>
            <div className="flex justify-between gap-2 text-transparent select-none" aria-hidden="true">
              <span>Spacer</span>
              <span>—</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex justify-between font-semibold text-slate-900">
              <span>Total Deductions</span>
              <span className="font-mono tabular-nums">
                {formatINR(breakdown.totalDeductions)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Net Payable Banner */}
      <div
        className={`mt-4 flex flex-wrap justify-between items-baseline gap-2 px-3.5 py-2.5 rounded border ${theme.borderClass} ${theme.totalBgClass} ${theme.titleClass}`}
      >
        <div>
          <div className="text-sm font-bold">Net Salary Payable</div>
          {slip.paymentRef.trim() && (
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              Payment Ref: {slip.paymentRef.trim()}
            </div>
          )}
        </div>
        <div className="font-mono tabular-nums text-lg font-bold">
          {formatINR(breakdown.netPayable)}
        </div>
      </div>

      {slip.remarks.trim() && (
        <div className="mt-3 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Remarks: </span>
          {slip.remarks.trim()}
        </div>
      )}

      {/* Signatures */}
      <div className="mt-8 pt-4 grid grid-cols-2 gap-8 text-xs text-slate-600">
        <div>
          <div className="border-t border-slate-300 pt-1.5 w-44">
            Employee Signature
          </div>
        </div>
        <div className="text-right flex flex-col items-end">
          <div className="border-t border-slate-300 pt-1.5 w-44 text-right">
            Authorised Signatory ({profile.shopName || 'Employer'})
          </div>
        </div>
      </div>

      <p className="mt-4 pt-2 border-t border-slate-200 text-center text-[11px] text-slate-500">
        Computer-generated salary slip · {profile.shopName || 'Charvi Cyber Centre'}
      </p>
    </div>
  );
}
