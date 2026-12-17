import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CashUpiAdjustment,
  CashUpiChannel,
  CashUpiDirection,
  ExpenseEntry,
  SavedInvoice,
} from '../types/billing';
import { createId, formatDateTime, formatINR } from '../utils/billingStorage';

interface CashUpiMonitorProps {
  invoices: SavedInvoice[];
  expenses: ExpenseEntry[];
  adjustments: CashUpiAdjustment[];
  openingCash: number;
  onOpeningCashChange: (amount: number) => void;
  onAddAdjustment: (entry: CashUpiAdjustment) => void;
  onDeleteAdjustment: (id: string) => void;
}

type PeriodMode = 'today' | 'month' | 'all' | 'date';
type ChannelFilter = 'all' | 'Cash' | 'UPI';

interface LedgerRow {
  id: string;
  source: 'Bill' | 'Expense' | 'Adjustment';
  channel: CashUpiChannel;
  direction: CashUpiDirection;
  title: string;
  subtitle: string;
  amount: number;
  dateStr: string; // YYYY-MM-DD
  sortIso: string;
  displayTime: string;
  adjustmentId?: string;
}

const ADJUSTMENT_PRESETS: Array<{
  title: string;
  channel: CashUpiChannel;
  direction: CashUpiDirection;
}> = [
  { title: 'Bank Cash Deposit', channel: 'Cash', direction: 'out' },
  { title: 'Cash Float Added', channel: 'Cash', direction: 'in' },
  { title: 'Owner Withdrawal', channel: 'Cash', direction: 'out' },
  { title: 'AEPS / Digipay Payout', channel: 'Cash', direction: 'out' },
  { title: 'UPI Wallet Load', channel: 'UPI', direction: 'out' },
  { title: 'Manual UPI Received', channel: 'UPI', direction: 'in' },
];

