import { useMemo, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellOff,
  BellPlus,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  Download,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Volume2,
  X,
} from 'lucide-react';
import {
  CatalogService,
  CustomerContact,
  CustomerReminder,
  SavedInvoice,
  ServiceCategory,
  WorkItem,
  WorkPriority,
} from '../types/billing';
import {
  createId,
  formatINR,
  isReminderDue,
  normalizePhoneKey,
} from '../utils/billingStorage';

interface CustomerContactsProps {
  customers: CustomerContact[];
  onCustomersChange: (customers: CustomerContact[]) => void;
  reminders: CustomerReminder[];
  onRemindersChange: (reminders: CustomerReminder[]) => void;
  workItems: WorkItem[];
  onWorkItemsChange: (items: WorkItem[]) => void;
  invoices: SavedInvoice[];
  services: CatalogService[];
  onCreateBillForCustomer: (name: string, phone: string, work?: WorkItem) => void;
  onPlayTestAlarm: () => void;
  nowTick: number;
}

type DirectoryTab = 'contacts' | 'pending_only' | 'alarms';

interface MergedCustomerRecord {
  key: string;
  savedContact?: CustomerContact;
  name: string;
  phone: string;
  altPhone: string;
  address: string;
  notes: string;
  pendingWorks: WorkItem[];
  completedWorksCount: number;
  invoiceCount: number;
  unpaidBalance: number;
  earliestDueDate: string;
  activeReminders: CustomerReminder[];
}

