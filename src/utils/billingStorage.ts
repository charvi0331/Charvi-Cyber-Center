import {
  AttendanceMap,
  BillColorTheme,
  CashUpiAdjustment,
  CatalogService,
  ComputedSalaryBreakdown,
  CustomerContact,
  CustomerReminder,
  DiscountType,
  ExpenseEntry,
  InvoiceCalculations,
  InvoiceItem,
  SalarySlipRecord,
  SavedInvoice,
  ShopProfile,
  ThemeMode,
  WorkItem,
  WorkerProfile,
} from '../types/billing';

const STORAGE_KEYS = {
  SHOP_PROFILE: 'charvi_csc_shop_profile_v1',
  SERVICES: 'charvi_csc_services_v1',
  INVOICES: 'charvi_csc_invoices_v1',
  INVOICE_SEQ: 'charvi_csc_invoice_seq_v1',
  EXPENSES: 'charvi_csc_expenses_v1',
  CASH_UPI_ADJUSTMENTS: 'charvi_csc_cash_upi_adj_v1',
  OPENING_CASH: 'charvi_csc_opening_cash_v1',
  THEME_MODE: 'charvi_csc_theme_mode_v1',
  WORKERS: 'charvi_csc_workers_v1',
  ATTENDANCE: 'charvi_csc_attendance_v1',
  SALARY_SLIPS: 'charvi_csc_salary_slips_v1',
  WORK_ITEMS: 'charvi_csc_work_items_v1',
  CUSTOMERS: 'charvi_csc_customers_v1',
  REMINDERS: 'charvi_csc_reminders_v1',
} as const;

export const BILL_COLOR_THEMES: Record<
  BillColorTheme,
  {
    label: string;
    swatch: string;
    accentHex: string;
    softBgHex: string;
    borderHex: string;
    titleClass: string;
    headerBgClass: string;
    headerTextClass: string;
    borderClass: string;
    accentTextClass: string;
    totalBgClass: string;
  }
> = {
  slate: {
    label: 'Classic Slate',
    swatch: '#0f172a',
    accentHex: '#0f172a',
    softBgHex: '#f8fafc',
    borderHex: '#cbd5e1',
    titleClass: 'text-slate-950',
    headerBgClass: 'bg-slate-100',
    headerTextClass: 'text-slate-700',
    borderClass: 'border-slate-300',
    accentTextClass: 'text-slate-900',
    totalBgClass: 'bg-slate-100',
  },
  blue: {
    label: 'Royal Blue',
    swatch: '#1d4ed8',
    accentHex: '#1d4ed8',
    softBgHex: '#eff6ff',
    borderHex: '#93c5fd',
    titleClass: 'text-blue-800',
    headerBgClass: 'bg-blue-50',
    headerTextClass: 'text-blue-900',
    borderClass: 'border-blue-300',
    accentTextClass: 'text-blue-800',
    totalBgClass: 'bg-blue-50',
  },
  emerald: {
    label: 'Emerald Seva',
    swatch: '#047857',
    accentHex: '#047857',
    softBgHex: '#ecfdf5',
    borderHex: '#6ee7b7',
    titleClass: 'text-emerald-800',
    headerBgClass: 'bg-emerald-50',
    headerTextClass: 'text-emerald-900',
    borderClass: 'border-emerald-300',
    accentTextClass: 'text-emerald-800',
    totalBgClass: 'bg-emerald-50',
  },
  maroon: {
    label: 'Bill Maroon',
    swatch: '#9f1239',
    accentHex: '#9f1239',
    softBgHex: '#fff1f2',
    borderHex: '#fda4af',
    titleClass: 'text-rose-900',
    headerBgClass: 'bg-rose-50',
    headerTextClass: 'text-rose-950',
    borderClass: 'border-rose-300',
    accentTextClass: 'text-rose-900',
    totalBgClass: 'bg-rose-50',
  },
  amber: {
    label: 'Saffron Gold',
    swatch: '#b45309',
    accentHex: '#b45309',
    softBgHex: '#fffbeb',
    borderHex: '#fcd34d',
    titleClass: 'text-amber-800',
    headerBgClass: 'bg-amber-50',
    headerTextClass: 'text-amber-950',
    borderClass: 'border-amber-300',
    accentTextClass: 'text-amber-800',
    totalBgClass: 'bg-amber-50',
  },
  indigo: {
    label: 'Deep Indigo',
    swatch: '#4338ca',
    accentHex: '#4338ca',
    softBgHex: '#eef2ff',
    borderHex: '#a5b4fc',
    titleClass: 'text-indigo-800',
    headerBgClass: 'bg-indigo-50',
    headerTextClass: 'text-indigo-950',
    borderClass: 'border-indigo-300',
    accentTextClass: 'text-indigo-800',
    totalBgClass: 'bg-indigo-50',
  },
};

