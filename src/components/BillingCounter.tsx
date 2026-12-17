import { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Settings2,
  Trash2,
} from 'lucide-react';
import {
  AppView,
  BillColorTheme,
  CatalogService,
  DiscountType,
  InvoiceCalculations,
  InvoiceItem,
  PaymentMode,
  PrintFormat,
  ServiceCategory,
  ShopProfile,
} from '../types/billing';
import { BILL_COLOR_THEMES, formatINR } from '../utils/billingStorage';
import ReceiptPreview from './ReceiptPreview';
import ShopHeaderEditor from './ShopHeaderEditor';

interface BillingCounterProps {
  profile: ShopProfile;
  onProfileChange: (updated: ShopProfile) => void;
  services: CatalogService[];
  editingInvoiceId: string | null;
  invoiceNumber: string;
  onInvoiceNumberChange: (val: string) => void;
  referenceNumber: string;
  onReferenceNumberChange: (val: string) => void;
  createdAt: string;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  items: InvoiceItem[];
  onAddService: (service: CatalogService) => void;
  onAddCustomItem: () => void;
  onUpdateItem: (id: string, patch: Partial<InvoiceItem>) => void;
  onRemoveItem: (id: string) => void;
  discountType: DiscountType;
  onDiscountTypeChange: (val: DiscountType) => void;
  discountValue: number;
  onDiscountValueChange: (val: number) => void;
  gstEnabled: boolean;
  onGstEnabledChange: (val: boolean) => void;
  gstPercent: number;
  onGstPercentChange: (val: number) => void;
  paymentMode: PaymentMode;
  onPaymentModeChange: (val: PaymentMode) => void;
  amountPaid: number;
  onAmountPaidChange: (val: number, autoSync: boolean) => void;
  autoSyncPaid: boolean;
  calculations: InvoiceCalculations;
  printFormat: PrintFormat;
  onPrintFormatChange: (val: PrintFormat) => void;
  onSaveInvoice: (andPrint?: boolean) => void;
  onResetBill: () => void;
  onNavigate: (view: AppView) => void;
  saveFeedback: string | null;
}

const CATEGORIES: Array<'All' | ServiceCategory> = [
  'All',
  'Printing & Copy',
  'CSC & Gov Services',
  'Photo & Cyber',
];

const PAYMENT_MODES: PaymentMode[] = ['Cash', 'UPI', 'Card', 'Credit / Partial'];

