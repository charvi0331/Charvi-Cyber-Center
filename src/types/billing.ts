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

export type AttendanceStatus =
  | 'present'
  | 'half'
  | 'absent'
  | 'paid_leave'
  | 'holiday';

export interface WorkerProfile {
  id: string;
  employeeCode: string;
  name: string;
  role: string;
  phone: string;
  joiningDate: string; // YYYY-MM-DD
  monthlySalary: number;
  standardWorkingDays: number; // e.g., 26 or 30
  overtimeHourlyRate: number;
  active: boolean;
  createdAt: string;
}

export interface AttendanceEntry {
  status: AttendanceStatus;
  overtimeHours: number;
  note?: string;
}

// Keyed by `${workerId}|${YYYY-MM-DD}`
export type AttendanceMap = Record<string, AttendanceEntry>;

export interface SalarySlipRecord {
  id: string;
  workerId: string;
  monthKey: string; // YYYY-MM
  slipNumber: string;
  bonus: number;
  advanceDeduction: number;
  otherDeduction: number;
  paymentMode: ExpensePaymentMode;
  paymentStatus: 'Paid' | 'Unpaid';
  paidDate: string; // YYYY-MM-DD
  paymentRef: string;
  remarks: string;
  expenseLoggedId?: string;
  updatedAt: string;
}

export interface ComputedSalaryBreakdown {
  presentDays: number;
  halfDays: number;
  absentDays: number;
  paidLeaveDays: number;
  holidayDays: number;
  unmarkedDays: number;
  payableDays: number;
  workingDaysBasis: number;
  perDayRate: number;
  earnedBasic: number;
  overtimeHours: number;
  overtimePay: number;
  bonus: number;
  grossEarnings: number;
  advanceDeduction: number;
  otherDeduction: number;
  totalDeductions: number;
  netPayable: number;
}

export type WorkStatus = 'pending' | 'completed';

export type WorkPriority = 'normal' | 'urgent';

export interface WorkItem {
  id: string;
  title: string;
  category: ServiceCategory;
  customerName: string;
  customerPhone: string;
  referenceNumber: string;
  assignedWorkerId: string;
  assignedWorkerName: string;
  priority: WorkPriority;
  dueDate: string; // YYYY-MM-DD or ''
  quotedAmount: number;
  notes: string;
  status: WorkStatus;
  createdAt: string;
  completedAt?: string;
}

export interface CustomerContact {
  id: string;
  name: string;
  phone: string;
  altPhone: string;
  address: string;
  notes: string;
  createdAt: string;
}

export type ReminderStatus = 'active' | 'done';

export interface CustomerReminder {
  id: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  workItemId?: string;
  title: string;
  remindDate: string; // YYYY-MM-DD
  remindTime: string; // HH:mm
  soundEnabled: boolean;
  status: ReminderStatus;
  snoozedUntil?: string;
  createdAt: string;
}

export type AppView =
  | 'billing'
  | 'work'
  | 'customers'
  | 'history'
  | 'monitor'
  | 'expenses'
  | 'staff'
  | 'services'
  | 'settings';