export const DEFAULT_SHOP_PROFILE: ShopProfile = {
  shopName: 'Charvi Cyber Centre',
  subtitle: 'CSC Kendra & Digital Seva Point',
  address: 'Main Market Road, Near Tehsil Office',
  phone: '+91 98765 43210',
  regNumber: 'CSC-ID: 124578900012',
  gstNumber: '',
  defaultGstPercent: 0,
  upiId: '',
  upiPayeeName: 'Charvi Cyber Centre',
  showUpiQrOnReceipt: true,
  printFormat: 'standard',
  billColor: 'blue',
  invoicePrefix: 'CCC',
  footerNote:
    'Thank you for visiting Charvi Cyber Centre. Keep this receipt for application reference.',
};

export const DEFAULT_SERVICES: CatalogService[] = [
  {
    id: 'srv-print-bw',
    name: 'Printout B&W',
    defaultRate: 5,
    category: 'Printing & Copy',
    unit: 'page',
  },
  {
    id: 'srv-print-color',
    name: 'Printout Color',
    defaultRate: 15,
    category: 'Printing & Copy',
    unit: 'page',
  },
  {
    id: 'srv-xerox',
    name: 'Xerox / Photocopy',
    defaultRate: 2,
    category: 'Printing & Copy',
    unit: 'page',
  },
  {
    id: 'srv-lamination',
    name: 'Laminating',
    defaultRate: 30,
    category: 'Printing & Copy',
    unit: 'doc',
  },
  {
    id: 'srv-scanning',
    name: 'Scanning',
    defaultRate: 10,
    category: 'Printing & Copy',
    unit: 'page',
  },
  {
    id: 'srv-ration-card',
    name: 'Ration Card',
    defaultRate: 100,
    category: 'CSC & Gov Services',
    unit: 'app',
  },
  {
    id: 'srv-pan-card',
    name: 'PAN Card',
    defaultRate: 200,
    category: 'CSC & Gov Services',
    unit: 'app',
  },
  {
    id: 'srv-aadhaar-update',
    name: 'Aadhaar Update',
    defaultRate: 50,
    category: 'CSC & Gov Services',
    unit: 'service',
  },
  {
    id: 'srv-online-form',
    name: 'Online Form Filling',
    defaultRate: 100,
    category: 'CSC & Gov Services',
    unit: 'form',
  },
  {
    id: 'srv-passport-photo',
    name: 'Passport Photos',
    defaultRate: 50,
    category: 'Photo & Cyber',
    unit: 'set',
  },
  {
    id: 'srv-internet-browsing',
    name: 'Internet Browsing',
    defaultRate: 30,
    category: 'Photo & Cyber',
    unit: 'hour',
  },
];

export function loadShopProfile(): ShopProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SHOP_PROFILE);
    if (!raw) return DEFAULT_SHOP_PROFILE;
    return { ...DEFAULT_SHOP_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SHOP_PROFILE;
  }
}

export function saveShopProfile(profile: ShopProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SHOP_PROFILE, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadServices(): CatalogService[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SERVICES);
    if (!raw) return DEFAULT_SERVICES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_SERVICES;
  } catch {
    return DEFAULT_SERVICES;
  }
}

export function saveServices(services: CatalogService[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SERVICES, JSON.stringify(services));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadInvoices(): SavedInvoice[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INVOICES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((inv) => ({
      ...inv,
      referenceNumber: inv.referenceNumber ?? '',
    }));
  } catch {
    return [];
  }
}

export function saveInvoices(invoices: SavedInvoice[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadExpenses(): ExpenseEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((exp) => ({
      ...exp,
      referenceNote: exp.referenceNote ?? '',
      isMonthlyFixed: Boolean(exp.isMonthlyFixed),
    }));
  } catch {
    return [];
  }
}