export default function BillingCounter({
  profile,
  onProfileChange,
  services,
  editingInvoiceId,
  invoiceNumber,
  onInvoiceNumberChange,
  referenceNumber,
  onReferenceNumberChange,
  createdAt,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  notes,
  onNotesChange,
  items,
  onAddService,
  onAddCustomItem,
  onUpdateItem,
  onRemoveItem,
  discountType,
  onDiscountTypeChange,
  discountValue,
  onDiscountValueChange,
  gstEnabled,
  onGstEnabledChange,
  gstPercent,
  onGstPercentChange,
  paymentMode,
  onPaymentModeChange,
  amountPaid,
  onAmountPaidChange,
  autoSyncPaid,
  calculations,
  printFormat,
  onPrintFormatChange,
  onSaveInvoice,
  onResetBill,
  onNavigate,
  saveFeedback,
}: BillingCounterProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ServiceCategory>('All');

  const filteredServices = useMemo(() => {
    if (selectedCategory === 'All') return services;
    return services.filter((s) => s.category === selectedCategory);
  }, [services, selectedCategory]);

  const handlePaymentModeSelect = (mode: PaymentMode) => {
    onPaymentModeChange(mode);
    if (mode === 'Credit / Partial') {
      onAmountPaidChange(0, false);
    } else if (!autoSyncPaid && amountPaid === 0 && calculations.grandTotal > 0) {
      onAmountPaidChange(calculations.grandTotal, true);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Workspace: Shop Info, Quick-Add Services, Line Items & Calculator */}
      <div className="xl:col-span-7 2xl:col-span-8 space-y-6 no-print">
        <ShopHeaderEditor profile={profile} onChange={onProfileChange} />

        {/* Quick-Add CSC & Cyber Cafe Services */}
        <section className="surface-3d rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Quick-Add Services
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any service key to add to the current bill or increment quantity
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Customize Prices</span>
              </button>
              <button
                type="button"
                onClick={onAddCustomItem}
                className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Custom Row</span>
              </button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="surface-3d-inset flex flex-wrap items-center gap-1 p-1 rounded-lg mb-4 w-fit">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Service Keycap Buttons Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredServices.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => onAddService(service)}
                className="btn-3d-key group flex flex-col justify-between text-left p-3 rounded-lg cursor-pointer"
              >
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-900 dark:group-hover:text-blue-300 line-clamp-1">
                  {service.name}
                </span>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                    {formatINR(service.defaultRate)}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    / {service.unit}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Customer Info & Bill Items */}
        <section className="surface-3d rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingInvoiceId ? 'Editing Saved Invoice' : 'Current Bill'}
              </h2>
              <span className="text-xs text-slate-400 dark:text-slate-500">·</span>
              <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {saveFeedback && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                {saveFeedback}
              </span>
            )}
          </div>

          {/* Customer & Bill Options Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 py-4 border-b border-slate-200/80 dark:border-slate-700/80">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => onCustomerNameChange(e.target.value)}
                placeholder="Walk-in Customer"
                className="w-full px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => onCustomerPhoneChange(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Invoice Number
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => onInvoiceNumberChange(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Reference Number
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => onReferenceNumberChange(e.target.value)}
                placeholder="Ack / UTR / Token No."
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto mt-2">
            <table className="w-full border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-left text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-2 w-8">#</th>
                  <th className="py-2.5 px-2">Service / Item Description</th>
                  <th className="py-2.5 px-2 text-center w-28">Qty</th>
                  <th className="py-2.5 px-2 text-right w-28">Rate (₹)</th>
                  <th className="py-2.5 px-2 text-right w-28">Total (₹)</th>
                  <th className="py-2.5 pl-2 text-right w-10">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center">
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No services in this bill yet.
                      </p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        Select a quick-add service above or add a custom row.
                      </p>
                    </td>
                  </tr>
                ) : (
                  items.map((item, idx) => {
                    const rowTotal = (Number(item.qty) || 0) * (Number(item.rate) || 0);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50">
                        <td className="py-2 pr-2 text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) =>
                              onUpdateItem(item.id, { description: e.target.value })
                            }
                            placeholder="Enter service description"
                            className="w-full px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 rounded focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <div className="flex items-center justify-center border border-slate-300 dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 overflow-hidden">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(item.id, {
                                  qty: Math.max(1, (Number(item.qty) || 1) - 1),
                                })
                              }
                              aria-label="Decrease quantity"
                              className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              step="any"
                              value={item.qty}
                              onChange={(e) =>
                                onUpdateItem(item.id, {
                                  qty: Math.max(0, parseFloat(e.target.value) || 0),
                                })
                              }
                              className="w-11 text-center text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-transparent py-1 focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateItem(item.id, {
                                  qty: (Number(item.qty) || 0) + 1,
                                })
                              }
                              aria-label="Increase quantity"
                              className="px-2 py-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={item.rate}
                            onChange={(e) =>
                              onUpdateItem(item.id, {
                                rate: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-full px-2 py-1 text-right text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                          />
                        </td>
                        <td className="py-2 px-2 text-right text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {rowTotal.toFixed(2)}
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Remove ${item.description || 'item'}`}
                            className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Notes & Calculations Split */}
          <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-700/80 grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left: Notes & Payment Mode */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Payment Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_MODES.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handlePaymentModeSelect(mode)}
                      className={`px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                        paymentMode === mode
                          ? 'bg-slate-900 dark:bg-blue-600 text-white border border-slate-900 dark:border-blue-500 border-b-[3px] border-b-slate-950 dark:border-b-blue-800 shadow-sm'
                          : 'btn-3d-secondary text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Remarks / Delivery Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => onNotesChange(e.target.value)}
                  placeholder="e.g. Delivery tomorrow 5 PM, Aadhaar slip attached"
                  className="w-full px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            {/* Right: INR Math Breakdown */}
            <div className="space-y-3 surface-3d-inset rounded-lg p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-300">Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                  {formatINR(calculations.subtotal)}
                </span>
              </div>

              {/* Discount Control */}
              <div className="flex items-center justify-between gap-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-slate-600 dark:text-slate-300">Discount</span>
                  <div className="inline-flex border border-slate-300 dark:border-slate-700 rounded overflow-hidden bg-white dark:bg-slate-900">
                    <button
                      type="button"
                      onClick={() => onDiscountTypeChange('flat')}
                      className={`px-2 py-0.5 text-xs font-mono cursor-pointer ${
                        discountType === 'flat'
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      ₹
                    </button>
                    <button
                      type="button"
                      onClick={() => onDiscountTypeChange('percent')}
                      className={`px-2 py-0.5 text-xs font-mono cursor-pointer ${
                        discountType === 'percent'
                          ? 'bg-slate-900 dark:bg-blue-600 text-white'
                          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      %
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={discountType === 'percent' ? 100 : undefined}
                    step="any"
                    value={discountValue}
                    onChange={(e) =>
                      onDiscountValueChange(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    className="w-20 px-2 py-1 text-right text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 w-20 text-right">
                    -{formatINR(calculations.discountAmount)}
                  </span>
                </div>
              </div>

              {/* Optional GST Control */}
              <div className="flex items-center justify-between gap-2 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={gstEnabled}
                    onChange={(e) => onGstEnabledChange(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-700 focus:ring-blue-600"
                  />
                  <span className="text-slate-600 dark:text-slate-300">GST (%)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="any"
                    disabled={!gstEnabled}
                    value={gstPercent}
                    onChange={(e) =>
                      onGstPercentChange(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                    className="w-20 px-2 py-1 text-right text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded disabled:bg-slate-100 dark:disabled:bg-slate-800/60 disabled:text-slate-400 dark:disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 w-20 text-right">
                    +{formatINR(calculations.gstAmount)}
                  </span>
                </div>
              </div>

              {/* Grand Total */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  Grand Total
                </span>
                <span className="text-xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
                  {formatINR(calculations.grandTotal)}
                </span>
              </div>

              {/* Amount Paid */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Amount Paid
                  </span>
                  <button
                    type="button"
                    onClick={() => onAmountPaidChange(calculations.grandTotal, true)}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline cursor-pointer whitespace-nowrap"
                  >
                    Full Paid
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={amountPaid}
                  onChange={(e) =>
                    onAmountPaidChange(
                      Math.max(0, parseFloat(e.target.value) || 0),
                      false
                    )
                  }
                  className="w-28 px-2.5 py-1 text-right text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* Balance Due */}
              <div className="flex items-center justify-between text-xs font-semibold pt-1">
                <span
                  className={
                    calculations.balanceDue > 0
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }
                >
                  {calculations.balanceDue > 0 ? 'Balance Due' : 'Status'}
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    calculations.balanceDue > 0
                      ? 'text-red-700 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {calculations.balanceDue > 0
                    ? formatINR(calculations.balanceDue)
                    : 'Paid in Full'}
                </span>
              </div>
            </div>
          </div>

          {/* Primary Action Bar */}
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onResetBill}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{editingInvoiceId ? 'Cancel Edit / New' : 'Clear Bill'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => onSaveInvoice(false)}
                className="btn-3d-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 rounded-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{editingInvoiceId ? 'Update Invoice' : 'Save Invoice'}</span>
              </button>

              <button
                type="button"
                disabled={items.length === 0}
                onClick={() => onSaveInvoice(true)}
                className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Save & Print Receipt</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Right Column: Live Print-Ready Receipt Preview */}
      <div className="xl:col-span-5 2xl:col-span-4 space-y-4">
        <div className="surface-3d rounded-xl p-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Receipt Preview
            </h2>
            <div className="flex items-center gap-2">
              <div className="surface-3d-inset inline-flex p-0.5 rounded-md">
                <button
                  type="button"
                  onClick={() => onPrintFormatChange('standard')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    printFormat === 'standard'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  A4 / A5
                </button>
                <button
                  type="button"
                  onClick={() => onPrintFormatChange('thermal')}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    printFormat === 'thermal'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  80mm Thermal
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>

          {/* Bill Color Picker */}
          <div className="mb-3 pb-3 border-b border-slate-200/80 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Bill Color:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(BILL_COLOR_THEMES) as BillColorTheme[]).map((key) => {
                const t = BILL_COLOR_THEMES[key];
                const isSelected = (profile.billColor || 'blue') === key;
                return (
                  <button
                    key={key}
                    type="button"
                    title={t.label}
                    aria-label={`Set bill color to ${t.label}`}
                    onClick={() => onProfileChange({ ...profile, billColor: key })}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-md border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-500 shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15 dark:border-white/25"
                      style={{ backgroundColor: t.swatch }}
                    />
                    <span className="hidden sm:inline">{t.label.split(' ')[1]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {profile.showUpiQrOnReceipt && !profile.upiId.trim() && (
            <div className="mb-3 px-3 py-2 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
              <span>Set your UPI ID to embed a payment QR code on receipts.</span>
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="text-blue-700 dark:text-blue-400 font-medium hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Configure UPI
              </button>
            </div>
          )}

          {/* On-screen preview */}
          <ReceiptPreview
            profile={profile}
            invoiceNumber={invoiceNumber}
            referenceNumber={referenceNumber}
            createdAt={createdAt}
            customerName={customerName}
            customerPhone={customerPhone}
            notes={notes}
            items={items}
            discountType={discountType}
            discountValue={discountValue}
            gstEnabled={gstEnabled}
            gstPercent={gstPercent}
            paymentMode={paymentMode}
            amountPaid={amountPaid}
            calculations={calculations}
            printFormat={printFormat}
          />
        </div>

        {/* Dedicated Print-Only Container */}
        <div className="hidden print-only-container">
          <ReceiptPreview
            profile={profile}
            invoiceNumber={invoiceNumber}
            referenceNumber={referenceNumber}
            createdAt={createdAt}
            customerName={customerName}
            customerPhone={customerPhone}
            notes={notes}
            items={items}
            discountType={discountType}
            discountValue={discountValue}
            gstEnabled={gstEnabled}
            gstPercent={gstPercent}
            paymentMode={paymentMode}
            amountPaid={amountPaid}
            calculations={calculations}
            printFormat={printFormat}
            isPrintView
          />
        </div>
      </div>
    </div>
  );
}
