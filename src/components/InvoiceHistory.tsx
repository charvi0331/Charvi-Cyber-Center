import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  Printer,
  RotateCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { PrintFormat, SavedInvoice, ShopProfile } from '../types/billing';
import {
  calculateInvoiceTotals,
  formatDateTime,
  formatINR,
  isTodayIso,
} from '../utils/billingStorage';
import ReceiptPreview from './ReceiptPreview';

interface InvoiceHistoryProps {
  invoices: SavedInvoice[];
  profile: ShopProfile;
  printFormat: PrintFormat;
  onReloadInvoice: (invoice: SavedInvoice) => void;
  onMarkPaid: (invoiceId: string) => void;
  onDeleteInvoice: (invoiceId: string) => void;
  onStartNewBill: () => void;
}

type StatusFilter = 'all' | 'paid' | 'due';
type DateFilter = 'all' | 'today' | 'week' | 'month';

export default function InvoiceHistory({
  invoices,
  profile,
  printFormat,
  onReloadInvoice,
  onMarkPaid,
  onDeleteInvoice,
  onStartNewBill,
}: InvoiceHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [reprintInvoice, setReprintInvoice] = useState<SavedInvoice | null>(null);

  const summary = useMemo(() => {
    let todayRevenue = 0;
    let todayBills = 0;
    let totalRevenue = 0;
    let totalDue = 0;

    for (const inv of invoices) {
      totalRevenue += inv.grandTotal;
      totalDue += inv.balanceDue;
      if (isTodayIso(inv.createdAt)) {
        todayRevenue += inv.grandTotal;
        todayBills += 1;
      }
    }

    return { todayRevenue, todayBills, totalRevenue, totalDue };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    return invoices.filter((inv) => {
      if (statusFilter === 'paid' && inv.balanceDue > 0.01) return false;
      if (statusFilter === 'due' && inv.balanceDue <= 0.01) return false;

      if (dateFilter === 'today' && !isTodayIso(inv.createdAt)) return false;
      if (dateFilter === 'week') {
        const d = new Date(inv.createdAt);
        if (d < weekAgo) return false;
      }
      if (dateFilter === 'month') {
        const d = new Date(inv.createdAt);
        if (
          d.getMonth() !== now.getMonth() ||
          d.getFullYear() !== now.getFullYear()
        ) {
          return false;
        }
      }

      if (!q) return true;
      const itemMatch = inv.items.some((item) =>
        item.description.toLowerCase().includes(q)
      );
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.referenceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.toLowerCase().includes(q) ||
        inv.notes.toLowerCase().includes(q) ||
        itemMatch
      );
    });
  }, [invoices, searchQuery, statusFilter, dateFilter]);

  const handleExportCsv = () => {
    if (filteredInvoices.length === 0) return;
    const headers = [
      'Invoice Number',
      'Reference Number',
      'Date',
      'Customer Name',
      'Customer Phone',
      'Services',
      'Payment Mode',
      'Subtotal',
      'Discount',
      'GST',
      'Grand Total',
      'Amount Paid',
      'Balance Due',
      'Notes',
    ];
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = filteredInvoices.map((inv) => [
      inv.invoiceNumber,
      inv.referenceNumber || '',
      formatDateTime(inv.createdAt),
      inv.customerName || 'Walk-in Customer',
      inv.customerPhone || '',
      inv.items.map((i) => `${i.description} (x${i.qty})`).join('; '),
      inv.paymentMode,
      inv.subtotal.toFixed(2),
      inv.discountAmount.toFixed(2),
      inv.gstAmount.toFixed(2),
      inv.grandTotal.toFixed(2),
      inv.amountPaid.toFixed(2),
      inv.balanceDue.toFixed(2),
      inv.notes || '',
    ]);

    const csvContent = [headers, ...rows]
      .map((r) => r.map(escapeCsv).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charvi-csc-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const reprintCalculations = useMemo(() => {
    if (!reprintInvoice) return null;
    return calculateInvoiceTotals(
      reprintInvoice.items,
      reprintInvoice.discountType,
      reprintInvoice.discountValue,
      reprintInvoice.gstEnabled,
      reprintInvoice.gstPercent,
      reprintInvoice.amountPaid
    );
  }, [reprintInvoice]);

  return (
    <div className="space-y-6">
      {/* 4-Column Revenue Summary Strip */}
      <section
        aria-label="Revenue Summary"
        className="surface-3d rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80 no-print"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Today's Revenue</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {formatINR(summary.todayRevenue)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Today's Bills</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {summary.todayBills}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Revenue</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {formatINR(summary.totalRevenue)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Outstanding Balance Due
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              summary.totalDue > 0
                ? 'text-red-700 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatINR(summary.totalDue)}
          </div>
        </div>
      </section>

      {/* Search, Filters & Table */}
      <section className="surface-3d rounded-xl no-print">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice #, reference #, customer, phone..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Status Filter */}
            <div className="surface-3d-inset inline-flex p-1 rounded-md">
              {(
                [
                  { id: 'all', label: 'All Bills' },
                  { id: 'paid', label: 'Paid' },
                  { id: 'due', label: 'Balance Due' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              aria-label="Filter by date range"
              className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>

            <button
              type="button"
              disabled={filteredInvoices.length === 0}
              onClick={handleExportCsv}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Table or Empty State */}
        {invoices.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              No saved invoices yet
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Bills saved from the Billing Counter will appear here for daily revenue tracking, quick reprinting, and customer lookup.
            </p>
            <button
              type="button"
              onClick={onStartNewBill}
              className="btn-3d-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Create First Invoice</span>
            </button>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No invoices match the active filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setDateFilter('all');
              }}
              className="mt-2 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Reset search and filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-2.5 px-4">Invoice #</th>
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Services</th>
                  <th className="py-2.5 px-3">Mode</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 px-3 text-right">Status / Due</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredInvoices.map((inv) => {
                  const isDue = inv.balanceDue > 0.01;
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {inv.invoiceNumber}
                        </div>
                        {inv.referenceNumber && (
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            Ref: {inv.referenceNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {formatDateTime(inv.createdAt)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {inv.customerName || 'Walk-in Customer'}
                        </div>
                        {inv.customerPhone && (
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {inv.customerPhone}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 max-w-[240px]">
                        <div className="truncate text-slate-700 dark:text-slate-300">
                          {inv.items.map((i) => i.description).join(', ')}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {inv.items.length}{' '}
                          {inv.items.length === 1 ? 'line item' : 'line items'}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {inv.paymentMode}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatINR(inv.grandTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {isDue ? (
                          <span className="font-mono tabular-nums font-semibold text-red-700 dark:text-red-400">
                            Due {formatINR(inv.balanceDue)}
                          </span>
                        ) : (
                          <span className="font-medium text-emerald-700 dark:text-emerald-400">Paid</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isDue && (
                            <button
                              type="button"
                              onClick={() => onMarkPaid(inv.id)}
                              title="Mark Full Paid"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/70 rounded transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Mark Paid</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onReloadInvoice(inv)}
                            title="Reload into Billing Counter"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded transition-colors cursor-pointer"
                          >
                            <RotateCw className="w-3 h-3" />
                            <span>Reload</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setReprintInvoice(inv)}
                            title="Preview & Reprint Receipt"
                            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-800/70 rounded transition-colors cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Reprint</span>
                          </button>

                          {confirmDeleteId === inv.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteInvoice(inv.id);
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
                              onClick={() => setConfirmDeleteId(inv.id)}
                              aria-label={`Delete invoice ${inv.invoiceNumber}`}
                              className="p-1 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Reprint Modal & Dedicated Print View */}
      {reprintInvoice && reprintCalculations && (
        <>
          <div className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 no-print">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Reprint Invoice ·{' '}
                    <span className="font-mono tabular-nums">
                      {reprintInvoice.invoiceNumber}
                    </span>
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-3d-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-md cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReprintInvoice(null)}
                    aria-label="Close preview"
                    className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-5 overflow-y-auto bg-slate-100 dark:bg-slate-950">
                <ReceiptPreview
                  profile={{
                    ...profile,
                    ...reprintInvoice.shopSnapshot,
                  }}
                  invoiceNumber={reprintInvoice.invoiceNumber}
                  referenceNumber={reprintInvoice.referenceNumber}
                  createdAt={reprintInvoice.createdAt}
                  customerName={reprintInvoice.customerName}
                  customerPhone={reprintInvoice.customerPhone}
                  notes={reprintInvoice.notes}
                  items={reprintInvoice.items}
                  discountType={reprintInvoice.discountType}
                  discountValue={reprintInvoice.discountValue}
                  gstEnabled={reprintInvoice.gstEnabled}
                  gstPercent={reprintInvoice.gstPercent}
                  paymentMode={reprintInvoice.paymentMode}
                  amountPaid={reprintInvoice.amountPaid}
                  calculations={reprintCalculations}
                  printFormat={printFormat}
                />
              </div>
            </div>
          </div>

          <div className="hidden print-only-container">
            <ReceiptPreview
              profile={{
                ...profile,
                ...reprintInvoice.shopSnapshot,
              }}
              invoiceNumber={reprintInvoice.invoiceNumber}
              referenceNumber={reprintInvoice.referenceNumber}
              createdAt={reprintInvoice.createdAt}
              customerName={reprintInvoice.customerName}
              customerPhone={reprintInvoice.customerPhone}
              notes={reprintInvoice.notes}
              items={reprintInvoice.items}
              discountType={reprintInvoice.discountType}
              discountValue={reprintInvoice.discountValue}
              gstEnabled={reprintInvoice.gstEnabled}
              gstPercent={reprintInvoice.gstPercent}
              paymentMode={reprintInvoice.paymentMode}
              amountPaid={reprintInvoice.amountPaid}
              calculations={reprintCalculations}
              printFormat={printFormat}
              isPrintView
            />
          </div>
        </>
      )}
    </div>
  );
}
