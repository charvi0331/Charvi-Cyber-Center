import { useMemo, useState } from 'react';
import {
  CopyPlus,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseEntry,
  ExpensePaymentMode,
  SavedInvoice,
} from '../types/billing';
import { createId, formatINR } from '../utils/billingStorage';

interface ExpensesFinanceProps {
  expenses: ExpenseEntry[];
  invoices: SavedInvoice[];
  onAddExpense: (entry: ExpenseEntry) => void;
  onUpdateExpense: (entry: ExpenseEntry) => void;
  onDeleteExpense: (id: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Rent & Electricity',
  'Internet & Recharge',
  'Paper, Toner & Stationery',
  'CSC Wallet / Portal Top-up',
  'Staff & Maintenance',
  'Other Expense',
];

const EXPENSE_PAYMENT_MODES: ExpensePaymentMode[] = ['Cash', 'UPI', 'Bank / Card'];

const QUICK_MONTHLY_PRESETS: Array<{
  title: string;
  category: ExpenseCategory;
  isMonthlyFixed: boolean;
}> = [
  { title: 'Shop Rent', category: 'Rent & Electricity', isMonthlyFixed: true },
  { title: 'Electricity Bill', category: 'Rent & Electricity', isMonthlyFixed: true },
  { title: 'Fiber Broadband Bill', category: 'Internet & Recharge', isMonthlyFixed: true },
  { title: 'A4 Paper & Printer Toner', category: 'Paper, Toner & Stationery', isMonthlyFixed: false },
  { title: 'CSC Wallet Top-up', category: 'CSC Wallet / Portal Top-up', isMonthlyFixed: false },
];

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return monthKey;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function formatShortDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default function ExpensesFinance({
  expenses,
  invoices,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
}: ExpensesFinanceProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [viewAllMonths, setViewAllMonths] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'All' | ExpenseCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Rent & Electricity');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState<string>(() => getTodayDateString());
  const [paymentMode, setPaymentMode] = useState<ExpensePaymentMode>('Cash');
  const [referenceNote, setReferenceNote] = useState('');
  const [isMonthlyFixed, setIsMonthlyFixed] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('Rent & Electricity');
    setAmount('');
    setDate(getTodayDateString());
    setPaymentMode('Cash');
    setReferenceNote('');
    setIsMonthlyFixed(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Math.max(0, parseFloat(amount) || 0);
    if (!title.trim() || numericAmount <= 0) return;

    if (editingId) {
      const existing = expenses.find((ex) => ex.id === editingId);
      onUpdateExpense({
        id: editingId,
        title: title.trim(),
        category,
        amount: numericAmount,
        date: date || getTodayDateString(),
        paymentMode,
        referenceNote: referenceNote.trim(),
        isMonthlyFixed,
        createdAt: existing?.createdAt || new Date().toISOString(),
      });
    } else {
      onAddExpense({
        id: createId('exp'),
        title: title.trim(),
        category,
        amount: numericAmount,
        date: date || getTodayDateString(),
        paymentMode,
        referenceNote: referenceNote.trim(),
        isMonthlyFixed,
        createdAt: new Date().toISOString(),
      });
    }
    resetForm();
  };

  const handleEditStart = (exp: ExpenseEntry) => {
    setEditingId(exp.id);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setDate(exp.date);
    setPaymentMode(exp.paymentMode);
    setReferenceNote(exp.referenceNote);
    setIsMonthlyFixed(exp.isMonthlyFixed);
  };

  const handleRepeatForCurrentMonth = (exp: ExpenseEntry) => {
    const today = getTodayDateString();
    onAddExpense({
      ...exp,
      id: createId('exp'),
      date: today,
      createdAt: new Date().toISOString(),
    });
  };

  const periodInvoices = useMemo(() => {
    if (viewAllMonths) return invoices;
    return invoices.filter((inv) => inv.createdAt.slice(0, 7) === selectedMonth);
  }, [invoices, selectedMonth, viewAllMonths]);

  const periodExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (!viewAllMonths && exp.date.slice(0, 7) !== selectedMonth) return false;
      if (categoryFilter !== 'All' && exp.category !== categoryFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        exp.title.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q) ||
        exp.referenceNote.toLowerCase().includes(q)
      );
    });
  }, [expenses, selectedMonth, viewAllMonths, categoryFilter, searchQuery]);

  const periodAllExpensesTotal = useMemo(() => {
    const scoped = viewAllMonths
      ? expenses
      : expenses.filter((exp) => exp.date.slice(0, 7) === selectedMonth);
    return scoped.reduce((sum, exp) => sum + exp.amount, 0);
  }, [expenses, selectedMonth, viewAllMonths]);

  const financeSummary = useMemo(() => {
    const billedRevenue = periodInvoices.reduce((s, inv) => s + inv.grandTotal, 0);
    const collectedRevenue = periodInvoices.reduce((s, inv) => s + inv.amountPaid, 0);
    const totalExpenses = periodAllExpensesTotal;
    const netProfit = billedRevenue - totalExpenses;
    return { billedRevenue, collectedRevenue, totalExpenses, netProfit };
  }, [periodInvoices, periodAllExpensesTotal]);

  const categoryBreakdown = useMemo(() => {
    const scoped = viewAllMonths
      ? expenses
      : expenses.filter((exp) => exp.date.slice(0, 7) === selectedMonth);
    const map = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) map.set(cat, 0);
    for (const exp of scoped) {
      map.set(exp.category, (map.get(exp.category) || 0) + exp.amount);
    }
    const maxVal = Math.max(1, ...Array.from(map.values()));
    return Array.from(map.entries())
      .map(([cat, total]) => ({
        category: cat,
        total,
        percentOfMax: Math.round((total / maxVal) * 100),
      }))
      .filter((row) => row.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [expenses, selectedMonth, viewAllMonths]);

  const monthlyRollup = useMemo(() => {
    const months = new Set<string>();
    months.add(getCurrentMonthKey());
    for (const inv of invoices) months.add(inv.createdAt.slice(0, 7));
    for (const exp of expenses) months.add(exp.date.slice(0, 7));

    return Array.from(months)
      .sort((a, b) => b.localeCompare(a))
      .map((monthKey) => {
        const mInvoices = invoices.filter(
          (inv) => inv.createdAt.slice(0, 7) === monthKey
        );
        const mExpenses = expenses.filter(
          (exp) => exp.date.slice(0, 7) === monthKey
        );
        const revenue = mInvoices.reduce((s, i) => s + i.grandTotal, 0);
        const expenseTotal = mExpenses.reduce((s, e) => s + e.amount, 0);
        return {
          monthKey,
          billCount: mInvoices.length,
          expenseCount: mExpenses.length,
          revenue,
          expenseTotal,
          net: revenue - expenseTotal,
        };
      });
  }, [invoices, expenses]);

  const handleExportCsv = () => {
    if (periodExpenses.length === 0) return;
    const headers = [
      'Date',
      'Particulars',
      'Category',
      'Amount (INR)',
      'Payment Mode',
      'Monthly Fixed',
      'Reference / Bill Note',
    ];
    const escapeCsv = (val: string | number | boolean) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const rows = periodExpenses.map((e) => [
      e.date,
      e.title,
      e.category,
      e.amount.toFixed(2),
      e.paymentMode,
      e.isMonthlyFixed ? 'Yes' : 'No',
      e.referenceNote || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charvi-csc-expenses-${
      viewAllMonths ? 'all' : selectedMonth
    }.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Period Selector Bar */}
      <section className="surface-3d rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {viewAllMonths
              ? 'All-Time Finance & Expense Ledger'
              : `${formatMonthLabel(selectedMonth)} · Finance Summary`}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track monthly rent, electricity, internet, CSC wallet top-ups, and net shop profit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="surface-3d-inset inline-flex p-1 rounded-md">
            <button
              type="button"
              onClick={() => setViewAllMonths(false)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                !viewAllMonths
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Monthly View
            </button>
            <button
              type="button"
              onClick={() => setViewAllMonths(true)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                viewAllMonths
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Months
            </button>
          </div>

          {!viewAllMonths && (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthKey())}
              aria-label="Select month"
              className="px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          )}
        </div>
      </section>

      {/* 4-Column Finance KPI Strip */}
      <section
        aria-label="Finance Summary"
        className="surface-3d rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Billed Revenue</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {formatINR(financeSummary.billedRevenue)}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {periodInvoices.length} {periodInvoices.length === 1 ? 'bill' : 'bills'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Cash & UPI Collected
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-blue-800 dark:text-blue-400">
            {formatINR(financeSummary.collectedRevenue)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Actual payments received
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Expenses</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {formatINR(financeSummary.totalExpenses)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Shop & CSC operating costs
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {financeSummary.netProfit >= 0 ? 'Net Profit' : 'Net Deficit'}
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              financeSummary.netProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatINR(financeSummary.netProfit)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Revenue minus expenses
          </div>
        </div>
      </section>

      {/* Log Expense Form + Category Breakdown Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 surface-3d rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingId ? 'Edit Expense Entry' : 'Add Monthly / Shop Expense'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Record bills, top-ups, and fixed monthly overheads.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Edit</span>
              </button>
            )}
          </div>

          {/* Quick Monthly Expense Presets */}
          {!editingId && (
            <div className="flex flex-wrap gap-2 mb-4">
              {QUICK_MONTHLY_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    setTitle(preset.title);
                    setCategory(preset.category);
                    setIsMonthlyFixed(preset.isMonthlyFixed);
                  }}
                  className="btn-3d-key px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                >
                  + {preset.title}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Expense Particulars
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Shop Rent December, JioFiber Bill"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-6">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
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

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Expense Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Paid Via
              </label>
              <select
                value={paymentMode}
                onChange={(e) =>
                  setPaymentMode(e.target.value as ExpensePaymentMode)
                }
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {EXPENSE_PAYMENT_MODES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-7">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Bill / Receipt Ref (Optional)
              </label>
              <input
                type="text"
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
                placeholder="UTR / Meter No / Vendor Bill #"
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-5 flex items-end justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMonthlyFixed}
                  onChange={(e) => setIsMonthlyFixed(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                />
                <span>Monthly Fixed Bill</span>
              </label>

              <button
                type="submit"
                className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Save Changes' : 'Add Expense'}</span>
              </button>
            </div>
          </form>
        </section>

        {/* Category Breakdown & Monthly Rollup */}
        <section className="xl:col-span-5 surface-3d rounded-xl p-5 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Expense by Category
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {viewAllMonths
                ? 'Distribution across all recorded expenses'
                : `Breakdown for ${formatMonthLabel(selectedMonth)}`}
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              No expenses recorded for this period yet.
            </p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.map((item) => (
                <div key={item.category}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {item.category}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {formatINR(item.total)}
                    </span>
                  </div>
                  <div className="h-2 w-full surface-3d-inset rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full"
                      style={{ width: `${item.percentOfMax}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Month-by-Month Profit Table */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Month-by-Month Finance Overview
            </h4>
            <div className="overflow-x-auto max-h-48">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-1.5 pr-2">Month</th>
                    <th className="py-1.5 px-2 text-right">Revenue</th>
                    <th className="py-1.5 px-2 text-right">Expenses</th>
                    <th className="py-1.5 pl-2 text-right">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {monthlyRollup.map((m) => (
                    <tr
                      key={m.monthKey}
                      onClick={() => {
                        setSelectedMonth(m.monthKey);
                        setViewAllMonths(false);
                      }}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
                    >
                      <td className="py-1.5 pr-2 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {formatMonthLabel(m.monthKey)}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {formatINR(m.revenue)}
                      </td>
                      <td className="py-1.5 px-2 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                        {formatINR(m.expenseTotal)}
                      </td>
                      <td
                        className={`py-1.5 pl-2 text-right font-mono tabular-nums font-semibold ${
                          m.net >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {formatINR(m.net)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>

      {/* Expense Ledger Table */}
      <section className="surface-3d rounded-xl">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search expense title, category, or ref..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as 'All' | ExpenseCategory)
              }
              aria-label="Filter expenses by category"
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={periodExpenses.length === 0}
              onClick={handleExportCsv}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {periodExpenses.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              No expense entries for this period
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Use the form above or click a quick preset like Shop Rent or Electricity Bill to log your first expense.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-3">Particulars</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {periodExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(exp.date)}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {exp.title}
                        {exp.isMonthlyFixed && (
                          <span className="ml-2 text-[11px] font-normal text-blue-700 dark:text-blue-400">
                            · Monthly Fixed
                          </span>
                        )}
                      </div>
                      {exp.referenceNote && (
                        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          Ref: {exp.referenceNote}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {exp.category}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {exp.paymentMode}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-950 dark:text-white whitespace-nowrap">
                      {formatINR(exp.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {exp.isMonthlyFixed && (
                          <button
                            type="button"
                            onClick={() => handleRepeatForCurrentMonth(exp)}
                            title="Log a fresh copy for today"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-800/70 rounded cursor-pointer"
                          >
                            <CopyPlus className="w-3 h-3" />
                            <span>Log Again</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEditStart(exp)}
                          title="Edit Expense"
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === exp.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteExpense(exp.id);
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
                            onClick={() => setConfirmDeleteId(exp.id)}
                            aria-label={`Delete ${exp.title}`}
                            className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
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