export function saveExpenses(expenses: ExpenseEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCashUpiAdjustments(): CashUpiAdjustment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CASH_UPI_ADJUSTMENTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCashUpiAdjustments(items: CashUpiAdjustment[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CASH_UPI_ADJUSTMENTS, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOpeningCash(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.OPENING_CASH);
    if (!raw) return 0;
    const val = parseFloat(raw);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function saveOpeningCash(amount: number): void {
  try {
    localStorage.setItem(
      STORAGE_KEYS.OPENING_CASH,
      String(Math.max(0, Number(amount) || 0))
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEME_MODE);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'light';
  } catch {
    return 'light';
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME_MODE, mode);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadWorkers(): WorkerProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORKERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWorkers(workers: WorkerProfile[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORKERS, JSON.stringify(workers));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAttendance(): AttendanceMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAttendance(map: AttendanceMap): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSalarySlips(): Record<string, SalarySlipRecord> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SALARY_SLIPS);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSalarySlips(slips: Record<string, SalarySlipRecord>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SALARY_SLIPS, JSON.stringify(slips));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadWorkItems(): WorkItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.WORK_ITEMS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWorkItems(items: WorkItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.WORK_ITEMS, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomers(): CustomerContact[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomers(customers: CustomerContact[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadReminders(): CustomerReminder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REMINDERS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReminders(reminders: CustomerReminder[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.REMINDERS, JSON.stringify(reminders));
  } catch {
    // Ignore storage quota errors
  }
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  if (!year || !month) return 30;
  return new Date(year, month, 0).getDate();
}

export function calculateMonthlySalary(
  worker: WorkerProfile,
  monthKey: string,
  attendanceMap: AttendanceMap,
  slip?: Partial<SalarySlipRecord>
): ComputedSalaryBreakdown {
  const totalCalendarDays = getDaysInMonth(monthKey);
  let presentDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let paidLeaveDays = 0;
  let holidayDays = 0;
  let unmarkedDays = 0;
  let overtimeHours = 0;

  for (let day = 1; day <= totalCalendarDays; day++) {
    const dateStr = `${monthKey}-${String(day).padStart(2, '0')}`;
    const entry = attendanceMap[`${worker.id}|${dateStr}`];
    if (!entry) {
      unmarkedDays += 1;
      continue;
    }
    overtimeHours += Math.max(0, Number(entry.overtimeHours) || 0);
    switch (entry.status) {
      case 'present':
        presentDays += 1;
        break;
      case 'half':
        halfDays += 1;
        break;
      case 'absent':
        absentDays += 1;
        break;
      case 'paid_leave':
        paidLeaveDays += 1;
        break;
      case 'holiday':
        holidayDays += 1;
        break;
    }
  }

  const payableDays = roundCurrency(
    presentDays + halfDays * 0.5 + paidLeaveDays + holidayDays
  );
  const workingDaysBasis = Math.max(1, Number(worker.standardWorkingDays) || 26);
  const monthlySalary = Math.max(0, Number(worker.monthlySalary) || 0);
  const perDayRate = roundCurrency(monthlySalary / workingDaysBasis);

  // If no attendance days have been marked yet in the month, show earnedBasic as 0
  // so partial attendance calculates accurately pro-rata.
  const earnedBasic = roundCurrency(
    payableDays >= workingDaysBasis
      ? monthlySalary
      : (monthlySalary * payableDays) / workingDaysBasis
  );

  const overtimePay = roundCurrency(
    overtimeHours * Math.max(0, Number(worker.overtimeHourlyRate) || 0)
  );
  const bonus = roundCurrency(Math.max(0, Number(slip?.bonus) || 0));
  const grossEarnings = roundCurrency(earnedBasic + overtimePay + bonus);

  const advanceDeduction = roundCurrency(
    Math.max(0, Number(slip?.advanceDeduction) || 0)
  );
  const otherDeduction = roundCurrency(
    Math.max(0, Number(slip?.otherDeduction) || 0)
  );
  const totalDeductions = roundCurrency(advanceDeduction + otherDeduction);
  const netPayable = roundCurrency(Math.max(0, grossEarnings - totalDeductions));

  return {
    presentDays,
    halfDays,
    absentDays,
    paidLeaveDays,
    holidayDays,
    unmarkedDays,
    payableDays,
    workingDaysBasis,
    perDayRate,
    earnedBasic,
    overtimeHours: roundCurrency(overtimeHours),
    overtimePay,
    bonus,
    grossEarnings,
    advanceDeduction,
    otherDeduction,
    totalDeductions,
    netPayable,
  };
}

export function getNextInvoiceNumber(prefix: string): string {
  const cleanPrefix = (prefix || 'CCC').trim().toUpperCase() || 'CCC';
  const year = new Date().getFullYear();
  let nextSeq = 1;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INVOICE_SEQ);
    if (raw) {
      const num = parseInt(raw, 10);
      if (!Number.isNaN(num) && num >= 1) nextSeq = num;
    }
  } catch {
    // fallback
  }
  return `${cleanPrefix}-${year}-${String(nextSeq).padStart(4, '0')}`;
}

export function incrementInvoiceSequence(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INVOICE_SEQ);
    const current = raw ? parseInt(raw, 10) : 1;
    const next = Number.isNaN(current) ? 2 : current + 1;
    localStorage.setItem(STORAGE_KEYS.INVOICE_SEQ, String(next));
  } catch {
    // ignore
  }
}

export function calculateInvoiceTotals(
  items: InvoiceItem[],
  discountType: DiscountType,
  discountValue: number,
  gstEnabled: boolean,
  gstPercent: number,
  amountPaid: number
): InvoiceCalculations {
  const subtotal = roundCurrency(
    items.reduce((sum, item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const rate = Math.max(0, Number(item.rate) || 0);
      return sum + qty * rate;
    }, 0)
  );

  const rawDiscountVal = Math.max(0, Number(discountValue) || 0);
  let discountAmount = 0;
  if (discountType === 'percent') {
    const pct = Math.min(100, rawDiscountVal);
    discountAmount = roundCurrency((subtotal * pct) / 100);
  } else {
    discountAmount = roundCurrency(Math.min(subtotal, rawDiscountVal));
  }

  const taxableAmount = roundCurrency(Math.max(0, subtotal - discountAmount));
  const effectiveGstPct = gstEnabled ? Math.max(0, Math.min(100, Number(gstPercent) || 0)) : 0;
  const gstAmount = roundCurrency((taxableAmount * effectiveGstPct) / 100);
  const grandTotal = roundCurrency(taxableAmount + gstAmount);

  const paid = Math.max(0, Number(amountPaid) || 0);
  const balanceDue = roundCurrency(Math.max(0, grandTotal - paid));

  let paymentStatus: 'Paid' | 'Partial' | 'Unpaid' = 'Paid';
  if (grandTotal === 0) {
    paymentStatus = 'Paid';
  } else if (balanceDue <= 0.01) {
    paymentStatus = 'Paid';
  } else if (paid > 0) {
    paymentStatus = 'Partial';
  } else {
    paymentStatus = 'Unpaid';
  }

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    gstAmount,
    grandTotal,
    balanceDue,
    paymentStatus,
  };
}

export function roundCurrency(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number): string {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function isTodayIso(iso: string): boolean {
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function buildUpiUri(
  upiId: string,
  payeeName: string,
  amount: number,
  invoiceNumber: string
): string {
  const cleanUpi = upiId.trim();
  if (!cleanUpi) return '';
  const params = new URLSearchParams({
    pa: cleanUpi,
    pn: (payeeName || 'Charvi Cyber Centre').trim(),
    cu: 'INR',
    tn: `Bill ${invoiceNumber}`,
  });
  if (amount > 0) {
    params.set('am', amount.toFixed(2));
  }
  return `upi://pay?${params.toString()}`;
}

export function createId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function normalizePhoneKey(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function isReminderDue(reminder: CustomerReminder, now = new Date()): boolean {
  if (reminder.status !== 'active') return false;
  if (reminder.snoozedUntil) {
    const snoozeTarget = new Date(reminder.snoozedUntil);
    if (!Number.isNaN(snoozeTarget.getTime())) {
      return snoozeTarget.getTime() <= now.getTime();
    }
  }
  if (!reminder.remindDate) return false;
  const timePart = reminder.remindTime || '09:00';
  const scheduled = new Date(`${reminder.remindDate}T${timePart}:00`);
  if (Number.isNaN(scheduled.getTime())) return false;
  return scheduled.getTime() <= now.getTime();
}

export function playReminderAlarmSound(): boolean {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66, 880, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.18);

      gain.gain.setValueAtTime(0.001, now + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.18 + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.18);
      osc.stop(now + idx * 0.18 + 0.17);
    });

    window.setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 1200);
    return true;
  } catch {
    return false;
  }
}