const DENOMINATIONS = [
  { label: '₹500', value: 500 },
  { label: '₹200', value: 200 },
  { label: '₹100', value: 100 },
  { label: '₹50', value: 50 },
  { label: '₹20', value: 20 },
  { label: '₹10', value: 10 },
  { label: 'Coins ₹', value: 1 },
] as const;

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export default function CashUpiMonitor({
  invoices,
  expenses,
  adjustments,
  openingCash,
  onOpeningCashChange,
  onAddAdjustment,
  onDeleteAdjustment,
}: CashUpiMonitorProps) {
  const todayStr = getTodayDateString();
  const currentMonthStr = todayStr.slice(0, 7);

  const [periodMode, setPeriodMode] = useState<PeriodMode>('today');
  const [customDate, setCustomDate] = useState<string>(todayStr);
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Adjustment Form State
  const [channel, setChannel] = useState<CashUpiChannel>('Cash');
  const [direction, setDirection] = useState<CashUpiDirection>('out');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState<string>(todayStr);
  const [referenceNote, setReferenceNote] = useState('');

  // Physical Cash Denomination Counter State
  const [counts, setCounts] = useState<Record<number, number>>({
    500: 0,
    200: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
    1: 0,
  });

  // Merge all Cash & UPI transactions
  const allTransactions = useMemo<LedgerRow[]>(() => {
    const rows: LedgerRow[] = [];

    for (const inv of invoices) {
      if (inv.amountPaid <= 0) continue;
      if (inv.paymentMode !== 'Cash' && inv.paymentMode !== 'UPI') continue;
      const dateStr = getLocalDateKey(inv.createdAt);
      rows.push({
        id: `bill-${inv.id}`,
        source: 'Bill',
        channel: inv.paymentMode,
        direction: 'in',
        title: `${inv.invoiceNumber} · ${inv.customerName || 'Walk-in Customer'}`,
        subtitle: inv.referenceNumber ? `Ref: ${inv.referenceNumber}` : inv.items.map((i) => i.description).join(', '),
        amount: inv.amountPaid,
        dateStr,
        sortIso: inv.createdAt,
        displayTime: formatDateTime(inv.createdAt),
      });
    }

    for (const exp of expenses) {
      if (exp.paymentMode !== 'Cash' && exp.paymentMode !== 'UPI') continue;
      rows.push({
        id: `exp-${exp.id}`,
        source: 'Expense',
        channel: exp.paymentMode,
        direction: 'out',
        title: exp.title,
        subtitle: exp.referenceNote
          ? `${exp.category} · Ref: ${exp.referenceNote}`
          : exp.category,
        amount: exp.amount,
        dateStr: exp.date,
        sortIso: `${exp.date}T12:00:00`,
        displayTime: exp.date,
      });
    }

    for (const adj of adjustments) {
      rows.push({
        id: `adj-${adj.id}`,
        source: 'Adjustment',
        channel: adj.channel,
        direction: adj.direction,
        title: adj.title,
        subtitle: adj.referenceNote || 'Manual Counter Entry',
        amount: adj.amount,
        dateStr: adj.date,
        sortIso: adj.createdAt || `${adj.date}T12:00:00`,
        displayTime: adj.date,
        adjustmentId: adj.id,
      });
    }

    return rows.sort((a, b) => b.sortIso.localeCompare(a.sortIso));
  }, [invoices, expenses, adjustments]);

  // All-time Cash Drawer Balance = Opening Cash + Total Cash In - Total Cash Out
  const overallBalances = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    let upiIn = 0;
    let upiOut = 0;

    for (const row of allTransactions) {
      if (row.channel === 'Cash') {
        if (row.direction === 'in') cashIn += row.amount;
        else cashOut += row.amount;
      } else {
        if (row.direction === 'in') upiIn += row.amount;
        else upiOut += row.amount;
      }
    }

    const drawerCash = openingCash + cashIn - cashOut;
    const netUpiAllTime = upiIn - upiOut;
    return { drawerCash, netUpiAllTime, cashIn, cashOut, upiIn, upiOut };
  }, [allTransactions, openingCash]);

  // Period-filtered transactions
  const periodTransactions = useMemo(() => {
    return allTransactions.filter((row) => {
      if (periodMode === 'today' && row.dateStr !== todayStr) return false;
      if (periodMode === 'month' && !row.dateStr.startsWith(currentMonthStr)) {
        return false;
      }
      if (periodMode === 'date' && row.dateStr !== customDate) return false;
      return true;
    });
  }, [allTransactions, periodMode, todayStr, currentMonthStr, customDate]);

  const periodStats = useMemo(() => {
    let cashIn = 0;
    let cashOut = 0;
    let upiIn = 0;
    let upiOut = 0;

    for (const row of periodTransactions) {
      if (row.channel === 'Cash') {
        if (row.direction === 'in') cashIn += row.amount;
        else cashOut += row.amount;
      } else {
        if (row.direction === 'in') upiIn += row.amount;
        else upiOut += row.amount;
      }
    }

    return {
      cashIn,
      cashOut,
      cashNet: cashIn - cashOut,
      upiIn,
      upiOut,
      upiNet: upiIn - upiOut,
      combinedNet: cashIn - cashOut + (upiIn - upiOut),
    };
  }, [periodTransactions]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodTransactions.filter((row) => {
      if (channelFilter !== 'all' && row.channel !== channelFilter) return false;
      if (!q) return true;
      return (
        row.title.toLowerCase().includes(q) ||
        row.subtitle.toLowerCase().includes(q) ||
        row.source.toLowerCase().includes(q)
      );
    });
  }, [periodTransactions, channelFilter, searchQuery]);

  const physicalCashTotal = useMemo(() => {
    return DENOMINATIONS.reduce(
      (sum, d) => sum + d.value * (Number(counts[d.value]) || 0),
      0
    );
  }, [counts]);

  const drawerVariance = physicalCashTotal - overallBalances.drawerCash;

  const handleAddAdjustmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, parseFloat(amount) || 0);
    if (!title.trim() || numericAmount <= 0) return;

    onAddAdjustment({
      id: createId('adj'),
      channel,
      direction,
      title: title.trim(),
      amount: numericAmount,
      date: date || todayStr,
      referenceNote: referenceNote.trim(),
      createdAt: new Date().toISOString(),
    });

    setTitle('');
    setAmount('');
    setReferenceNote('');
  };

  const handleExportCsv = () => {
    if (visibleRows.length === 0) return;
    const headers = [
      'Date',
      'Source',
      'Channel',
      'Direction',
      'Particulars',
      'Details',
      'Amount (INR)',
    ];
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const rows = visibleRows.map((r) => [
      r.displayTime,
      r.source,
      r.channel,
      r.direction === 'in' ? 'In (+)' : 'Out (-)',
      r.title,
      r.subtitle,
      r.amount.toFixed(2),
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charvi-csc-cash-upi-${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Filter & Opening Cash Bar */}
      <section className="surface-3d rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Live UPI & Cash Monitor
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically tracks bill collections, shop expenses, cash drawer balance, and UPI inflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Opening Float Input */}
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1">
            <label
              htmlFor="opening-cash-input"
              className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap"
            >
              Opening Cash (₹):
            </label>
            <input
              id="opening-cash-input"
              type="number"
              min={0}
              step="any"
              value={openingCash}
              onChange={(e) =>
                onOpeningCashChange(Math.max(0, parseFloat(e.target.value) || 0))
              }
              className="w-24 text-right text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {/* Period Switcher */}
          <div className="surface-3d-inset inline-flex p-1 rounded-md">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'month', label: 'This Month' },
                { id: 'all', label: 'All Time' },
                { id: 'date', label: 'Pick Date' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriodMode(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  periodMode === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {periodMode === 'date' && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value || todayStr)}
              aria-label="Filter by specific date"
              className="px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          )}
        </div>
      </section>

      {/* 4-Column Cash & UPI KPI Strip */}
      <section
        aria-label="Cash and UPI Summary"
        className="surface-3d rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Expected Cash in Drawer
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              overallBalances.drawerCash >= 0
                ? 'text-slate-950 dark:text-white'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatINR(overallBalances.drawerCash)}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Opening {formatINR(openingCash)} + Net Cash
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Cash Flow ({periodMode === 'today' ? 'Today' : periodMode === 'month' ? 'Month' : periodMode === 'date' ? customDate : 'All Time'})
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              periodStats.cashNet >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatINR(periodStats.cashNet)}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            In {formatINR(periodStats.cashIn)} · Out {formatINR(periodStats.cashOut)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            UPI Flow ({periodMode === 'today' ? 'Today' : periodMode === 'month' ? 'Month' : periodMode === 'date' ? customDate : 'All Time'})
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              periodStats.upiNet >= 0
                ? 'text-blue-700 dark:text-blue-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatINR(periodStats.upiNet)}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            In {formatINR(periodStats.upiIn)} · Out {formatINR(periodStats.upiOut)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Combined Cash + UPI Net
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {formatINR(periodStats.combinedNet)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            All-time Net UPI:{' '}
            <span className="font-mono tabular-nums">
              {formatINR(overallBalances.netUpiAllTime)}
            </span>
          </div>
        </div>
      </section>

      {/* Middle Split: Manual Cash/UPI Entry + Physical Denomination Counter */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Manual Cash / UPI Adjustment Logger */}
        <section className="xl:col-span-7 surface-3d rounded-xl p-5">
          <div className="mb-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Record Cash / UPI Transfer or Drawer Entry
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Log bank cash deposits, cash float added, owner withdrawals, AEPS payouts, or manual UPI transfers.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {ADJUSTMENT_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => {
                  setTitle(preset.title);
                  setChannel(preset.channel);
                  setDirection(preset.direction);
                }}
                className="btn-3d-key px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
              >
                {preset.title} ({preset.channel})
              </button>
            ))}
          </div>

          <form
            onSubmit={handleAddAdjustmentSubmit}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3"
          >
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Channel
              </label>
              <div className="surface-3d-inset grid grid-cols-2 p-1 rounded-md">
                {(['Cash', 'UPI'] as CashUpiChannel[]).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannel(ch)}
                    className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                      channel === ch
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Transaction Type
              </label>
              <div className="surface-3d-inset grid grid-cols-2 p-1 rounded-md">
                <button
                  type="button"
                  onClick={() => setDirection('in')}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    direction === 'in'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Money In (+)
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('out')}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    direction === 'out'
                      ? 'bg-red-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Money Out (-)
                </button>
              </div>
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Particulars / Description
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deposited cash in SBI"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                required
                min={0.01}
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-8">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                UTR / Reference Note (Optional)
              </label>
              <input
                type="text"
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                placeholder="UTR number, slip ref, or handover note"
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-4 flex items-end">
              <button
                type="submit"
                className="btn-3d-primary w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Entry</span>
              </button>
            </div>
          </form>
        </section>

        {/* Physical Cash Drawer Denomination Counter */}
        <section className="xl:col-span-5 surface-3d rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Cash Drawer Counter
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Count physical notes to verify against expected drawer cash.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCounts({ 500: 0, 200: 0, 100: 0, 50: 0, 20: 0, 10: 0, 1: 0 })
              }
              className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2">
            {DENOMINATIONS.map((denom) => {
              const qty = counts[denom.value] || 0;
              const lineVal = qty * denom.value;
              return (
                <div
                  key={denom.value}
                  className="flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5"
                >
                  <span className="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 w-14">
                    {denom.label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={qty}
                    onChange={(e) =>
                      setCounts((prev) => ({
                        ...prev,
                        [denom.value]: Math.max(0, parseInt(e.target.value, 10) || 0),
                      }))
                    }
                    aria-label={`Count of ${denom.label}`}
                    className="w-14 px-1.5 py-1 text-center text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 w-16 text-right">
                    ₹{lineVal}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 surface-3d-inset rounded-lg p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Physical Cash Counted</span>
              <span className="font-mono tabular-nums font-bold text-slate-950 dark:text-white">
                {formatINR(physicalCashTotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600 dark:text-slate-400">Expected in Drawer</span>
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                {formatINR(overallBalances.drawerCash)}
              </span>
            </div>
            <div className="pt-1.5 border-t border-slate-300 dark:border-slate-700 flex justify-between font-semibold">
              <span className="text-slate-700 dark:text-slate-300">Drawer Match</span>
              <span
                className={`font-mono tabular-nums ${
                  Math.abs(drawerVariance) < 0.01
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : drawerVariance > 0
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {Math.abs(drawerVariance) < 0.01
                  ? 'Exact Match'
                  : drawerVariance > 0
                  ? `Excess +${formatINR(drawerVariance)}`
                  : `Short ${formatINR(drawerVariance)}`}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Unified Cash & UPI Stream */}
      <section className="surface-3d rounded-xl">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bill #, customer, expense, or UTR..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="surface-3d-inset inline-flex p-1 rounded-md">
              {(
                [
                  { id: 'all', label: 'All (Cash + UPI)' },
                  { id: 'Cash', label: 'Cash Only' },
                  { id: 'UPI', label: 'UPI Only' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChannelFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    channelFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={visibleRows.length === 0}
              onClick={handleExportCsv}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              No Cash or UPI transactions in this period
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bills paid in Cash or UPI, expenses, and manual drawer adjustments will appear here live.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-4">Date / Time</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3">Channel</th>
                  <th className="py-2.5 px-3">Particulars & Details</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {visibleRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.displayTime}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap">
                      {row.source}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.channel === 'UPI'
                            ? 'text-blue-700 dark:text-blue-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {row.channel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 max-w-[320px]">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">
                        {row.title}
                      </div>
                      {row.subtitle && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {row.subtitle}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          row.direction === 'in'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {row.direction === 'in' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {row.direction === 'in' ? '+' : '-'}
                          {formatINR(row.amount)}
                        </span>
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {row.adjustmentId ? (
                        confirmDeleteId === row.adjustmentId ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAdjustment(row.adjustmentId!);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-1 text-[11px] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(row.adjustmentId!)}
                            aria-label={`Delete ${row.title}`}
                            className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500">Auto</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
