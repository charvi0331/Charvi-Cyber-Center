import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  Pencil,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CatalogService,
  ServiceCategory,
  WorkItem,
  WorkPriority,
  WorkerProfile,
  WorkStatus,
} from '../types/billing';
import { createId, formatDateTime, formatINR } from '../utils/billingStorage';

interface WorkTrackerProps {
  workItems: WorkItem[];
  onWorkItemsChange: (items: WorkItem[]) => void;
  services: CatalogService[];
  workers: WorkerProfile[];
  onCreateBillFromWork: (work: WorkItem) => void;
}

type WorkListViewMode = 'both' | 'pending' | 'completed';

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

export default function WorkTracker({
  workItems,
  onWorkItemsChange,
  services,
  workers,
  onCreateBillFromWork,
}: WorkTrackerProps) {
  const todayStr = getTodayDateString();

  const [viewMode, setViewMode] = useState<WorkListViewMode>('both');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | WorkPriority>('all');
  const [workerFilter, setWorkerFilter] = useState<string>('all');
  const [showForm, setShowForm] = useState<boolean>(() => workItems.length === 0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearCompleted, setConfirmClearCompleted] = useState(false);

  // Add / Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ServiceCategory>('CSC & Gov Services');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [assignedWorkerId, setAssignedWorkerId] = useState('');
  const [priority, setPriority] = useState<WorkPriority>('normal');
  const [dueDate, setDueDate] = useState<string>(() => getTodayDateString());
  const [quotedAmount, setQuotedAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [formStatus, setFormStatus] = useState<WorkStatus>('pending');

  const activeWorkers = useMemo(
    () => workers.filter((w) => w.active),
    [workers]
  );

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('CSC & Gov Services');
    setCustomerName('');
    setCustomerPhone('');
    setReferenceNumber('');
    setAssignedWorkerId('');
    setPriority('normal');
    setDueDate(getTodayDateString());
    setQuotedAmount('');
    setNotes('');
    setFormStatus('pending');
  };

  const handleApplyServicePreset = (service: CatalogService) => {
    setTitle(service.name);
    setCategory(service.category);
    setQuotedAmount(service.defaultRate > 0 ? String(service.defaultRate) : '');
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const selectedWorker = workers.find((w) => w.id === assignedWorkerId);
    const numericQuoted = Math.max(0, parseFloat(quotedAmount) || 0);
    const nowIso = new Date().toISOString();

    if (editingId) {
      onWorkItemsChange(
        workItems.map((item) => {
          if (item.id !== editingId) return item;
          const nextCompletedAt =
            formStatus === 'completed'
              ? item.completedAt || nowIso
              : undefined;
          return {
            ...item,
            title: title.trim(),
            category,
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            referenceNumber: referenceNumber.trim(),
            assignedWorkerId: selectedWorker?.id || '',
            assignedWorkerName: selectedWorker?.name || '',
            priority,
            dueDate: dueDate.trim(),
            quotedAmount: numericQuoted,
            notes: notes.trim(),
            status: formStatus,
            completedAt: nextCompletedAt,
          };
        })
      );
      resetForm();
      setShowForm(false);
    } else {
      const nextItem: WorkItem = {
        id: createId('work'),
        title: title.trim(),
        category,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        referenceNumber: referenceNumber.trim(),
        assignedWorkerId: selectedWorker?.id || '',
        assignedWorkerName: selectedWorker?.name || '',
        priority,
        dueDate: dueDate.trim(),
        quotedAmount: numericQuoted,
        notes: notes.trim(),
        status: formStatus,
        createdAt: nowIso,
        completedAt: formStatus === 'completed' ? nowIso : undefined,
      };
      onWorkItemsChange([nextItem, ...workItems]);
      resetForm();
    }
  };

  const handleStartEdit = (item: WorkItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setCustomerName(item.customerName);
    setCustomerPhone(item.customerPhone);
    setReferenceNumber(item.referenceNumber);
    setAssignedWorkerId(item.assignedWorkerId);
    setPriority(item.priority);
    setDueDate(item.dueDate);
    setQuotedAmount(item.quotedAmount > 0 ? String(item.quotedAmount) : '');
    setNotes(item.notes);
    setFormStatus(item.status);
    setShowForm(true);
  };

  const handleToggleStatus = (id: string, nextStatus: WorkStatus) => {
    const nowIso = new Date().toISOString();
    onWorkItemsChange(
      workItems.map((item) =>
        item.id === id
          ? {
              ...item,
              status: nextStatus,
              completedAt: nextStatus === 'completed' ? nowIso : undefined,
            }
          : item
      )
    );
  };

  const handleDelete = (id: string) => {
    onWorkItemsChange(workItems.filter((item) => item.id !== id));
    setConfirmDeleteId(null);
    if (editingId === id) {
      resetForm();
    }
  };

  const handleClearAllCompleted = () => {
    onWorkItemsChange(workItems.filter((item) => item.status !== 'completed'));
    setConfirmClearCompleted(false);
  };

  // Summary metrics
  const metrics = useMemo(() => {
    let pendingCount = 0;
    let urgentPendingCount = 0;
    let dueOrOverdueCount = 0;
    let completedCount = 0;
    let completedTodayCount = 0;
    let pendingQuotedTotal = 0;
    let completedQuotedTotal = 0;

    for (const item of workItems) {
      if (item.status === 'pending') {
        pendingCount += 1;
        pendingQuotedTotal += item.quotedAmount || 0;
        if (item.priority === 'urgent') urgentPendingCount += 1;
        if (item.dueDate && item.dueDate <= todayStr) {
          dueOrOverdueCount += 1;
        }
      } else {
        completedCount += 1;
        completedQuotedTotal += item.quotedAmount || 0;
        if (item.completedAt && item.completedAt.slice(0, 10) === todayStr) {
          completedTodayCount += 1;
        }
      }
    }

    return {
      pendingCount,
      urgentPendingCount,
      dueOrOverdueCount,
      completedCount,
      completedTodayCount,
      pendingQuotedTotal,
      completedQuotedTotal,
    };
  }, [workItems, todayStr]);

  // Filtered Pending & Completed lists
  const { pendingList, completedList } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchesFilters = (item: WorkItem) => {
      if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
      if (workerFilter !== 'all') {
        if (workerFilter === '__unassigned__') {
          if (item.assignedWorkerId) return false;
        } else if (item.assignedWorkerId !== workerFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.customerPhone.toLowerCase().includes(q) ||
        item.referenceNumber.toLowerCase().includes(q) ||
        item.assignedWorkerName.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    };

    const pending = workItems
      .filter((item) => item.status === 'pending' && matchesFilters(item))
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority === 'urgent' ? -1 : 1;
        if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
          return a.dueDate.localeCompare(b.dueDate);
        }
        if (a.dueDate && !b.dueDate) return -1;
        if (!a.dueDate && b.dueDate) return 1;
        return b.createdAt.localeCompare(a.createdAt);
      });

    const completed = workItems
      .filter((item) => item.status === 'completed' && matchesFilters(item))
      .sort((a, b) =>
        (b.completedAt || b.createdAt).localeCompare(a.completedAt || a.createdAt)
      );

    return { pendingList: pending, completedList: completed };
  }, [workItems, searchQuery, priorityFilter, workerFilter]);

  const handleExportCsv = () => {
    const allFiltered = [...pendingList, ...completedList];
    if (allFiltered.length === 0) return;
    const headers = [
      'Status',
      'Work Title',
      'Category',
      'Priority',
      'Customer Name',
      'Phone',
      'Reference No',
      'Assigned Worker',
      'Due Date',
      'Quoted Fee (INR)',
      'Notes',
      'Created At',
      'Completed At',
    ];
    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const rows = allFiltered.map((w) => [
      w.status === 'completed' ? 'Completed' : 'Pending',
      w.title,
      w.category,
      w.priority === 'urgent' ? 'Urgent' : 'Normal',
      w.customerName,
      w.customerPhone,
      w.referenceNumber,
      w.assignedWorkerName || 'Unassigned',
      w.dueDate || '',
      w.quotedAmount ? w.quotedAmount.toFixed(2) : '0.00',
      w.notes,
      w.createdAt,
      w.completedAt || '',
    ]);
    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charvi-csc-work-list-${todayStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderWorkCard = (item: WorkItem) => {
    const isPending = item.status === 'pending';
    const isOverdue = isPending && Boolean(item.dueDate) && item.dueDate < todayStr;
    const isDueToday = isPending && Boolean(item.dueDate) && item.dueDate === todayStr;

    return (
      <div
        key={item.id}
        className="p-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() =>
                handleToggleStatus(item.id, isPending ? 'completed' : 'pending')
              }
              title={isPending ? 'Mark work as completed' : 'Move back to pending'}
              aria-label={
                isPending
                  ? `Mark ${item.title} as completed`
                  : `Reopen ${item.title} to pending`
              }
              className={`mt-0.5 shrink-0 w-6 h-6 rounded-md flex items-center justify-center border transition-colors cursor-pointer ${
                isPending
                  ? 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-400 hover:border-emerald-600 hover:text-emerald-600 dark:hover:border-emerald-400 dark:hover:text-emerald-400'
                  : 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h4
                  className={`text-sm font-semibold break-words ${
                    isPending
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 line-through decoration-slate-400/70'
                  }`}
                >
                  {item.title}
                </h4>

                {isPending && item.priority === 'urgent' && (
                  <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                    Urgent
                  </span>
                )}

                {isOverdue && (
                  <span className="text-[11px] font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                    Overdue · {formatShortDate(item.dueDate)}
                  </span>
                )}

                {isDueToday && (
                  <span className="text-[11px] font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400 whitespace-nowrap">
                    Due Today
                  </span>
                )}
              </div>

              {/* Clean unboxed metadata row */}
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                <span>{item.customerName || 'Walk-in Customer'}</span>
                {item.customerPhone && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.customerPhone}</span>
                  </>
                )}
                {item.referenceNumber && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      Ref: {item.referenceNumber}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{item.category}</span>
                {item.assignedWorkerName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Assigned: {item.assignedWorkerName}</span>
                  </>
                )}
                {isPending && item.dueDate && !isOverdue && !isDueToday && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Due {formatShortDate(item.dueDate)}
                    </span>
                  </>
                )}
                {!isPending && item.completedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      Done {formatDateTime(item.completedAt)}
                    </span>
                  </>
                )}
              </div>

              {item.notes && (
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.notes}
                </p>
              )}
            </div>
          </div>

          {item.quotedAmount > 0 && (
            <div className="shrink-0 text-right font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white">
              {formatINR(item.quotedAmount)}
            </div>
          )}
        </div>

        {/* Action row */}
        <div className="mt-3 pl-9 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isPending ? (
              <button
                type="button"
                onClick={() => handleToggleStatus(item.id, 'completed')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 rounded-md hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Completed</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleToggleStatus(item.id, 'pending')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-md hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Move to Pending</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onCreateBillFromWork(item)}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ReceiptText className="w-3.5 h-3.5" />
              <span>Create Bill</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStartEdit(item)}
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Edit work item"
              aria-label={`Edit ${item.title}`}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            {confirmDeleteId === item.id ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="px-2 py-1 text-[11px] font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer whitespace-nowrap"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(item.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Delete work item"
                aria-label={`Delete ${item.title}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Work KPI Strip */}
      <section
        aria-label="Work Queue Summary"
        className="surface-3d rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Pending Work
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {metrics.pendingCount}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {metrics.urgentPendingCount} urgent
            {metrics.pendingQuotedTotal > 0 && ` · ${formatINR(metrics.pendingQuotedTotal)}`}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Due Today / Overdue
          </div>
          <div
            className={`mt-1.5 text-2xl font-bold font-mono tabular-nums ${
              metrics.dueOrOverdueCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {metrics.dueOrOverdueCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Needs attention first
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed Today
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {metrics.completedTodayCount}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Finished on {formatShortDate(todayStr)}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Completed Total
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {metrics.completedCount}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {metrics.completedQuotedTotal > 0
              ? `Value ${formatINR(metrics.completedQuotedTotal)}`
              : 'All completed jobs'}
          </div>
        </div>
      </section>

      {/* Toolbar: View Switcher, Search, Filters, Add Work */}
      <section className="surface-3d rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="surface-3d-inset inline-flex p-1 rounded-md">
            {(
              [
                { id: 'both', label: 'Both Lists' },
                { id: 'pending', label: `Pending (${metrics.pendingCount})` },
                { id: 'completed', label: `Completed (${metrics.completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={pendingList.length === 0 && completedList.length === 0}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (showForm && editingId) {
                  resetForm();
                } else {
                  setShowForm((prev) => !prev);
                }
              }}
              className="btn-3d-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{showForm ? 'Close Form' : 'Add Work'}</span>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="relative md:col-span-6">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search work, customer name, phone, reference no..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as 'all' | WorkPriority)
              }
              aria-label="Filter by priority"
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent Only</option>
              <option value="normal">Normal Only</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={workerFilter}
              onChange={(e) => setWorkerFilter(e.target.value)}
              aria-label="Filter by assigned worker"
              className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">All Staff / Unassigned</option>
              <option value="__unassigned__">Unassigned Only</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Add / Edit Work Form */}
      {showForm && (
        <section className="surface-3d rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {editingId ? 'Edit Work Item' : 'Add Customer Work / Task'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Track pending CSC forms, print jobs, certificates, or follow-up work until delivery.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Quick Service Presets */}
          {services.length > 0 && !editingId && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
                Quick fill:
              </span>
              {services.slice(0, 7).map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => handleApplyServicePreset(srv)}
                  className="btn-3d-key px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {srv.name}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Work / Service Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., PAN Card Correction, Income Certificate"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategory)}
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
                Status
              </label>
              <select
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as WorkStatus)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="pending">Pending Work</option>
                <option value="completed">Completed Work</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Customer Name
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer full name"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Reference / App No.
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="Ack / Token / Ref No."
                className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Assigned Worker
              </label>
              <select
                value={assignedWorkerId}
                onChange={(e) => setAssignedWorkerId(e.target.value)}
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Unassigned</option>
                {activeWorkers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.role})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Quoted Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={quotedAmount}
                onChange={(e) => setQuotedAmount(e.target.value)}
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
                  onClick={() => setPriority('normal')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                    priority === 'normal'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Normal
                </button>
                <button
                  type="button"
                  onClick={() => setPriority('urgent')}
                  className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                    priority === 'urgent'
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
                Notes / Pending Docs
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Aadhaar OTP pending, Photo received"
                className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetForm}
                className="btn-3d-secondary px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
              >
                Reset
              </button>
              <button
                type="submit"
                className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{editingId ? 'Save Changes' : 'Add to Work List'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Pending & Completed Work Lists */}
      <div
        className={`grid grid-cols-1 gap-6 ${
          viewMode === 'both' ? 'xl:grid-cols-2 items-start' : ''
        }`}
      >
        {(viewMode === 'both' || viewMode === 'pending') && (
          <section className="surface-3d rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <ClipboardList className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    Pending Work List
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {pendingList.length} {pendingList.length === 1 ? 'task' : 'tasks'} pending
                  </p>
                </div>
              </div>
              {!showForm && (
                <button
                  type="button"
                  onClick={() => {
                    setFormStatus('pending');
                    setShowForm(true);
                  }}
                  className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Pending</span>
                </button>
              )}
            </div>

            {pendingList.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  No pending work right now
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Add customer applications, print orders, or pending tasks to track them here.
                </p>
                {!showForm && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormStatus('pending');
                      setShowForm(true);
                    }}
                    className="btn-3d-primary mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Pending Work</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {pendingList.map(renderWorkCard)}
              </div>
            )}
          </section>
        )}

        {(viewMode === 'both' || viewMode === 'completed') && (
          <section className="surface-3d rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    Completed Work List
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {completedList.length} {completedList.length === 1 ? 'task' : 'tasks'} completed
                  </p>
                </div>
              </div>

              {completedList.length > 0 && (
                <div>
                  {confirmClearCompleted ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleClearAllCompleted}
                        className="px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer whitespace-nowrap"
                      >
                        Clear All
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearCompleted(false)}
                        className="px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded cursor-pointer whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearCompleted(true)}
                      className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 whitespace-nowrap cursor-pointer"
                    >
                      Clear Completed
                    </button>
                  )}
                </div>
              )}
            </div>

            {completedList.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  No completed work yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tasks marked as done from the Pending Work List appear here for reference and billing.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {completedList.map(renderWorkCard)}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
