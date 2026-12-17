import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  ArrowLeftRight,
  ClipboardList,
  Contact,
  FilePlus2,
  History,
  Menu,
  Monitor,
  Moon,
  ReceiptText,
  Settings,
  SlidersHorizontal,
  Sun,
  Users,
  Volume2,
  Wallet,
  X,
} from 'lucide-react';
import BillingCounter from './components/BillingCounter';
import CashUpiMonitor from './components/CashUpiMonitor';
import CustomerContacts from './components/CustomerContacts';
import ExpensesFinance from './components/ExpensesFinance';
import InvoiceHistory from './components/InvoiceHistory';
import ServiceCatalogManager from './components/ServiceCatalogManager';
import SettingsView from './components/SettingsView';
import WorkTracker from './components/WorkTracker';
import WorkerAttendanceSalary from './components/WorkerAttendanceSalary';
import {
  AppView,
  AttendanceMap,
  CashUpiAdjustment,
  CatalogService,
  CustomerContact,
  CustomerReminder,
  DiscountType,
  ExpenseEntry,
  InvoiceItem,
  PaymentMode,
  PrintFormat,
  SalarySlipRecord,
  SavedInvoice,
  ShopProfile,
  ThemeMode,
  WorkItem,
  WorkerProfile,
} from './types/billing';
import {
  calculateInvoiceTotals,
  createId,
  formatINR,
  getNextInvoiceNumber,
  incrementInvoiceSequence,
  isReminderDue,
  isTodayIso,
  loadAttendance,
  loadCashUpiAdjustments,
  loadCustomers,
  loadExpenses,
  loadInvoices,
  loadOpeningCash,
  loadReminders,
  loadSalarySlips,
  loadServices,
  loadShopProfile,
  loadThemeMode,
  loadWorkItems,
  loadWorkers,
  playReminderAlarmSound,
  saveAttendance,
  saveCashUpiAdjustments,
  saveCustomers,
  saveExpenses,
  saveInvoices,
  saveOpeningCash,
  saveReminders,
  saveSalarySlips,
  saveServices,
  saveShopProfile,
  saveThemeMode,
  saveWorkItems,
  saveWorkers,
} from './utils/billingStorage';