const CATEGORIES: ServiceCategory[] = [
  'CSC & Gov Services',
  'Printing & Copy',
  'Photo & Cyber',
  'Other',
];

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getDefaultTimePlusMinutes(minutes: number): { date: string; time: string } {
  const target = new Date(Date.now() + minutes * 60 * 1000);
  const date = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(target.getDate()).padStart(2, '0')}`;
  const time = `${String(target.getHours()).padStart(2, '0')}:${String(
    target.getMinutes()
  ).padStart(2, '0')}`;
  return { date, time };
}

function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function formatAlarmTime(timeStr: string): string {
  if (!timeStr) return '09:00 AM';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function buildContactKey(name: string, phone: string): string {
  const phoneKey = normalizePhoneKey(phone);
  if (phoneKey) return `p:${phoneKey}`;
  return `n:${name.trim().toLowerCase()}`;
}

export default function CustomerContacts({
  customers,
  onCustomersChange,
  reminders,
  onRemindersChange,
  workItems,
  onWorkItemsChange,
  invoices,
  services,
  onCreateBillForCustomer,
  onPlayTestAlarm,
  nowTick,
}: CustomerContactsProps) {
  const todayStr = getTodayDateString();
  const nowDate = useMemo(() => new Date(nowTick), [nowTick]);

  const [activeTab, setActiveTab] = useState<DirectoryTab>('contacts');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPhoneKey, setCopiedPhoneKey] = useState<string | null>(null);
  const [confirmDeleteContactId, setConfirmDeleteContactId] = useState<string | null>(null);
  const [confirmDeleteReminderId, setConfirmDeleteReminderId] = useState<string | null>(null);

  // Contact Add / Edit Form
  const [showContactForm, setShowContactForm] = useState(false);
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactAltPhone, setContactAltPhone] = useState('');
  const [contactAddress, setContactAddress] = useState('');
  const [contactNotes, setContactNotes] = useState('');

  // Quick Add Pending Work for a Contact
  const [showWorkForm, setShowWorkForm] = useState(false);
  const [workTitle, setWorkTitle] = useState('');
  const [workCategory, setWorkCategory] = useState<ServiceCategory>('CSC & Gov Services');
  const [workCustomerName, setWorkCustomerName] = useState('');
  const [workCustomerPhone, setWorkCustomerPhone] = useState('');
  const [workRef, setWorkRef] = useState('');
  const [workDueDate, setWorkDueDate] = useState(() => getTodayDateString());
  const [workPriority, setWorkPriority] = useState<WorkPriority>('normal');
  const [workFee, setWorkFee] = useState('');
  const [workNotes, setWorkNotes] = useState('');
  const [alsoSetAlarmOnWork, setAlsoSetAlarmOnWork] = useState(true);
  const [workAlarmTime, setWorkAlarmTime] = useState('10:00');

  // Reminder Alarm Add / Edit Form
  const [showAlarmForm, setShowAlarmForm] = useState(false);
  const [editingReminderId, setEditingReminderId] = useState<string | null>(null);
  const [alarmCustomerId, setAlarmCustomerId] = useState('');
  const [alarmCustomerName, setAlarmCustomerName] = useState('');
  const [alarmCustomerPhone, setAlarmCustomerPhone] = useState('');
  const [alarmWorkItemId, setAlarmWorkItemId] = useState('');
  const [alarmTitle, setAlarmTitle] = useState('');
  const [alarmDate, setAlarmDate] = useState(() => getTodayDateString());
  const [alarmTime, setAlarmTime] = useState(() => getDefaultTimePlusMinutes(30).time);
  const [alarmSound, setAlarmSound] = useState(true);

  const [notifStatus, setNotifStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  // Merge saved contacts + customers extracted from pending/completed work + invoices
  const mergedContacts = useMemo<MergedCustomerRecord[]>(() => {
    const map = new Map<string, MergedCustomerRecord>();

    const ensureRecord = (name: string, phone: string): MergedCustomerRecord | null => {
      const cleanName = name.trim();
      const cleanPhone = phone.trim();
      if (!cleanName && !cleanPhone) return null;
      const key = buildContactKey(cleanName || cleanPhone, cleanPhone);
      const existing = map.get(key);
      if (existing) {
        if (!existing.name && cleanName) existing.name = cleanName;
        if (!existing.phone && cleanPhone) existing.phone = cleanPhone;
        return existing;
      }
      const created: MergedCustomerRecord = {
        key,
        name: cleanName || cleanPhone,
        phone: cleanPhone,
        altPhone: '',
        address: '',
        notes: '',
        pendingWorks: [],
        completedWorksCount: 0,
        invoiceCount: 0,
        unpaidBalance: 0,
        earliestDueDate: '',
        activeReminders: [],
      };
      map.set(key, created);
      return created;
    };

    for (const c of customers) {
      const rec = ensureRecord(c.name, c.phone);
      if (rec) {
        rec.savedContact = c;
        rec.name = c.name;
        rec.phone = c.phone;
        rec.altPhone = c.altPhone;
        rec.address = c.address;
        rec.notes = c.notes;
      }
    }

    for (const w of workItems) {
      const rec = ensureRecord(w.customerName, w.customerPhone);
      if (!rec) continue;
      if (w.status === 'pending') {
        rec.pendingWorks.push(w);
        if (w.dueDate && (!rec.earliestDueDate || w.dueDate < rec.earliestDueDate)) {
          rec.earliestDueDate = w.dueDate;
        }
      } else {
        rec.completedWorksCount += 1;
      }
    }

    for (const inv of invoices) {
      const rec = ensureRecord(inv.customerName, inv.customerPhone);
      if (!rec) continue;
      rec.invoiceCount += 1;
      rec.unpaidBalance += inv.balanceDue || 0;
    }

    for (const rem of reminders) {
      if (rem.status !== 'active') continue;
      const rec = ensureRecord(rem.customerName, rem.customerPhone);
      if (rec) {
        rec.activeReminders.push(rem);
      }
    }

    // Sort pendingWorks inside each record by urgency & due date
    const list = Array.from(map.values()).map((rec) => ({
      ...rec,
      pendingWorks: [...rec.pendingWorks].sort((a, b) => {
        if (a.priority !== b.priority) return a.priority === 'urgent' ? -1 : 1;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        return b.createdAt.localeCompare(a.createdAt);
      }),
      activeReminders: [...rec.activeReminders].sort((a, b) =>
        `${a.remindDate}T${a.remindTime}`.localeCompare(`${b.remindDate}T${b.remindTime}`)
      ),
    }));

    // Sort directory: customers with due alarms/pending work first, then alphabetical
    return list.sort((a, b) => {
      if (a.pendingWorks.length !== b.pendingWorks.length) {
        return b.pendingWorks.length - a.pendingWorks.length;
      }
      if (a.earliestDueDate && b.earliestDueDate && a.earliestDueDate !== b.earliestDueDate) {
        return a.earliestDueDate.localeCompare(b.earliestDueDate);
      }
      return a.name.localeCompare(b.name);
    });
  }, [customers, workItems, invoices, reminders]);

  const unsavedContactsCount = useMemo(
    () => mergedContacts.filter((c) => !c.savedContact).length,
    [mergedContacts]
  );

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedContacts.filter((c) => {
      if (activeTab === 'pending_only' && c.pendingWorks.length === 0) return false;
      if (!q) return true;
      const pendingMatch = c.pendingWorks.some(
        (w) =>
          w.title.toLowerCase().includes(q) ||
          w.referenceNumber.toLowerCase().includes(q) ||
          w.notes.toLowerCase().includes(q)
      );
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.altPhone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q) ||
        pendingMatch
      );
    });
  }, [mergedContacts, activeTab, searchQuery]);

  const sortedReminders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reminders
      .filter((r) => {
        if (!q) return true;
        return (
          r.customerName.toLowerCase().includes(q) ||
          r.customerPhone.toLowerCase().includes(q) ||
          r.title.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        const aDue = isReminderDue(a, nowDate);
        const bDue = isReminderDue(b, nowDate);
        if (aDue !== bDue) return aDue ? -1 : 1;
        return `${a.remindDate}T${a.remindTime}`.localeCompare(
          `${b.remindDate}T${b.remindTime}`
        );
      });
  }, [reminders, searchQuery, nowDate]);

  const summary = useMemo(() => {
    let customersWithPending = 0;
    let totalPendingTasks = 0;
    for (const c of mergedContacts) {
      if (c.pendingWorks.length > 0) {
        customersWithPending += 1;
        totalPendingTasks += c.pendingWorks.length;
      }
    }
    let dueAlarms = 0;
    let upcomingAlarms = 0;
    for (const r of reminders) {
      if (r.status !== 'active') continue;
      if (isReminderDue(r, nowDate)) dueAlarms += 1;
      else upcomingAlarms += 1;
    }
    return {
      totalContacts: mergedContacts.length,
      customersWithPending,
      totalPendingTasks,
      dueAlarms,
      upcomingAlarms,
    };
  }, [mergedContacts, reminders, nowDate]);

  const resetContactForm = () => {
    setEditingContactId(null);
    setContactName('');
    setContactPhone('');
    setContactAltPhone('');
    setContactAddress('');
    setContactNotes('');
  };

  const handleSaveContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() && !contactPhone.trim()) return;

    if (editingContactId) {
      onCustomersChange(
        customers.map((c) =>
          c.id === editingContactId
            ? {
                ...c,
                name: contactName.trim() || contactPhone.trim(),
                phone: contactPhone.trim(),
                altPhone: contactAltPhone.trim(),
                address: contactAddress.trim(),
                notes: contactNotes.trim(),
              }
            : c
        )
      );
      resetContactForm();
      setShowContactForm(false);
    } else {
      const next: CustomerContact = {
        id: createId('cust'),
        name: contactName.trim() || contactPhone.trim(),
        phone: contactPhone.trim(),
        altPhone: contactAltPhone.trim(),
        address: contactAddress.trim(),
        notes: contactNotes.trim(),
        createdAt: new Date().toISOString(),
      };
      onCustomersChange([next, ...customers]);
      resetContactForm();
      setShowContactForm(false);
    }
  };

  const handleSaveDetectedContact = (rec: MergedCustomerRecord) => {
    const next: CustomerContact = {
      id: createId('cust'),
      name: rec.name,
      phone: rec.phone,
      altPhone: '',
      address: '',
      notes: '',
      createdAt: new Date().toISOString(),
    };
    onCustomersChange([next, ...customers]);
  };

  const handleSyncAllDetectedContacts = () => {
    const unsaved = mergedContacts.filter((c) => !c.savedContact);
    if (unsaved.length === 0) return;
    const additions: CustomerContact[] = unsaved.map((rec) => ({
      id: createId('cust'),
      name: rec.name,
      phone: rec.phone,
      altPhone: '',
      address: '',
      notes: '',
      createdAt: new Date().toISOString(),
    }));
    onCustomersChange([...additions, ...customers]);
  };

  const handleOpenEditContact = (c: CustomerContact) => {
    setEditingContactId(c.id);
    setContactName(c.name);
    setContactPhone(c.phone);
    setContactAltPhone(c.altPhone);
    setContactAddress(c.address);
    setContactNotes(c.notes);
    setShowContactForm(true);
    setShowWorkForm(false);
    setShowAlarmForm(false);
  };

  const handleDeleteContact = (id: string) => {
    onCustomersChange(customers.filter((c) => c.id !== id));
    setConfirmDeleteContactId(null);
  };

  const handleOpenAddWorkForCustomer = (rec: MergedCustomerRecord) => {
    setWorkTitle('');
    setWorkCategory('CSC & Gov Services');
    setWorkCustomerName(rec.name);
    setWorkCustomerPhone(rec.phone);
    setWorkRef('');
    setWorkDueDate(getTodayDateString());
    setWorkPriority('normal');
    setWorkFee('');
    setWorkNotes('');
    setAlsoSetAlarmOnWork(true);
    setWorkAlarmTime('10:00');
    setShowWorkForm(true);
    setShowContactForm(false);
    setShowAlarmForm(false);
  };

  const handleAddWorkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workTitle.trim()) return;

    const nowIso = new Date().toISOString();
    const newWork: WorkItem = {
      id: createId('work'),
      title: workTitle.trim(),
      category: workCategory,
      customerName: workCustomerName.trim(),
      customerPhone: workCustomerPhone.trim(),
      referenceNumber: workRef.trim(),
      assignedWorkerId: '',
      assignedWorkerName: '',
      priority: workPriority,
      dueDate: workDueDate.trim(),
      quotedAmount: Math.max(0, parseFloat(workFee) || 0),
      notes: workNotes.trim(),
      status: 'pending',
      createdAt: nowIso,
    };

    onWorkItemsChange([newWork, ...workItems]);

    if (alsoSetAlarmOnWork && workDueDate) {
      const rem: CustomerReminder = {
        id: createId('rem'),
        customerName: workCustomerName.trim() || 'Walk-in Customer',
        customerPhone: workCustomerPhone.trim(),
        workItemId: newWork.id,
        title: `${workTitle.trim()}${workRef.trim() ? ` (Ref: ${workRef.trim()})` : ''}`,
        remindDate: workDueDate,
        remindTime: workAlarmTime || '10:00',
        soundEnabled: true,
        status: 'active',
        createdAt: nowIso,
      };
      onRemindersChange([rem, ...reminders]);
    }

    setShowWorkForm(false);
  };

  const handleMarkWorkDone = (workId: string) => {
    const nowIso = new Date().toISOString();
    onWorkItemsChange(
      workItems.map((w) =>
        w.id === workId ? { ...w, status: 'completed', completedAt: nowIso } : w
      )
    );
    // Also mark linked active reminder done if any
    onRemindersChange(
      reminders.map((r) =>
        r.workItemId === workId && r.status === 'active'
          ? { ...r, status: 'done', snoozedUntil: undefined }
          : r
      )
    );
  };

  const resetAlarmForm = () => {
    setEditingReminderId(null);
    setAlarmCustomerId('');
    setAlarmCustomerName('');
    setAlarmCustomerPhone('');
    setAlarmWorkItemId('');
    setAlarmTitle('');
    setAlarmDate(getTodayDateString());
    setAlarmTime(getDefaultTimePlusMinutes(30).time);
    setAlarmSound(true);
  };

  const handleOpenSetAlarm = (rec: MergedCustomerRecord, work?: WorkItem) => {
    resetAlarmForm();
    setAlarmCustomerId(rec.savedContact?.id || '');
    setAlarmCustomerName(rec.name);
    setAlarmCustomerPhone(rec.phone);
    if (work) {
      setAlarmWorkItemId(work.id);
      setAlarmTitle(
        `${work.title}${work.referenceNumber ? ` (Ref: ${work.referenceNumber})` : ''}`
      );
      setAlarmDate(work.dueDate || getTodayDateString());
      setAlarmTime('10:00');
    } else if (rec.pendingWorks.length > 0) {
      const first = rec.pendingWorks[0];
      setAlarmWorkItemId(first.id);
      setAlarmTitle(
        `${first.title}${first.referenceNumber ? ` (Ref: ${first.referenceNumber})` : ''}`
      );
      setAlarmDate(first.dueDate || getTodayDateString());
      setAlarmTime('10:00');
    }
    setShowAlarmForm(true);
    setShowContactForm(false);
    setShowWorkForm(false);
  };

  const handleSaveAlarmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alarmTitle.trim() || !alarmDate) return;

    if (editingReminderId) {
      onRemindersChange(
        reminders.map((r) =>
          r.id === editingReminderId
            ? {
                ...r,
                customerId: alarmCustomerId || undefined,
                customerName: alarmCustomerName.trim() || 'Customer',
                customerPhone: alarmCustomerPhone.trim(),
                workItemId: alarmWorkItemId || undefined,
                title: alarmTitle.trim(),
                remindDate: alarmDate,
                remindTime: alarmTime || '09:00',
                soundEnabled: alarmSound,
                status: 'active',
                snoozedUntil: undefined,
              }
            : r
        )
      );
    } else {
      const next: CustomerReminder = {
        id: createId('rem'),
        customerId: alarmCustomerId || undefined,
        customerName: alarmCustomerName.trim() || 'Customer',
        customerPhone: alarmCustomerPhone.trim(),
        workItemId: alarmWorkItemId || undefined,
        title: alarmTitle.trim(),
        remindDate: alarmDate,
        remindTime: alarmTime || '09:00',
        soundEnabled: alarmSound,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      onRemindersChange([next, ...reminders]);
    }
    resetAlarmForm();
    setShowAlarmForm(false);
  };

  const handleEditReminder = (rem: CustomerReminder) => {
    setEditingReminderId(rem.id);
    setAlarmCustomerId(rem.customerId || '');
    setAlarmCustomerName(rem.customerName);
    setAlarmCustomerPhone(rem.customerPhone);
    setAlarmWorkItemId(rem.workItemId || '');
    setAlarmTitle(rem.title);
    setAlarmDate(rem.remindDate);
    setAlarmTime(rem.remindTime);
    setAlarmSound(rem.soundEnabled);
    setShowAlarmForm(true);
    setShowContactForm(false);
    setShowWorkForm(false);
  };

  const handleSnoozeReminder = (id: string, minutes: number) => {
    const snoozeIso = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    onRemindersChange(
      reminders.map((r) =>
        r.id === id ? { ...r, status: 'active', snoozedUntil: snoozeIso } : r
      )
    );
  };

  const handleToggleReminderDone = (rem: CustomerReminder) => {
    const nextStatus = rem.status === 'active' ? 'done' : 'active';
    onRemindersChange(
      reminders.map((r) =>
        r.id === rem.id
          ? {
              ...r,
              status: nextStatus,
              snoozedUntil: undefined,
            }
          : r
      )
    );
  };

  const handleDeleteReminder = (id: string) => {
    onRemindersChange(reminders.filter((r) => r.id !== id));
    setConfirmDeleteReminderId(null);
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setNotifStatus(result);
    } catch {
      // Ignore permission errors in restricted iframes
    }
  };

  const handleCopyPhone = (key: string, phone: string) => {
    if (!phone) return;
    navigator.clipboard?.writeText(phone).catch(() => undefined);
    setCopiedPhoneKey(key);
    window.setTimeout(() => {
      setCopiedPhoneKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleExportCsv = () => {
    if (filteredContacts.length === 0) return;
    const headers = [
      'Customer Name',
      'Mobile Phone',
      'Alternate Phone',
      'Address',
      'Pending Work Count',
      'Pending Work Details',
      'Earliest Due Date',
      'Next Alarm Date',
      'Next Alarm Time',
      'Completed Work Count',
      'Unpaid Bill Balance (INR)',
    ];
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const rows = filteredContacts.map((c) => {
      const pendingSummary = c.pendingWorks
        .map(
          (w) =>
            `${w.title}${w.referenceNumber ? ` [${w.referenceNumber}]` : ''}${
              w.dueDate ? ` (Due ${w.dueDate})` : ''
            }`
        )
        .join(' | ');
      const nextAlarm = c.activeReminders[0];
      return [
        c.name,
        c.phone,
        c.altPhone,
        c.address,
        c.pendingWorks.length,
        pendingSummary,
        c.earliestDueDate || '',
        nextAlarm?.remindDate || '',
        nextAlarm?.remindTime || '',
        c.completedWorksCount,
        c.unpaidBalance.toFixed(2),
      ];
    });
    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charvi-csc-customers-pending-${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSelectAlarmCustomer = (key: string) => {
    const rec = mergedContacts.find((c) => c.key === key);
    if (!rec) return;
    setAlarmCustomerId(rec.savedContact?.id || '');
    setAlarmCustomerName(rec.name);
    setAlarmCustomerPhone(rec.phone);
    if (rec.pendingWorks.length > 0 && !alarmTitle.trim()) {
      const first = rec.pendingWorks[0];
      setAlarmWorkItemId(first.id);
      setAlarmTitle(
        `${first.title}${first.referenceNumber ? ` (Ref: ${first.referenceNumber})` : ''}`
      );
      if (first.dueDate) setAlarmDate(first.dueDate);
    }
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Customer & Alarm KPI Strip */}
      <section
        aria-label="Customer Contact & Reminder Summary"
        className="surface-3d rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Customer Contacts
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {summary.totalContacts}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {customers.length} saved · {unsavedContactsCount} from bills/work
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Customers w/ Pending Work
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {summary.customersWithPending}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {summary.totalPendingTasks} pending{' '}
            {summary.totalPendingTasks === 1 ? 'task' : 'tasks'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Alarms Due / Ringing
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              summary.dueAlarms > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {summary.dueAlarms}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {summary.dueAlarms > 0 ? 'Action needed now' : 'No overdue alarms'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Upcoming Alarms
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">
            {summary.upcomingAlarms}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Scheduled customer follow-ups
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <section className="surface-3d rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="surface-3d-inset inline-flex flex-wrap p-1 rounded-md">
            <button
              type="button"
              onClick={() => setActiveTab('contacts')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'contacts'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Contacts ({summary.totalContacts})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pending_only')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'pending_only'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Pending Work List ({summary.customersWithPending})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('alarms')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'alarms'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Reminder Alarms ({summary.dueAlarms + summary.upcomingAlarms})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {unsavedContactsCount > 0 && (
              <button
                type="button"
                onClick={handleSyncAllDetectedContacts}
                className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Save {unsavedContactsCount} Detected</span>
              </button>
            )}

            <button
              type="button"
              onClick={onPlayTestAlarm}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              title="Play alarm sound to test volume"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Test Alarm</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredContacts.length === 0}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetAlarmForm();
                setShowAlarmForm((prev) => !prev);
                setShowContactForm(false);
                setShowWorkForm(false);
              }}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BellPlus className="w-3.5 h-3.5" />
              <span>{showAlarmForm ? 'Close Alarm' : 'Set Alarm'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (showContactForm && editingContactId) {
                  resetContactForm();
                } else {
                  resetContactForm();
                  setShowContactForm((prev) => !prev);
                }
                setShowAlarmForm(false);
                setShowWorkForm(false);
              }}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showContactForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showContactForm ? 'Close' : 'Add Contact'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer name, phone, pending work, reference no, or address..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {notifStatus !== 'unsupported' && notifStatus !== 'granted' && (
            <button
              type="button"
              onClick={handleRequestNotifications}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enable Browser Alert Popups
            </button>
          )}
        </div>
      </section>

      {/* Add / Edit Customer Contact Form */}
      {showContactForm && (
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {editingContactId ? 'Edit Customer Contact' : 'Add New Customer Contact'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Save customer phone numbers, village/address details, and follow-up notes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetContactForm();
                setShowContactForm(false);
              }}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Close customer form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleSaveContactSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Alternate / Family Phone
              </label>
              <input
                type="tel"
                value={contactAltPhone}
                onChange={(e) => setContactAltPhone(e.target.value)}
                placeholder="Optional alternate number"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Village / Address
              </label>
              <input
                type="text"
                value={contactAddress}
                onChange={(e) => setContactAddress(e.target.value)}
                placeholder="Ward / Village / Mohalla"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Notes / Document Info
              </label>
              <input
                type="text"
                value={contactNotes}
                onChange={(e) => setContactNotes(e.target.value)}
                placeholder="e.g., Ration card holder, Aadhaar mobile link pending"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  resetContactForm();
                  setShowContactForm(false);
                }}
                className="btn-3d-secondary px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{editingContactId ? 'Update Contact' : 'Save Contact'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Quick Add Pending Work for Selected Customer */}
      {showWorkForm && (
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Add Pending Work for {workCustomerName || 'Customer'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Log pending work details, due date, and optionally schedule a reminder alarm automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowWorkForm(false)}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Close pending work form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {services.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                Quick service:
              </span>
              {services.slice(0, 6).map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => {
                    setWorkTitle(srv.name);
                    setWorkCategory(srv.category);
                    if (srv.defaultRate > 0) setWorkFee(String(srv.defaultRate));
                  }}
                  className="btn-3d-key px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {srv.name}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={handleAddWorkSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Pending Work Details *
              </label>
              <input
                type="text"
                required
                value={workTitle}
                onChange={(e) => setWorkTitle(e.target.value)}
                placeholder="e.g., Caste Certificate Application, PAN Print"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Reference / Token No.
              </label>
              <input
                type="text"
                value={workRef}
                onChange={(e) => setWorkRef(e.target.value)}
                placeholder="Ack / Application No."
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={workDueDate}
                onChange={(e) => setWorkDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={workCategory}
                onChange={(e) => setWorkCategory(e.target.value as ServiceCategory)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Quoted Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={workFee}
                onChange={(e) => setWorkFee(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Priority
              </label>
              <div className="surface-3d-inset grid grid-cols-2 p-1 rounded-md">
                <button
                  type="button"
                  onClick={() => setWorkPriority('normal')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                    workPriority === 'normal'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setWorkPriority('urgent')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                    workPriority === 'urgent'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Urgent
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Pending Notes
              </label>
              <input
                type="text"
                value={workNotes}
                onChange={(e) => setWorkNotes(e.target.value)}
                placeholder="Missing document / OTP note"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoSetAlarmOnWork}
                    onChange={(e) => setAlsoSetAlarmOnWork(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                  <span>Set reminder alarm on due date at</span>
                </label>
                {alsoSetAlarmOnWork && (
                  <input
                    type="time"
                    value={workAlarmTime}
                    onChange={(e) => setWorkAlarmTime(e.target.value)}
                    aria-label="Reminder alarm time"
                    className="px-2.5 py-1 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowWorkForm(false)}
                  className="btn-3d-secondary px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save Pending Work</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Set / Edit Reminder Alarm Form */}
      {showAlarmForm && (
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {editingReminderId ? 'Edit Reminder Alarm' : 'Set Customer Reminder Alarm'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Choose the reminder date, alarm time, and pending work note. An alert banner and sound chime will ring when due.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetAlarmForm();
                setShowAlarmForm(false);
              }}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Close alarm form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={handleSaveAlarmSubmit}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            {mergedContacts.length > 0 && !editingReminderId && (
              <div className="sm:col-span-2 lg:col-span-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Pick from Contact List (Optional)
                </label>
                <select
                  value=""
                  onChange={(e) => handleSelectAlarmCustomer(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">-- Select a customer to auto-fill --</option>
                  {mergedContacts.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                      {c.pendingWorks.length > 0
                        ? ` · ${c.pendingWorks.length} pending`
                        : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={alarmCustomerName}
                onChange={(e) => setAlarmCustomerName(e.target.value)}
                placeholder="Customer name"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                value={alarmCustomerPhone}
                onChange={(e) => setAlarmCustomerPhone(e.target.value)}
                placeholder="Phone number"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Reminder / Pending Work Details *
              </label>
              <input
                type="text"
                required
                value={alarmTitle}
                onChange={(e) => setAlarmTitle(e.target.value)}
                placeholder="e.g., Call for Ration Card KYC, Deliver PAN Card"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Alarm Date *
              </label>
              <input
                type="date"
                required
                value={alarmDate}
                onChange={(e) => setAlarmDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Alarm Time *
              </label>
              <input
                type="time"
                required
                value={alarmTime}
                onChange={(e) => setAlarmTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {/* Quick Time Presets & Sound Toggle */}
            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                  Quick time:
                </span>
                {[
                  { label: 'In 5 min', mins: 5 },
                  { label: 'In 30 min', mins: 30 },
                  { label: 'In 2 hours', mins: 120 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const next = getDefaultTimePlusMinutes(preset.mins);
                      setAlarmDate(next.date);
                      setAlarmTime(next.time);
                    }}
                    className="btn-3d-key px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const tomorrow = new Date();
                    tomorrow.setDate(tomorrow.getDate() + 1);
                    setAlarmDate(
                      `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(
                        2,
                        '0'
                      )}-${String(tomorrow.getDate()).padStart(2, '0')}`
                    );
                    setAlarmTime('10:00');
                  }}
                  className="btn-3d-key px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer whitespace-nowrap"
                >
                  Tomorrow 10 AM
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAlarmSound((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    alarmSound
                      ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {alarmSound ? (
                    <Bell className="w-3.5 h-3.5" />
                  ) : (
                    <BellOff className="w-3.5 h-3.5" />
                  )}
                  <span>{alarmSound ? 'Sound Chime On' : 'Silent Alert'}</span>
                </button>

                <button
                  type="submit"
                  className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer whitespace-nowrap"
                >
                  <AlarmClock className="w-3.5 h-3.5" />
                  <span>{editingReminderId ? 'Update Alarm' : 'Save Alarm'}</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {/* Main Content Area by Tab */}
      {activeTab === 'alarms' ? (
        <section className="surface-3d rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Customer Reminder Alarms
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Alarms alert you across every screen when their scheduled date and time arrives.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetAlarmForm();
                setShowAlarmForm(true);
              }}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white rounded-md cursor-pointer whitespace-nowrap"
            >
              <BellPlus className="w-3.5 h-3.5" />
              <span>New Alarm</span>
            </button>
          </div>

          {sortedReminders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No reminder alarms scheduled yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Schedule a date and time alarm for customer follow-ups, pending document calls, or delivery dates.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetAlarmForm();
                  setShowAlarmForm(true);
                }}
                className="btn-3d-primary mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
              >
                <BellPlus className="w-3.5 h-3.5" />
                <span>Create First Alarm</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {sortedReminders.map((rem) => {
                const isDue = isReminderDue(rem, nowDate);
                const isSnoozed =
                  rem.status === 'active' &&
                  Boolean(rem.snoozedUntil) &&
                  new Date(rem.snoozedUntil as string).getTime() > nowDate.getTime();
                const isDone = rem.status === 'done';

                return (
                  <div
                    key={rem.id}
                    className={`p-4 flex flex-wrap items-center justify-between gap-4 ${
                      isDue
                        ? 'bg-rose-50/60 dark:bg-rose-950/20'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/35'
                    } transition-colors`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span
                          className={`text-sm font-semibold ${
                            isDone
                              ? 'text-slate-500 dark:text-slate-400 line-through'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {rem.title}
                        </span>
                        {isDue && (
                          <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                            Ringing / Due Now
                          </span>
                        )}
                        {isSnoozed && (
                          <span className="text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                            Snoozed
                          </span>
                        )}
                        {isDone && (
                          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            Completed
                          </span>
                        )}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {rem.customerName}
                        </span>
                        {rem.customerPhone && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{rem.customerPhone}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatShortDate(rem.remindDate)} at {formatAlarmTime(rem.remindTime)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{rem.soundEnabled ? 'Sound On' : 'Silent'}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {rem.status === 'active' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSnoozeReminder(rem.id, 15)}
                            className="btn-3d-secondary px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                          >
                            Snooze 15m
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleReminderDone(rem)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-900/50 whitespace-nowrap cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Done</span>
                          </button>
                        </>
                      )}

                      {rem.status === 'done' && (
                        <button
                          type="button"
                          onClick={() => handleToggleReminderDone(rem)}
                          className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reactivate</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleEditReminder(rem)}
                        className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="Edit reminder"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteReminderId === rem.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteReminder(rem.id)}
                            className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteReminderId(null)}
                            className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReminderId(rem.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          aria-label="Delete reminder"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="surface-3d rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {activeTab === 'pending_only'
                  ? 'Customers with Pending Work & Dates'
                  : 'Customer Contact List & Pending Work Details'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                Showing {filteredContacts.length}{' '}
                {filteredContacts.length === 1 ? 'customer' : 'customers'}
              </p>
            </div>
          </div>

          {filteredContacts.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {activeTab === 'pending_only'
                  ? 'No customers have pending work right now'
                  : 'No customer contacts found'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Add a customer contact or create a bill/pending task and their contact record will appear here automatically.
              </p>
              <button
                type="button"
                onClick={() => {
                  resetContactForm();
                  setShowContactForm(true);
                }}
                className="btn-3d-primary mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Customer</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredContacts.map((rec) => {
                const isSaved = Boolean(rec.savedContact);
                const dueAlarmsCount = rec.activeReminders.filter((r) =>
                  isReminderDue(r, nowDate)
                ).length;

                return (
                  <div
                    key={rec.key}
                    className="p-5 hover:bg-slate-50/60 dark:hover:bg-slate-800/25 transition-colors space-y-3.5"
                  >
                    {/* Customer Header Row */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <h4 className="text-base font-semibold text-slate-900 dark:text-white">
                            {rec.name}
                          </h4>

                          {rec.pendingWorks.length > 0 && (
                            <span className="text-xs font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
                              {rec.pendingWorks.length} pending
                            </span>
                          )}

                          {dueAlarmsCount > 0 && (
                            <span className="text-xs font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                              {dueAlarmsCount} alarm due
                            </span>
                          )}

                          {!isSaved && (
                            <button
                              type="button"
                              onClick={() => handleSaveDetectedContact(rec)}
                              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                              + Save to Directory
                            </button>
                          )}
                        </div>

                        {/* Unboxed Contact & History Metadata */}
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {rec.phone ? (
                            <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
                              {rec.phone}
                            </span>
                          ) : (
                            <span>No phone number</span>
                          )}
                          {rec.altPhone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">Alt: {rec.altPhone}</span>
                            </>
                          )}
                          {rec.address && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{rec.address}</span>
                            </>
                          )}
                          {rec.completedWorksCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {rec.completedWorksCount} completed
                              </span>
                            </>
                          )}
                          {rec.invoiceCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {rec.invoiceCount} {rec.invoiceCount === 1 ? 'bill' : 'bills'}
                              </span>
                            </>
                          )}
                          {rec.unpaidBalance > 0.01 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums font-semibold text-rose-600 dark:text-rose-400">
                                Due {formatINR(rec.unpaidBalance)}
                              </span>
                            </>
                          )}
                        </div>

                        {rec.notes && (
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                            {rec.notes}
                          </p>
                        )}
                      </div>

                      {/* Contact Action Buttons */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {rec.phone && (
                          <>
                            <a
                              href={`tel:${rec.phone.replace(/\s+/g, '')}`}
                              className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>Call</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCopyPhone(rec.key, rec.phone)}
                              className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                            >
                              {copiedPhoneKey === rec.key ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {copiedPhoneKey === rec.key ? 'Copied' : 'Copy'}
                              </span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleOpenAddWorkForCustomer(rec)}
                          className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>+ Pending Work</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenSetAlarm(rec)}
                          className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <BellPlus className="w-3.5 h-3.5" />
                          <span>Set Alarm</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onCreateBillForCustomer(rec.name, rec.phone)}
                          className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap cursor-pointer"
                        >
                          <ReceiptText className="w-3.5 h-3.5" />
                          <span>Bill</span>
                        </button>

                        {rec.savedContact && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenEditContact(rec.savedContact as CustomerContact)
                              }
                              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label={`Edit ${rec.name}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            {confirmDeleteContactId === rec.savedContact.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteContact(
                                      (rec.savedContact as CustomerContact).id
                                    )
                                  }
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteContactId(null)}
                                  className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDeleteContactId(
                                    (rec.savedContact as CustomerContact).id
                                  )
                                }
                                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                aria-label={`Delete ${rec.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Customer's Work Pending Details List */}
                    {rec.pendingWorks.length > 0 && (
                      <div className="pl-3 sm:pl-4 border-t border-slate-200/80 dark:border-slate-800 pt-3 space-y-2">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          Work Pending Details
                        </div>
                        <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                          {rec.pendingWorks.map((w) => {
                            const isOverdue = Boolean(w.dueDate) && w.dueDate < todayStr;
                            const isToday = Boolean(w.dueDate) && w.dueDate === todayStr;
                            return (
                              <div
                                key={w.id}
                                className="py-2 flex flex-wrap items-center justify-between gap-3"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs">
                                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                                      {w.title}
                                    </span>
                                    {w.priority === 'urgent' && (
                                      <span className="font-semibold text-rose-600 dark:text-rose-400">
                                        Urgent
                                      </span>
                                    )}
                                    {w.dueDate && (
                                      <span
                                        className={`font-mono tabular-nums font-medium ${
                                          isOverdue
                                            ? 'text-rose-600 dark:text-rose-400'
                                            : isToday
                                            ? 'text-amber-700 dark:text-amber-400'
                                            : 'text-slate-500 dark:text-slate-400'
                                        }`}
                                      >
                                        {isOverdue ? 'Overdue · ' : isToday ? 'Due Today · ' : 'Due '}
                                        {formatShortDate(w.dueDate)}
                                      </span>
                                    )}
                                    {w.referenceNumber && (
                                      <span className="font-mono text-slate-500 dark:text-slate-400">
                                        · Ref: {w.referenceNumber}
                                      </span>
                                    )}
                                    {w.quotedAmount > 0 && (
                                      <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                                        · {formatINR(w.quotedAmount)}
                                      </span>
                                    )}
                                  </div>
                                  {w.notes && (
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                      {w.notes}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenSetAlarm(rec, w)}
                                    className="px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded cursor-pointer whitespace-nowrap"
                                  >
                                    + Alarm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMarkWorkDone(w.id)}
                                    className="px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded cursor-pointer whitespace-nowrap"
                                  >
                                    Mark Done
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onCreateBillForCustomer(rec.name, rec.phone, w)
                                    }
                                    className="px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap"
                                  >
                                    Bill
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Customer's Active Reminder Alarms */}
                    {rec.activeReminders.length > 0 && (
                      <div className="pl-3 sm:pl-4 border-t border-slate-200/80 dark:border-slate-800 pt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                          Active Alarms:
                        </span>
                        {rec.activeReminders.map((rem) => {
                          const isDue = isReminderDue(rem, nowDate);
                          return (
                            <span
                              key={rem.id}
                              className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200"
                            >
                              <AlarmClock
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isDue
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-blue-600 dark:text-blue-400'
                                }`}
                              />
                              <span className="font-mono tabular-nums">
                                {formatShortDate(rem.remindDate)} {formatAlarmTime(rem.remindTime)}
                              </span>
                              <span className="text-slate-500 dark:text-slate-400">
                                ({rem.title})
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleReminderDone(rem)}
                                className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                Done
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
