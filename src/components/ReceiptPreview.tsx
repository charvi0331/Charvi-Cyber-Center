import {
  DiscountType,
  InvoiceCalculations,
  InvoiceItem,
  PaymentMode,
  PrintFormat,
  ShopProfile,
} from '../types/billing';
import {
  BILL_COLOR_THEMES,
  buildUpiUri,
  formatDateTime,
  formatINR,
} from '../utils/billingStorage';
import UpiQrCode from './UpiQrCode';

interface ReceiptPreviewProps {
  profile: ShopProfile;
  invoiceNumber: string;
  referenceNumber: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  items: InvoiceItem[];
  discountType: DiscountType;
  discountValue: number;
  gstEnabled: boolean;
  gstPercent: number;
  paymentMode: PaymentMode;
  amountPaid: number;
  calculations: InvoiceCalculations;
  printFormat: PrintFormat;
  isPrintView?: boolean;
}

export default function ReceiptPreview({
  profile,
  invoiceNumber,
  referenceNumber,
  createdAt,
  customerName,
  customerPhone,
  notes,
  items,
  discountType,
  discountValue,
  gstEnabled,
  gstPercent,
  paymentMode,
  amountPaid,
  calculations,
  printFormat,
  isPrintView = false,
}: ReceiptPreviewProps) {
  const isThermal = printFormat === 'thermal';
  const qrAmount =
    calculations.balanceDue > 0 ? calculations.balanceDue : calculations.grandTotal;
  const upiUri =
    profile.showUpiQrOnReceipt && profile.upiId.trim()
      ? buildUpiUri(
          profile.upiId,
          profile.upiPayeeName || profile.shopName,
          qrAmount,
          invoiceNumber
        )
      : '';

  const theme = BILL_COLOR_THEMES[profile.billColor || 'blue'] || BILL_COLOR_THEMES.blue;

  return (
    <div
      className={`bg-white text-slate-900 overflow-hidden ${
        isPrintView
          ? isThermal
            ? 'print-thermal p-2'
            : 'print-standard p-4'
          : isThermal
          ? 'max-w-[320px] mx-auto rounded-lg p-4 text-xs receipt-3d-sheet'
          : 'rounded-lg p-6 text-sm receipt-3d-sheet'
      }`}
      style={{ borderTop: `4px solid ${theme.accentHex}` }}
    >
      {/* Shop Header */}
      <div
        className={`border-b ${theme.borderClass} pb-3 ${
          isThermal ? 'text-center' : 'flex items-start justify-between gap-4'
        }`}
      >
        <div>
          <h3
            className={`font-display font-bold tracking-tight ${theme.titleClass} ${
              isThermal ? 'text-base' : 'text-lg'
            }`}
          >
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
          {profile.gstNumber && (
            <p className="text-xs text-slate-700 font-mono mt-0.5">
              GSTIN: {profile.gstNumber}
            </p>
          )}
        </div>

        {!isThermal && (
          <div className="text-right shrink-0">
            <div
              className={`text-xs font-bold tracking-wide ${theme.accentTextClass}`}
            >
              SERVICE INVOICE
            </div>
            <div className="font-mono font-semibold text-sm text-slate-900 tabular-nums mt-0.5">
              {invoiceNumber}
            </div>
            {referenceNumber.trim() && (
              <div className="text-xs font-mono tabular-nums text-slate-700 mt-0.5">
                Ref: {referenceNumber.trim()}
              </div>
            )}
            <div className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
              {formatDateTime(createdAt)}
            </div>
          </div>
        )}
      </div>

      {/* Thermal Invoice Meta */}
      {isThermal && (
        <div className="border-b border-dashed border-slate-300 py-2 text-[11px] space-y-0.5">
          <div className="flex justify-between">
            <span className="text-slate-600">Bill No:</span>
            <span className="font-mono font-semibold tabular-nums">{invoiceNumber}</span>
          </div>
          {referenceNumber.trim() && (
            <div className="flex justify-between">
              <span className="text-slate-600">Ref No:</span>
              <span className="font-mono tabular-nums">{referenceNumber.trim()}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-slate-600">Date:</span>
            <span className="font-mono tabular-nums">{formatDateTime(createdAt)}</span>
          </div>
        </div>
      )}

      {/* Customer Details */}
      <div
        className={`py-2.5 border-b ${
          isThermal ? 'border-dashed' : 'border-solid'
        } border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs`}
      >
        <div>
          <span className="text-slate-500">Customer: </span>
          <span className="font-semibold text-slate-900">
            {customerName.trim() || 'Walk-in Customer'}
          </span>
          {customerPhone.trim() && (
            <span className="font-mono tabular-nums text-slate-600 ml-2">
              ({customerPhone.trim()})
            </span>
          )}
        </div>
        <div className="text-slate-600">
          <span>Mode: </span>
          <span className="font-medium text-slate-900">{paymentMode}</span>
        </div>
      </div>

      {/* Line Items */}
      <table className="w-full mt-3 border-collapse">
        <thead>
          <tr
            className={`border-b ${theme.borderClass} ${theme.headerBgClass} ${theme.headerTextClass} text-left text-[11px] font-semibold`}
          >
            <th className="py-1.5 px-2">Service</th>
            <th className="py-1.5 px-1.5 text-right w-12">Qty</th>
            <th className="py-1.5 px-1.5 text-right w-16">Rate</th>
            <th className="py-1.5 px-2 text-right w-20">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-6 text-center text-xs text-slate-400">
                No services added yet
              </td>
            </tr>
          ) : (
            items.map((item) => {
              const rowTotal = (Number(item.qty) || 0) * (Number(item.rate) || 0);
              return (
                <tr key={item.id} className="text-xs">
                  <td className="py-1.5 pr-2 text-slate-900">
                    {item.description || 'Custom Service'}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-slate-700">
                    {item.qty}
                  </td>
                  <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-slate-700">
                    {Number(item.rate).toFixed(2)}
                  </td>
                  <td className="py-1.5 pl-1.5 text-right font-mono tabular-nums font-medium text-slate-900">
                    {rowTotal.toFixed(2)}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* Totals Breakdown */}
      <div className="mt-3 pt-2.5 border-t border-slate-300 space-y-1 text-xs">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal</span>
          <span className="font-mono tabular-nums text-slate-900">
            {formatINR(calculations.subtotal)}
          </span>
        </div>

        {calculations.discountAmount > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>
              Discount
              {discountType === 'percent' ? ` (${discountValue}%)` : ''}
            </span>
            <span className="font-mono tabular-nums text-slate-900">
              - {formatINR(calculations.discountAmount)}
            </span>
          </div>
        )}

        {gstEnabled && gstPercent > 0 && (
          <div className="flex justify-between text-slate-600">
            <span>GST ({gstPercent}%)</span>
            <span className="font-mono tabular-nums text-slate-900">
              + {formatINR(calculations.gstAmount)}
            </span>
          </div>
        )}

        <div
          className={`flex justify-between items-baseline px-2.5 py-2 rounded border ${theme.borderClass} ${theme.totalBgClass} text-sm font-bold ${theme.titleClass}`}
        >
          <span>Grand Total</span>
          <span className="font-mono tabular-nums text-base">
            {formatINR(calculations.grandTotal)}
          </span>
        </div>

        <div className="flex justify-between text-slate-600 pt-1">
          <span>Amount Paid ({paymentMode})</span>
          <span className="font-mono tabular-nums text-slate-900">
            {formatINR(amountPaid)}
          </span>
        </div>

        <div className="flex justify-between font-semibold">
          <span
            className={
              calculations.balanceDue > 0 ? 'text-red-700' : 'text-emerald-700'
            }
          >
            {calculations.balanceDue > 0 ? 'Balance Due' : 'Payment Status'}
          </span>
          <span
            className={`font-mono tabular-nums ${
              calculations.balanceDue > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {calculations.balanceDue > 0
              ? formatINR(calculations.balanceDue)
              : 'Paid in Full'}
          </span>
        </div>
      </div>

      {notes.trim() && (
        <div className="mt-3 pt-2 border-t border-slate-200 text-xs text-slate-600">
          <span className="font-medium text-slate-700">Note / Ref: </span>
          {notes.trim()}
        </div>
      )}

      {/* UPI QR Code Section */}
      {upiUri && (
        <div
          className={`mt-4 pt-3 border-t border-dashed border-slate-300 flex ${
            isThermal ? 'flex-col items-center text-center' : 'items-center justify-between'
          } gap-3`}
        >
          <div className={isThermal ? 'order-2' : ''}>
            <div className="text-xs font-semibold text-slate-900">
              Scan & Pay via UPI
            </div>
            <div className="text-[11px] font-mono text-slate-600 mt-0.5">
              {profile.upiId}
            </div>
            {qrAmount > 0 && (
              <div className="text-[11px] font-mono tabular-nums text-slate-800 mt-0.5">
                Payable: {formatINR(qrAmount)}
              </div>
            )}
          </div>
          <div className={isThermal ? 'order-1' : 'shrink-0'}>
            <UpiQrCode uri={upiUri} size={isThermal ? 92 : 84} />
          </div>
        </div>
      )}

      {/* Footer Note */}
      {profile.footerNote && (
        <p className="mt-4 pt-2.5 border-t border-slate-200 text-center text-[11px] text-slate-500">
          {profile.footerNote}
        </p>
      )}
    </div>
  );
}
