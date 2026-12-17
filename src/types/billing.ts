export type ServiceCategory =
  | 'Printing & Copy'
  | 'CSC & Gov Services'
  | 'Photo & Cyber'
  | 'Other';

export interface CatalogService {
  id: string;
  name: string;
  defaultRate: number;
  category: ServiceCategory;
  unit: string;
}

export interface InvoiceItem {
  id: string;
  serviceId?: string;
  description: string;
  qty: number;
  rate: number;
}

export type DiscountType = 'flat' | 'percent';

export type PaymentMode = 'Cash' | 'UPI' | 'Card' | 'Credit / Partial';

export type PrintFormat = 'standard' | 'thermal';

export type BillColorTheme =
  | 'slate'
  | 'blue'
  | 'emerald'
  | 'maroon'
  | 'amber'
  | 'indigo';

export interface ShopProfile {
  shopName: string;
  subtitle: string;
  address: string;
  phone: string;
  regNumber: string;
  gstNumber: string;
  defaultGstPercent: number;
  upiId: string;
  upiPayeeName: string;
  showUpiQrOnReceipt: boolean;
  printFormat: PrintFormat;
  billColor: BillColorTheme;
  invoicePrefix: string;
  footerNote: string;
}

export interface InvoiceCalculations {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  gstAmount: number;
  grandTotal: number;
  balanceDue: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
}

export interface SavedInvoice {
  id: string;
  invoiceNumber: string;
  referenceNumber: string;
  createdAt: string;
  updatedAt: string;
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
  subtotal: number;
  discountAmount: number;
  gstAmount: number;
  grandTotal: number;
  balanceDue: number;
  shopSnapshot: Pick<
    ShopProfile,
    'shopName' | 'subtitle' | 'address' | 'phone' | 'regNumber' | 'gstNumber'
  >;
}

export type ExpenseCategory =
  | 'Rent & Electricity'
  | 'Internet & Recharge'
  | 'Paper, Toner & Stationery'
  | 'CSC Wallet / Portal Top-up'
  | 'Staff & Maintenance'
  | 'Other Expense';

export type ExpensePaymentMode = 'Cash' | 'UPI' | 'Bank / Card';

export interface ExpenseEntry {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMode: ExpensePaymentMode;
  referenceNote: string;
  isMonthlyFixed: boolean;
  createdAt: string;
}

export type CashUpiChannel = 'Cash' | 'UPI';

export type CashUpiDirection = 'in' | 'out';

export interface CashUpiAdjustment {
  id: string;
  channel: CashUpiChannel;
  direction: CashUpiDirection;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  referenceNote: string;
  createdAt: string;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppView =
  | 'billing'
  | 'history'
  | 'monitor'
  | 'expenses'
  | 'services'
  | 'settings';