const VIEW_LABELS: Record<AppView, string> = {
  billing: 'Billing Counter',
  work: 'Pending & Completed Work',
  customers: 'Customers & Reminder Alarms',
  history: 'Saved Invoices',
  monitor: 'UPI & Cash Monitor',
  expenses: 'Expenses & Finance',
  staff: 'Worker Attendance & Salary',
  services: 'Service Prices',
  settings: 'Shop & UPI Settings',
};

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('billing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persistent domain state
  const [profile, setProfile] = useState<ShopProfile>(() => loadShopProfile());
  const [services, setServices] = useState<CatalogService[]>(() => loadServices());
  const [invoices, setInvoices] = useState<SavedInvoice[]>(() => loadInvoices());
  const [expenses, setExpenses] = useState<ExpenseEntry[]>(() => loadExpenses());
  const [adjustments, setAdjustments] = useState<CashUpiAdjustment[]>(() =>
    loadCashUpiAdjustments()
  );
  const [openingCash, setOpeningCash] = useState<number>(() => loadOpeningCash());
  const [workers, setWorkers] = useState<WorkerProfile[]>(() => loadWorkers());
  const [attendance, setAttendance] = useState<AttendanceMap>(() => loadAttendance());
  const [salarySlips, setSalarySlips] = useState<Record<string, SalarySlipRecord>>(() =>
    loadSalarySlips()
  );
  const [workItems, setWorkItems] = useState<WorkItem[]>(() => loadWorkItems());
  const [customers, setCustomers] = useState<CustomerContact[]>(() => loadCustomers());
  const [reminders, setReminders] = useState<CustomerReminder[]>(() => loadReminders());
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const lastChimedRef = useRef<Record<string, number>>({});
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadThemeMode());

  // Active invoice draft state
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState<string>(() =>
    getNextInvoiceNumber(loadShopProfile().invoicePrefix)
  );
  const [referenceNumber, setReferenceNumber] = useState('');
  const [createdAt, setCreatedAt] = useState<string>(() => new Date().toISOString());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [discountType, setDiscountType] = useState<DiscountType>('flat');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [gstEnabled, setGstEnabled] = useState<boolean>(
    () => loadShopProfile().defaultGstPercent > 0
  );
  const [gstPercent, setGstPercent] = useState<number>(
    () => loadShopProfile().defaultGstPercent || 18
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('Cash');
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [autoSyncPaid, setAutoSyncPaid] = useState<boolean>(true);
  const [printFormat, setPrintFormat] = useState<PrintFormat>(
    () => loadShopProfile().printFormat
  );
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Sync theme mode to document root and localStorage
  useEffect(() => {
    saveThemeMode(themeMode);
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        themeMode === 'dark' || (themeMode === 'system' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    media.addEventListener('change', applyTheme);
    return () => media.removeEventListener('change', applyTheme);
  }, [themeMode]);

  // Persist shop profile, services, invoices, and expenses automatically
  useEffect(() => {
    saveShopProfile(profile);
  }, [profile]);

  useEffect(() => {
    saveServices(services);
  }, [services]);

  useEffect(() => {
    saveInvoices(invoices);
  }, [invoices]);

  useEffect(() => {
    saveExpenses(expenses);
  }, [expenses]);

  useEffect(() => {
    saveCashUpiAdjustments(adjustments);
  }, [adjustments]);

  useEffect(() => {
    saveOpeningCash(openingCash);
  }, [openingCash]);

  useEffect(() => {
    saveWorkers(workers);
  }, [workers]);

  useEffect(() => {
    saveAttendance(attendance);
  }, [attendance]);

  useEffect(() => {
    saveSalarySlips(salarySlips);
  }, [salarySlips]);

  useEffect(() => {
    saveWorkItems(workItems);
  }, [workItems]);

  useEffect(() => {
    saveCustomers(customers);
  }, [customers]);

  useEffect(() => {
    saveReminders(reminders);
  }, [reminders]);

  // Live 10-second clock tick for customer reminder alarms
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowTick(Date.now());
    }, 10000);
    return () => window.clearInterval(id);
  }, []);

  // Recalculate totals live
  const calculations = useMemo(() => {
    return calculateInvoiceTotals(
      items,
      discountType,
      discountValue,
      gstEnabled,
      gstPercent,
      amountPaid
    );
  }, [items, discountType, discountValue, gstEnabled, gstPercent, amountPaid]);

  // Keep amountPaid synced to grandTotal when autoSyncPaid is enabled
  useEffect(() => {
    if (autoSyncPaid) {
      setAmountPaid(calculations.grandTotal);
    }
  }, [calculations.grandTotal, autoSyncPaid]);

  // Clear save feedback toast after 3.5s
  useEffect(() => {
    if (!saveFeedback) return;
    const t = window.setTimeout(() => setSaveFeedback(null), 3500);
    return () => window.clearTimeout(t);
  }, [saveFeedback]);

  const todayTotals = useMemo(() => {
    let total = 0;
    let cash = 0;
    let upi = 0;
    for (const inv of invoices) {
      if (!isTodayIso(inv.createdAt)) continue;
      total += inv.grandTotal;
      if (inv.paymentMode === 'Cash') cash += inv.amountPaid;
      if (inv.paymentMode === 'UPI') upi += inv.amountPaid;
    }
    return { total, cash, upi };
  }, [invoices]);

  const handleAddService = (service: CatalogService) => {
    setItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          item.serviceId === service.id && item.rate === service.defaultRate
      );
      if (existingIdx !== -1) {
        return prev.map((item, i) =>
          i === existingIdx ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [
        ...prev,
        {
          id: createId('item'),
          serviceId: service.id,
          description: service.name,
          qty: 1,
          rate: service.defaultRate,
        },
      ];
    });
  };

  const handleAddCustomItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: createId('item'),
        description: '',
        qty: 1,
        rate: 0,
      },
    ]);
  };

  const handleUpdateItem = (id: string, patch: Partial<InvoiceItem>) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAmountPaidChange = (val: number, sync: boolean) => {
    setAutoSyncPaid(sync);
    setAmountPaid(val);
  };

  const handleResetBill = (prefixOverride?: string) => {
    setEditingInvoiceId(null);
    setInvoiceNumber(getNextInvoiceNumber(prefixOverride ?? profile.invoicePrefix));
    setReferenceNumber('');
    setCreatedAt(new Date().toISOString());
    setCustomerName('');
    setCustomerPhone('');
    setNotes('');
    setItems([]);
    setDiscountType('flat');
    setDiscountValue(0);
    setGstEnabled(profile.defaultGstPercent > 0);
    setGstPercent(profile.defaultGstPercent || 18);
    setPaymentMode('Cash');
    setAutoSyncPaid(true);
    setAmountPaid(0);
  };

  const handleSaveInvoice = (andPrint = false) => {
    if (items.length === 0) return;

    const nowIso = new Date().toISOString();
    const effectiveCreatedAt = editingInvoiceId ? createdAt : nowIso;
    const calc = calculateInvoiceTotals(
      items,
      discountType,
      discountValue,
      gstEnabled,
      gstPercent,
      amountPaid
    );

    const record: SavedInvoice = {
      id: editingInvoiceId || createId('inv'),
      invoiceNumber: invoiceNumber.trim() || getNextInvoiceNumber(profile.invoicePrefix),
      referenceNumber: referenceNumber.trim(),
      createdAt: effectiveCreatedAt,
      updatedAt: nowIso,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      notes: notes.trim(),
      items: items.map((i) => ({
        ...i,
        description: i.description.trim() || 'Custom Service',
      })),
      discountType,
      discountValue,
      gstEnabled,
      gstPercent,
      paymentMode,
      amountPaid,
      subtotal: calc.subtotal,
      discountAmount: calc.discountAmount,
      gstAmount: calc.gstAmount,
      grandTotal: calc.grandTotal,
      balanceDue: calc.balanceDue,
      shopSnapshot: {
        shopName: profile.shopName,
        subtitle: profile.subtitle,
        address: profile.address,
        phone: profile.phone,
        regNumber: profile.regNumber,
        gstNumber: profile.gstNumber,
      },
    };

    if (editingInvoiceId) {
      setInvoices((prev) =>
        prev.map((inv) => (inv.id === editingInvoiceId ? record : inv))
      );
      setSaveFeedback(`Updated ${record.invoiceNumber}`);
    } else {
      setInvoices((prev) => [record, ...prev]);
      incrementInvoiceSequence();
      setEditingInvoiceId(record.id);
      setCreatedAt(effectiveCreatedAt);
      setSaveFeedback(`Saved ${record.invoiceNumber}`);
    }

    if (andPrint) {
      window.setTimeout(() => {
        window.print();
      }, 60);
    }
  };

  const handleReloadInvoice = (inv: SavedInvoice) => {
    setEditingInvoiceId(inv.id);
    setInvoiceNumber(inv.invoiceNumber);
    setReferenceNumber(inv.referenceNumber || '');
    setCreatedAt(inv.createdAt);
    setCustomerName(inv.customerName);
    setCustomerPhone(inv.customerPhone);
    setNotes(inv.notes);
    setItems(inv.items.map((item) => ({ ...item })));
    setDiscountType(inv.discountType);
    setDiscountValue(inv.discountValue);
    setGstEnabled(inv.gstEnabled);
    setGstPercent(inv.gstPercent);
    setPaymentMode(inv.paymentMode);
    setAutoSyncPaid(inv.balanceDue <= 0.01);
    setAmountPaid(inv.amountPaid);
    setActiveView('billing');
    setSaveFeedback(`Loaded ${inv.invoiceNumber} for editing`);
  };

  const handleMarkPaid = (invoiceId: string) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoiceId
          ? {
              ...inv,
              amountPaid: inv.grandTotal,
              balanceDue: 0,
              updatedAt: new Date().toISOString(),
            }
          : inv
      )
    );
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
    if (editingInvoiceId === invoiceId) {
      handleResetBill();
    }
  };

  const handlePrintFormatChange = (fmt: PrintFormat) => {
    setPrintFormat(fmt);
    setProfile((prev) => ({ ...prev, printFormat: fmt }));
  };

  const handleAddExpense = (entry: ExpenseEntry) => {
    setExpenses((prev) => [entry, ...prev]);
  };

  const handleUpdateExpense = (entry: ExpenseEntry) => {
    setExpenses((prev) => prev.map((e) => (e.id === entry.id ? entry : e)));
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const handleAddAdjustment = (entry: CashUpiAdjustment) => {
    setAdjustments((prev) => [entry, ...prev]);
  };

  const handleDeleteAdjustment = (id: string) => {
    setAdjustments((prev) => prev.filter((a) => a.id !== id));
  };

  const handleCreateBillFromWork = (work: WorkItem) => {
    handleResetBill();
    setCustomerName(work.customerName);
    setCustomerPhone(work.customerPhone);
    setReferenceNumber(work.referenceNumber);
    setNotes(work.notes);
    setItems([
      {
        id: createId('item'),
        description: work.title,
        qty: 1,
        rate: work.quotedAmount > 0 ? work.quotedAmount : 0,
      },
    ]);
    setActiveView('billing');
    setSaveFeedback(`Drafted bill from "${work.title}"`);
  };

  const handleCreateBillForCustomer = (
    name: string,
    phone: string,
    work?: WorkItem
  ) => {
    handleResetBill();
    setCustomerName(name);
    setCustomerPhone(phone);
    if (work) {
      setReferenceNumber(work.referenceNumber);
      setNotes(work.notes);
      setItems([
        {
          id: createId('item'),
          description: work.title,
          qty: 1,
          rate: work.quotedAmount > 0 ? work.quotedAmount : 0,
        },
      ]);
      setSaveFeedback(`Drafted bill from "${work.title}"`);
    } else {
      setSaveFeedback(`Started bill for ${name}`);
    }
    setActiveView('billing');
  };

  const dueReminders = useMemo(() => {
    const now = new Date(nowTick);
    return reminders.filter((r) => isReminderDue(r, now));
  }, [reminders, nowTick]);

  // Trigger alarm sound & optional notification when a reminder becomes due
  useEffect(() => {
    if (dueReminders.length === 0) return;
    const now = Date.now();
    let shouldPlay = false;

    for (const rem of dueReminders) {
      const last = lastChimedRef.current[rem.id] || 0;
      if (now - last > 5 * 60 * 1000) {
        lastChimedRef.current[rem.id] = now;
        if (rem.soundEnabled) shouldPlay = true;

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`Reminder: ${rem.customerName}`, {
              body: `${rem.title}${rem.customerPhone ? ` · ${rem.customerPhone}` : ''}`,
            });
          } catch {
            // Ignore restricted notification contexts
          }
        }
      }
    }

    if (shouldPlay) {
      playReminderAlarmSound();
    }
  }, [dueReminders]);

  const handleGlobalSnoozeReminder = (id: string, minutes: number) => {
    const snoozeIso = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'active', snoozedUntil: snoozeIso } : r
      )
    );
  };

  const handleGlobalDoneReminder = (id: string) => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: 'done', snoozedUntil: undefined } : r
      )
    );
  };

  const pendingWorkCount = useMemo(
    () => workItems.filter((item) => item.status === 'pending').length,
    [workItems]
  );

  const activeRemindersCount = useMemo(
    () => reminders.filter((r) => r.status === 'active').length,
    [reminders]
  );

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: typeof ReceiptText;
    count?: number;
  }> = [
    { id: 'billing', label: 'Billing Counter', icon: ReceiptText },
    {
      id: 'work',
      label: 'Pending & Done Work',
      icon: ClipboardList,
      count: pendingWorkCount,
    },
    {
      id: 'customers',
      label: 'Customers & Alarms',
      icon: Contact,
      count: dueReminders.length > 0 ? dueReminders.length : activeRemindersCount,
    },
    {
      id: 'history',
      label: 'Saved Invoices',
      icon: History,
      count: invoices.length,
    },
    {
      id: 'monitor',
      label: 'UPI & Cash Monitor',
      icon: ArrowLeftRight,
    },
    {
      id: 'expenses',
      label: 'Expenses & Finance',
      icon: Wallet,
      count: expenses.length,
    },
    {
      id: 'staff',
      label: 'Staff & Payroll',
      icon: Users,
      count: workers.length,
    },
    { id: 'services', label: 'Service Prices', icon: SlidersHorizontal },
    { id: 'settings', label: 'Shop & UPI', icon: Settings },
  ];

  const handleSelectNav = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex text-slate-900 dark:text-slate-100">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-gradient-to-b from-slate-900 to-slate-950 text-slate-100 border-r border-slate-800 shadow-[4px_0_24px_-8px_rgba(15,23,42,0.35)] no-print">
        <div className="h-14 px-5 flex items-center border-b border-slate-800/90">
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap truncate">
            Charvi Cyber Centre
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1.5" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-blue-600 to-blue-700 text-white border border-blue-500/60 border-b-[3px] border-b-blue-900 shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-xs ${
                      active ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact Theme Switcher */}
        <div className="px-3 pb-1">
          <div
            role="group"
            aria-label="Theme mode"
            className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-950/75 border border-slate-800"
          >
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                { id: 'system', label: 'Auto', icon: Monitor },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = themeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemeMode(opt.id)}
                  className={`flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-800 text-white border border-slate-700 shadow-xs'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleSelectNav('monitor')}
          className="p-3.5 m-3 rounded-lg bg-slate-800/70 hover:bg-slate-800 border border-slate-700/70 shadow-inner text-left text-xs transition-colors cursor-pointer"
        >
          <div className="text-slate-400">Today's Collection</div>
          <div className="mt-1 font-mono tabular-nums text-base font-bold text-white">
            {formatINR(todayTotals.total)}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-700/70 flex items-center justify-between text-[11px] font-mono tabular-nums">
            <span className="text-emerald-300">Cash {formatINR(todayTotals.cash)}</span>
            <span className="text-blue-300">UPI {formatINR(todayTotals.upi)}</span>
          </div>
        </button>
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/75 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-gradient-to-b from-slate-900 to-slate-950 text-slate-100 h-full border-r border-slate-800 flex flex-col">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                Charvi Cyber Centre
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-gradient-to-b from-blue-600 to-blue-700 text-white border border-blue-500/60'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className="font-mono tabular-nums text-xs">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800">
              <div
                role="group"
                aria-label="Theme mode"
                className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-950/75 border border-slate-800"
              >
                {(
                  [
                    { id: 'light', label: 'Light', icon: Sun },
                    { id: 'dark', label: 'Dark', icon: Moon },
                    { id: 'system', label: 'Auto', icon: Monitor },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const active = themeMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setThemeMode(opt.id)}
                      className={`flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-800 text-white border border-slate-700 shadow-xs'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="h-14 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200/90 dark:border-slate-800 shadow-xs px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 hidden sm:inline whitespace-nowrap">
                {profile.shopName || 'Charvi Cyber Centre'}
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {VIEW_LABELS[activeView]}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                handleResetBill();
                setActiveView('billing');
              }}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>New Invoice</span>
            </button>
          </div>
        </header>

        {/* Global Ringing Reminder Alarm Banner */}
        {dueReminders.length > 0 && (
          <div
            role="alert"
            className="bg-amber-50 dark:bg-amber-950/75 border-b border-amber-300 dark:border-amber-800 px-4 sm:px-6 py-3 no-print"
          >
            <div className="space-y-2">
              {dueReminders.slice(0, 3).map((rem) => (
                <div
                  key={rem.id}
                  className="flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlarmClock className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Reminder Alarm: {rem.customerName}
                      </span>
                      {rem.customerPhone && (
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300 ml-1.5">
                          ({rem.customerPhone})
                        </span>
                      )}
                      <span className="text-slate-700 dark:text-slate-200 ml-2">
                        — {rem.title}
                      </span>
                      <span className="font-mono tabular-nums text-amber-800 dark:text-amber-300 ml-2">
                        [{rem.remindDate} {rem.remindTime}]
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => playReminderAlarmSound()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Ring</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGlobalSnoozeReminder(rem.id, 10)}
                      className="px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      Snooze 10m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGlobalSnoozeReminder(rem.id, 60)}
                      className="px-2.5 py-1 font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      Snooze 1h
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGlobalDoneReminder(rem.id)}
                      className="px-2.5 py-1 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded cursor-pointer whitespace-nowrap"
                    >
                      Mark Done
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('customers')}
                      className="px-2.5 py-1 font-medium text-blue-700 dark:text-blue-300 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Open Contacts
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6">
          {activeView === 'billing' && (
            <BillingCounter
              profile={profile}
              onProfileChange={setProfile}
              services={services}
              editingInvoiceId={editingInvoiceId}
              invoiceNumber={invoiceNumber}
              onInvoiceNumberChange={setInvoiceNumber}
              referenceNumber={referenceNumber}
              onReferenceNumberChange={setReferenceNumber}
              createdAt={createdAt}
              customerName={customerName}
              onCustomerNameChange={setCustomerName}
              customerPhone={customerPhone}
              onCustomerPhoneChange={setCustomerPhone}
              notes={notes}
              onNotesChange={setNotes}
              items={items}
              onAddService={handleAddService}
              onAddCustomItem={handleAddCustomItem}
              onUpdateItem={handleUpdateItem}
              onRemoveItem={handleRemoveItem}
              discountType={discountType}
              onDiscountTypeChange={setDiscountType}
              discountValue={discountValue}
              onDiscountValueChange={setDiscountValue}
              gstEnabled={gstEnabled}
              onGstEnabledChange={setGstEnabled}
              gstPercent={gstPercent}
              onGstPercentChange={setGstPercent}
              paymentMode={paymentMode}
              onPaymentModeChange={setPaymentMode}
              amountPaid={amountPaid}
              onAmountPaidChange={handleAmountPaidChange}
              autoSyncPaid={autoSyncPaid}
              calculations={calculations}
              printFormat={printFormat}
              onPrintFormatChange={handlePrintFormatChange}
              onSaveInvoice={handleSaveInvoice}
              onResetBill={() => handleResetBill()}
              onNavigate={setActiveView}
              saveFeedback={saveFeedback}
            />
          )}

          {activeView === 'work' && (
            <WorkTracker
              workItems={workItems}
              onWorkItemsChange={setWorkItems}
              services={services}
              workers={workers}
              onCreateBillFromWork={handleCreateBillFromWork}
            />
          )}

          {activeView === 'customers' && (
            <CustomerContacts
              customers={customers}
              onCustomersChange={setCustomers}
              reminders={reminders}
              onRemindersChange={setReminders}
              workItems={workItems}
              onWorkItemsChange={setWorkItems}
              invoices={invoices}
              services={services}
              onCreateBillForCustomer={handleCreateBillForCustomer}
              onPlayTestAlarm={() => {
                playReminderAlarmSound();
              }}
              nowTick={nowTick}
            />
          )}

          {activeView === 'history' && (
            <InvoiceHistory
              invoices={invoices}
              profile={profile}
              printFormat={printFormat}
              onReloadInvoice={handleReloadInvoice}
              onMarkPaid={handleMarkPaid}
              onDeleteInvoice={handleDeleteInvoice}
              onStartNewBill={() => {
                handleResetBill();
                setActiveView('billing');
              }}
            />
          )}

          {activeView === 'monitor' && (
            <CashUpiMonitor
              invoices={invoices}
              expenses={expenses}
              adjustments={adjustments}
              openingCash={openingCash}
              onOpeningCashChange={setOpeningCash}
              onAddAdjustment={handleAddAdjustment}
              onDeleteAdjustment={handleDeleteAdjustment}
            />
          )}

          {activeView === 'expenses' && (
            <ExpensesFinance
              expenses={expenses}
              invoices={invoices}
              onAddExpense={handleAddExpense}
              onUpdateExpense={handleUpdateExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeView === 'staff' && (
            <WorkerAttendanceSalary
              profile={profile}
              workers={workers}
              onWorkersChange={setWorkers}
              attendance={attendance}
              onAttendanceChange={setAttendance}
              salarySlips={salarySlips}
              onSalarySlipsChange={setSalarySlips}
              onLogSalaryExpense={handleAddExpense}
            />
          )}

          {activeView === 'services' && (
            <ServiceCatalogManager services={services} onChange={setServices} />
          )}

          {activeView === 'settings' && (
            <SettingsView
              profile={profile}
              onChange={setProfile}
              themeMode={themeMode}
              onThemeModeChange={setThemeMode}
            />
          )}
        </main>
      </div>
    </div>
  );
}
