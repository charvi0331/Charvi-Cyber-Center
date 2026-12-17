import { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  CheckCheck,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  AttendanceEntry,
  AttendanceMap,
  AttendanceStatus,
  ExpenseEntry,
  ExpensePaymentMode,
  SalarySlipRecord,
  ShopProfile,
  WorkerProfile,
} from '../types/billing';
import {
  calculateMonthlySalary,
  createId,
  formatINR,
  getDaysInMonth,
} from '../utils/billingStorage';
import SalarySlipPreview from './SalarySlipPreview';

interface WorkerAttendanceSalaryProps {
  profile: ShopProfile;
  workers: WorkerProfile[];
  onWorkersChange: (workers: WorkerProfile[]) => void;
  attendance: AttendanceMap;
  onAttendanceChange: (map: AttendanceMap) => void;
  salarySlips: Record<string, SalarySlipRecord>;
  onSalarySlipsChange: (slips: Record<string, SalarySlipRecord>) => void;
  onLogSalaryExpense: (entry: ExpenseEntry) => void;
}

type StaffTab = 'attendance' | 'salary' | 'directory';

const ATTENDANCE_OPTIONS: Array<{
  status: AttendanceStatus;
  short: string;
  label: string;
  activeClass: string;
  cellClass: string;
}> = [
  {
    status: 'present',
    short: 'P',
    label: 'Present',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
    cellClass:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800',
  },
  {
    status: 'half',
    short: 'H',
    label: 'Half Day',
    activeClass: 'bg-amber-600 text-white border-amber-600',
    cellClass:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800',
  },
  {
    status: 'absent',
    short: 'A',
    label: 'Absent',
    activeClass: 'bg-red-700 text-white border-red-700',
    cellClass:
      'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border-red-300 dark:border-red-800',
  },
  {
    status: 'paid_leave',
    short: 'L',
    label: 'Paid Leave',
    activeClass: 'bg-blue-700 text-white border-blue-700',
    cellClass:
      'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-800',
  },
  {
    status: 'holiday',
    short: 'W',
    label: 'Week Off / Holiday',
    activeClass: 'bg-slate-700 text-white border-slate-700',
    cellClass:
      'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600',
  },
];

const CYCLE_ORDER: Array<AttendanceStatus | null> = [
  'present',
  'half',
  'absent',
  'paid_leave',
  'holiday',
  null,
];

function getTodayDateString(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getCurrentMonthKey(): string {
  return getTodayDateString().slice(0, 7);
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

export default function WorkerAttendanceSalary({
  profile,
  workers,
  onWorkersChange,
  attendance,
  onAttendanceChange,
  salarySlips,
  onSalarySlipsChange,
  onLogSalaryExpense,
}: WorkerAttendanceSalaryProps) {
  const todayStr = getTodayDateString();
  const [activeTab, setActiveTab] = useState<StaffTab>(
    workers.length === 0 ? 'directory' : 'attendance'
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [rollCallDate, setRollCallDate] = useState<string>(todayStr);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(
    () => workers[0]?.id || ''
  );
  const [confirmDeleteWorkerId, setConfirmDeleteWorkerId] = useState<string | null>(
    null
  );
  const [expenseFeedback, setExpenseFeedback] = useState<string | null>(null);

  // Worker Directory Form State
  const [editingWorkerId, setEditingWorkerId] = useState<string | null>(null);
  const [empCode, setEmpCode] = useState(() => `EMP-${String(workers.length + 1).padStart(2, '0')}`);
  const [name, setName] = useState('');
  const [role, setRole] = useState('CSC Operator');
  const [phone, setPhone] = useState('');
  const [joiningDate, setJoiningDate] = useState(todayStr);
  const [monthlySalary, setMonthlySalary] = useState('12000');
  const [workingDays, setWorkingDays] = useState('26');
  const [overtimeRate, setOvertimeRate] = useState('0');

  useEffect(() => {
    if (workers.length > 0 && !workers.some((w) => w.id === selectedWorkerId)) {
      setSelectedWorkerId(workers[0].id);
    }
  }, [workers, selectedWorkerId]);

  useEffect(() => {
    if (!expenseFeedback) return;
    const t = window.setTimeout(() => setExpenseFeedback(null), 3500);
    return () => window.clearTimeout(t);
  }, [expenseFeedback]);

  const activeWorkers = useMemo(
    () => workers.filter((w) => w.active),
    [workers]
  );

  const selectedWorker = useMemo(
    () => workers.find((w) => w.id === selectedWorkerId) || workers[0] || null,
    [workers, selectedWorkerId]
  );

  const daysInSelectedMonth = useMemo(
    () => getDaysInMonth(selectedMonth),
    [selectedMonth]
  );

  // Summary KPIs
  const kpiStats = useMemo(() => {
    let todayPresent = 0;
    let todayHalf = 0;
    let todayAbsent = 0;
    for (const w of activeWorkers) {
      const entry = attendance[`${w.id}|${todayStr}`];
      if (!entry) continue;
      if (entry.status === 'present') todayPresent += 1;
      else if (entry.status === 'half') todayHalf += 1;
      else if (entry.status === 'absent') todayAbsent += 1;
    }

    let estimatedPayroll = 0;
    let paidThisMonth = 0;
    for (const w of workers) {
      const slipKey = `${w.id}|${selectedMonth}`;
      const slip = salarySlips[slipKey];
      const calc = calculateMonthlySalary(w, selectedMonth, attendance, slip);
      estimatedPayroll += calc.netPayable;
      if (slip?.paymentStatus === 'Paid') {
        paidThisMonth += calc.netPayable;
      }
    }

    return {
      activeCount: activeWorkers.length,
      totalCount: workers.length,
      todayPresent,
      todayHalf,
      todayAbsent,
      estimatedPayroll,
      paidThisMonth,
    };
  }, [activeWorkers, workers, attendance, todayStr, selectedMonth, salarySlips]);

  // Worker Form Handlers
  const resetWorkerForm = (nextCount = workers.length) => {
    setEditingWorkerId(null);
    setEmpCode(`EMP-${String(nextCount + 1).padStart(2, '0')}`);
    setName('');
    setRole('CSC Operator');
    setPhone('');
    setJoiningDate(todayStr);
    setMonthlySalary('12000');
    setWorkingDays('26');
    setOvertimeRate('0');
  };

  const handleSaveWorker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const salaryNum = Math.max(0, parseFloat(monthlySalary) || 0);
    const workDaysNum = Math.max(1, Math.min(31, parseInt(workingDays, 10) || 26));
    const otRateNum = Math.max(0, parseFloat(overtimeRate) || 0);

    if (editingWorkerId) {
      const updated = workers.map((w) =>
        w.id === editingWorkerId
          ? {
              ...w,
              employeeCode: empCode.trim() || w.employeeCode,
              name: name.trim(),
              role: role.trim() || 'Staff',
              phone: phone.trim(),
              joiningDate: joiningDate || todayStr,
              monthlySalary: salaryNum,
              standardWorkingDays: workDaysNum,
              overtimeHourlyRate: otRateNum,
            }
          : w
      );
      onWorkersChange(updated);
      resetWorkerForm(updated.length);
    } else {
      const newWorker: WorkerProfile = {
        id: createId('wrk'),
        employeeCode:
          empCode.trim() || `EMP-${String(workers.length + 1).padStart(2, '0')}`,
        name: name.trim(),
        role: role.trim() || 'Staff',
        phone: phone.trim(),
        joiningDate: joiningDate || todayStr,
        monthlySalary: salaryNum,
        standardWorkingDays: workDaysNum,
        overtimeHourlyRate: otRateNum,
        active: true,
        createdAt: new Date().toISOString(),
      };
      const updated = [...workers, newWorker];
      onWorkersChange(updated);
      if (!selectedWorkerId) setSelectedWorkerId(newWorker.id);
      resetWorkerForm(updated.length);
    }
  };

  const handleEditWorkerStart = (w: WorkerProfile) => {
    setEditingWorkerId(w.id);
    setEmpCode(w.employeeCode);
    setName(w.name);
    setRole(w.role);
    setPhone(w.phone);
    setJoiningDate(w.joiningDate);
    setMonthlySalary(String(w.monthlySalary));
    setWorkingDays(String(w.standardWorkingDays));
    setOvertimeRate(String(w.overtimeHourlyRate));
  };

  const handleToggleWorkerActive = (id: string) => {
    onWorkersChange(
      workers.map((w) => (w.id === id ? { ...w, active: !w.active } : w))
    );
  };

  const handleDeleteWorker = (id: string) => {
    onWorkersChange(workers.filter((w) => w.id !== id));
    setConfirmDeleteWorkerId(null);
  };

  // Attendance Handlers
  const setDayAttendance = (
    workerId: string,
    dateStr: string,
    status: AttendanceStatus | null,
    overtimeHours?: number
  ) => {
    const key = `${workerId}|${dateStr}`;
    const next = { ...attendance };
    if (status === null) {
      delete next[key];
    } else {
      const existing = next[key];
      next[key] = {
        status,
        overtimeHours:
          overtimeHours !== undefined
            ? Math.max(0, overtimeHours)
            : existing?.overtimeHours || 0,
      };
    }
    onAttendanceChange(next);
  };

  const handleCycleDayCell = (workerId: string, dateStr: string) => {
    const current = attendance[`${workerId}|${dateStr}`]?.status || null;
    const idx = CYCLE_ORDER.indexOf(current);
    const nextStatus = CYCLE_ORDER[(idx + 1) % CYCLE_ORDER.length];
    setDayAttendance(workerId, dateStr, nextStatus);
  };

  const handleMarkAllPresent = () => {
    const next = { ...attendance };
    for (const w of activeWorkers) {
      const key = `${w.id}|${rollCallDate}`;
      next[key] = {
        status: 'present',
        overtimeHours: next[key]?.overtimeHours || 0,
      };
    }
    onAttendanceChange(next);
  };

  // Salary Slip State & Helpers
  const activeSlipKey = selectedWorker
    ? `${selectedWorker.id}|${selectedMonth}`
    : '';

  const currentSlip: SalarySlipRecord | null = useMemo(() => {
    if (!selectedWorker) return null;
    const existing = salarySlips[activeSlipKey];
    const ym = selectedMonth.replace('-', '');
    const defaultSlipNo = `SLIP-${ym}-${selectedWorker.employeeCode.replace(/[^A-Z0-9]/gi, '')}`;
    return (
      existing || {
        id: activeSlipKey,
        workerId: selectedWorker.id,
        monthKey: selectedMonth,
        slipNumber: defaultSlipNo,
        bonus: 0,
        advanceDeduction: 0,
        otherDeduction: 0,
        paymentMode: 'Cash',
        paymentStatus: 'Unpaid',
        paidDate: todayStr,
        paymentRef: '',
        remarks: '',
        updatedAt: new Date().toISOString(),
      }
    );
  }, [selectedWorker, salarySlips, activeSlipKey, selectedMonth, todayStr]);

  const currentBreakdown = useMemo(() => {
    if (!selectedWorker || !currentSlip) return null;
    return calculateMonthlySalary(
      selectedWorker,
      selectedMonth,
      attendance,
      currentSlip
    );
  }, [selectedWorker, selectedMonth, attendance, currentSlip]);

  const updateCurrentSlip = (patch: Partial<SalarySlipRecord>) => {
    if (!currentSlip || !activeSlipKey) return;
    onSalarySlipsChange({
      ...salarySlips,
      [activeSlipKey]: {
        ...currentSlip,
        ...patch,
        updatedAt: new Date().toISOString(),
      },
    });
  };

  const handleRecordSalaryToExpense = () => {
    if (!selectedWorker || !currentSlip || !currentBreakdown) return;
    if (currentBreakdown.netPayable <= 0) return;

    const expenseId = createId('exp');
    const expenseEntry: ExpenseEntry = {
      id: expenseId,
      title: `Salary: ${selectedWorker.name} (${formatMonthLabel(selectedMonth)})`,
      category: 'Staff & Maintenance',
      amount: currentBreakdown.netPayable,
      date: currentSlip.paidDate || todayStr,
      paymentMode: currentSlip.paymentMode,
      referenceNote: currentSlip.paymentRef || currentSlip.slipNumber,
      isMonthlyFixed: false,
      createdAt: new Date().toISOString(),
    };

    onLogSalaryExpense(expenseEntry);
    updateCurrentSlip({
      paymentStatus: 'Paid',
      paidDate: currentSlip.paidDate || todayStr,
      expenseLoggedId: expenseId,
    });
    setExpenseFeedback(`Logged ${formatINR(currentBreakdown.netPayable)} to Shop Expenses`);
  };

  const handleExportAttendanceCsv = () => {
    if (workers.length === 0) return;
    const days = Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1);
    const headers = [
      'Employee Code',
      'Worker Name',
      'Role',
      ...days.map((d) => `${selectedMonth}-${String(d).padStart(2, '0')}`),
      'Present',
      'Half Day',
      'Paid Leave',
      'Holiday',
      'Absent',
      'Payable Days',
      'Overtime Hours',
      'Estimated Net Salary (INR)',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = workers.map((w) => {
      const slip = salarySlips[`${w.id}|${selectedMonth}`];
      const b = calculateMonthlySalary(w, selectedMonth, attendance, slip);
      const dayCells = days.map((d) => {
        const dateStr = `${selectedMonth}-${String(d).padStart(2, '0')}`;
        const entry: AttendanceEntry | undefined = attendance[`${w.id}|${dateStr}`];
        if (!entry) return '-';
        const opt = ATTENDANCE_OPTIONS.find((o) => o.status === entry.status);
        return opt ? opt.short : '-';
      });
      return [
        w.employeeCode,
        w.name,
        w.role,
        ...dayCells,
        b.presentDays,
        b.halfDays,
        b.paidLeaveDays,
        b.holidayDays,
        b.absentDays,
        b.payableDays,
        b.overtimeHours,
        b.netPayable.toFixed(2),
      ];
    });

    const csv = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `charvi-csc-attendance-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 4-Column Staff & Payroll KPI Strip */}
      <section
        aria-label="Staff and Payroll Summary"
        className="surface-3d rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-700/80 no-print"
      >
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active Workers
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {kpiStats.activeCount}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {kpiStats.totalCount} total in directory
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Today's Attendance
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {kpiStats.todayPresent}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
              {' '}
              / {kpiStats.activeCount}
            </span>
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Half {kpiStats.todayHalf} · Absent {kpiStats.todayAbsent}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Payroll ({formatMonthLabel(selectedMonth)})
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-slate-950 dark:text-white">
            {formatINR(kpiStats.estimatedPayroll)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            Pro-rata on marked days
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Salaries Paid ({formatMonthLabel(selectedMonth)})
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-blue-700 dark:text-blue-400">
            {formatINR(kpiStats.paidThisMonth)}
          </div>
          <div className="mt-1 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Pending {formatINR(Math.max(0, kpiStats.estimatedPayroll - kpiStats.paidThisMonth))}
          </div>
        </div>
      </section>

      {/* Navigation Tabs + Month Picker Bar */}
      <section className="surface-3d rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="surface-3d-inset inline-flex flex-wrap p-1 rounded-md gap-1">
          {(
            [
              { id: 'attendance', label: 'Attendance Register', icon: CalendarCheck2 },
              { id: 'salary', label: 'Salary Slip', icon: FileSpreadsheet },
              { id: 'directory', label: 'Staff Directory', icon: Users },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Payroll Month:
          </label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthKey())}
            aria-label="Select payroll month"
            className="px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </section>

      {/* TAB 1: ATTENDANCE REGISTER */}
      {activeTab === 'attendance' && (
        <div className="space-y-6 no-print">
          {workers.length === 0 ? (
            <section className="surface-3d rounded-xl py-14 px-6 text-center">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                No workers added yet
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Add your cyber cafe or CSC Kendra staff in the Staff Directory to start marking daily attendance and generating salary slips.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('directory')}
                className="btn-3d-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add First Worker</span>
              </button>
            </section>
          ) : (
            <>
              {/* Daily Roll Call Card */}
              <section className="surface-3d rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-700/80">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Daily Roll Call
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Mark attendance and overtime hours for any date.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="date"
                      value={rollCallDate}
                      onChange={(e) => setRollCallDate(e.target.value || todayStr)}
                      aria-label="Attendance date"
                      className="px-3 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <button
                      type="button"
                      disabled={activeWorkers.length === 0}
                      onClick={handleMarkAllPresent}
                      className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 rounded-md disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark All Present</span>
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
                  {activeWorkers.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                      All workers are marked inactive. Activate a worker in Staff Directory.
                    </p>
                  ) : (
                    activeWorkers.map((w) => {
                      const entry = attendance[`${w.id}|${rollCallDate}`];
                      return (
                        <div
                          key={w.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-[180px]">
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">
                              {w.name}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {w.employeeCode} · {w.role}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {ATTENDANCE_OPTIONS.map((opt) => {
                                const isSelected = entry?.status === opt.status;
                                return (
                                  <button
                                    key={opt.status}
                                    type="button"
                                    onClick={() =>
                                      setDayAttendance(
                                        w.id,
                                        rollCallDate,
                                        isSelected ? null : opt.status
                                      )
                                    }
                                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                      isSelected
                                        ? opt.activeClass
                                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700">
                              <label className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                OT (hrs):
                              </label>
                              <input
                                type="number"
                                min={0}
                                max={16}
                                step="0.5"
                                value={entry?.overtimeHours ?? 0}
                                onChange={(e) => {
                                  const hrs = Math.max(0, parseFloat(e.target.value) || 0);
                                  setDayAttendance(
                                    w.id,
                                    rollCallDate,
                                    entry?.status || 'present',
                                    hrs
                                  );
                                }}
                                aria-label={`Overtime hours for ${w.name}`}
                                className="w-16 px-2 py-1 text-right text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Monthly Calendar Grid */}
              <section className="surface-3d rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatMonthLabel(selectedMonth)} · Attendance Sheet
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Click any day cell to cycle: Present (P) · Half (H) · Absent (A) · Leave (L) · Off (W)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportAttendanceCsv}
                    className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Sheet CSV</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300">
                        <th className="py-2 px-3 text-left font-semibold sticky left-0 bg-slate-50 dark:bg-slate-900 z-10 min-w-[140px]">
                          Worker
                        </th>
                        {Array.from({ length: daysInSelectedMonth }, (_, i) => i + 1).map(
                          (day) => (
                            <th
                              key={day}
                              className="py-2 px-1 text-center font-mono tabular-nums font-medium min-w-[28px]"
                            >
                              {day}
                            </th>
                          )
                        )}
                        <th className="py-2 px-2 text-right font-semibold">Pay Days</th>
                        <th className="py-2 px-3 text-right font-semibold">Net Est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {workers.map((w) => {
                        const slip = salarySlips[`${w.id}|${selectedMonth}`];
                        const b = calculateMonthlySalary(
                          w,
                          selectedMonth,
                          attendance,
                          slip
                        );
                        return (
                          <tr
                            key={w.id}
                            className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="py-2 px-3 sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-100 dark:border-slate-800">
                              <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[130px]">
                                {w.name}
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                                {w.employeeCode}
                              </div>
                            </td>
                            {Array.from(
                              { length: daysInSelectedMonth },
                              (_, i) => i + 1
                            ).map((day) => {
                              const dateStr = `${selectedMonth}-${String(day).padStart(
                                2,
                                '0'
                              )}`;
                              const entry = attendance[`${w.id}|${dateStr}`];
                              const opt = entry
                                ? ATTENDANCE_OPTIONS.find(
                                    (o) => o.status === entry.status
                                  )
                                : undefined;
                              return (
                                <td key={day} className="p-0.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleCycleDayCell(w.id, dateStr)}
                                    title={`${w.name} · ${dateStr} (${
                                      opt ? opt.label : 'Unmarked'
                                    })`}
                                    className={`w-6 h-6 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                                      opt
                                        ? opt.cellClass
                                        : 'border-slate-200/70 dark:border-slate-800 text-slate-400 dark:text-slate-600 hover:border-slate-400 dark:hover:border-slate-600'
                                    }`}
                                  >
                                    {opt ? opt.short : '·'}
                                  </button>
                                </td>
                              );
                            })}
                            <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                              {b.payableDays} / {b.workingDaysBasis}
                            </td>
                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedWorkerId(w.id);
                                  setActiveTab('salary');
                                }}
                                className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                              >
                                {formatINR(b.netPayable)}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* TAB 2: SALARY SLIP & PAYROLL */}
      {activeTab === 'salary' && (
        <div className="space-y-6">
          {!selectedWorker || !currentSlip || !currentBreakdown ? (
            <section className="surface-3d rounded-xl py-14 px-6 text-center no-print">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Add a worker to generate salary slips
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Add staff details first to compute attendance-based salaries and print official salary slips.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('directory')}
                className="btn-3d-primary mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Go to Staff Directory</span>
              </button>
            </section>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Left Column: Slip Controls & Payroll Adjustments */}
              <div className="xl:col-span-5 space-y-5 no-print">
                <section className="surface-3d rounded-xl p-5 space-y-4">
                  <div className="border-b border-slate-200 dark:border-slate-700/80 pb-3 flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                        Salary Calculation & Slip Details
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Auto-calculated from {formatMonthLabel(selectedMonth)} attendance
                      </p>
                    </div>
                  </div>

                  {/* Worker Selector */}
                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Select Worker
                    </label>
                    <select
                      value={selectedWorker.id}
                      onChange={(e) => setSelectedWorkerId(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {workers.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.employeeCode}) — {formatINR(w.monthlySalary)}/mo
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentBreakdown.payableDays === 0 && (
                    <div className="px-3 py-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-md text-xs text-amber-900 dark:text-amber-300 flex items-center justify-between gap-2">
                      <span>
                        No attendance marked for {selectedWorker.name} in{' '}
                        {formatMonthLabel(selectedMonth)} yet.
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('attendance')}
                        className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Mark Attendance
                      </button>
                    </div>
                  )}

                  {/* Computed Summary Box */}
                  <div className="surface-3d-inset rounded-lg p-3.5 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">
                        Payable Days ({currentBreakdown.presentDays}P + {currentBreakdown.halfDays}H +{' '}
                        {currentBreakdown.paidLeaveDays + currentBreakdown.holidayDays}L/W)
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {currentBreakdown.payableDays} / {currentBreakdown.workingDaysBasis}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">
                        Earned Base Pay ({formatINR(currentBreakdown.perDayRate)}/day)
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatINR(currentBreakdown.earnedBasic)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">
                        Overtime ({currentBreakdown.overtimeHours} hrs ×{' '}
                        {formatINR(selectedWorker.overtimeHourlyRate)}/hr)
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {formatINR(currentBreakdown.overtimePay)}
                      </span>
                    </div>
                  </div>

                  {/* Bonus & Deductions */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Bonus / Incentive (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={currentSlip.bonus}
                        onChange={(e) =>
                          updateCurrentSlip({
                            bonus: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Advance Cut (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={currentSlip.advanceDeduction}
                        onChange={(e) =>
                          updateCurrentSlip({
                            advanceDeduction: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Other Cut (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={currentSlip.otherDeduction}
                        onChange={(e) =>
                          updateCurrentSlip({
                            otherDeduction: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  {/* Payment Status, Mode & Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Payment Status
                      </label>
                      <div className="surface-3d-inset grid grid-cols-2 p-1 rounded-md">
                        {(['Unpaid', 'Paid'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateCurrentSlip({ paymentStatus: st })}
                            className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                              currentSlip.paymentStatus === st
                                ? st === 'Paid'
                                  ? 'bg-emerald-700 text-white shadow-sm'
                                  : 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Payment Mode
                      </label>
                      <select
                        value={currentSlip.paymentMode}
                        onChange={(e) =>
                          updateCurrentSlip({
                            paymentMode: e.target.value as ExpensePaymentMode,
                          })
                        }
                        className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Bank / Card">Bank / Card</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        Paid Date
                      </label>
                      <input
                        type="date"
                        value={currentSlip.paidDate}
                        onChange={(e) => updateCurrentSlip({ paidDate: e.target.value })}
                        className="w-full px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                        UTR / Slip Ref (Optional)
                      </label>
                      <input
                        type="text"
                        value={currentSlip.paymentRef}
                        onChange={(e) =>
                          updateCurrentSlip({ paymentRef: e.target.value })
                        }
                        placeholder="UPI Ref / Voucher #"
                        className="w-full px-3 py-1.5 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                      Remarks (Optional)
                    </label>
                    <input
                      type="text"
                      value={currentSlip.remarks}
                      onChange={(e) => updateCurrentSlip({ remarks: e.target.value })}
                      placeholder="e.g. Paid after December closing"
                      className="w-full px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  {expenseFeedback && (
                    <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {expenseFeedback}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      disabled={
                        currentBreakdown.netPayable <= 0 ||
                        Boolean(currentSlip.expenseLoggedId)
                      }
                      onClick={handleRecordSalaryToExpense}
                      className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 rounded-md disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Wallet className="w-3.5 h-3.5" />
                      <span>
                        {currentSlip.expenseLoggedId
                          ? 'Logged in Expenses'
                          : 'Pay & Log to Expenses'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Salary Slip</span>
                    </button>
                  </div>
                </section>
              </div>

              {/* Right Column: Live White-Paper Salary Slip Preview */}
              <div className="xl:col-span-7">
                <div className="surface-3d rounded-xl p-4 no-print">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Salary Slip Preview
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {currentSlip.slipNumber}
                    </span>
                  </div>
                  <SalarySlipPreview
                    profile={profile}
                    worker={selectedWorker}
                    monthKey={selectedMonth}
                    slip={currentSlip}
                    breakdown={currentBreakdown}
                  />
                </div>

                {/* Print-Only Dedicated Sheet */}
                <div className="hidden print-only-container">
                  <SalarySlipPreview
                    profile={profile}
                    worker={selectedWorker}
                    monthKey={selectedMonth}
                    slip={currentSlip}
                    breakdown={currentBreakdown}
                    isPrintView
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STAFF DIRECTORY */}
      {activeTab === 'directory' && (
        <div className="space-y-6 no-print">
          {/* Add / Edit Worker Form */}
          <section className="surface-3d rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  {editingWorkerId ? 'Edit Worker Profile' : 'Add Worker / Staff Member'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure monthly base salary, standard working days, and optional overtime hourly rate.
                </p>
              </div>
              {editingWorkerId && (
                <button
                  type="button"
                  onClick={() => resetWorkerForm()}
                  className="btn-3d-secondary inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>

            <form
              onSubmit={handleSaveWorker}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Employee Code
                </label>
                <input
                  type="text"
                  value={empCode}
                  onChange={(e) => setEmpCode(e.target.value.toUpperCase())}
                  placeholder="EMP-01"
                  className="w-full px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Role / Designation
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="CSC Operator / DTP Staff"
                  className="w-full px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Monthly Base Salary (₹)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  step="any"
                  value={monthlySalary}
                  onChange={(e) => setMonthlySalary(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Working Days / Month
                </label>
                <select
                  value={workingDays}
                  onChange={(e) => setWorkingDays(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="26">26 Days (Sunday Off)</option>
                  <option value="30">30 Days (Calendar Basis)</option>
                  <option value="28">28 Days</option>
                  <option value="25">25 Days</option>
                  <option value="24">24 Days</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Overtime Rate (₹ / hr)
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={overtimeRate}
                  onChange={(e) => setOvertimeRate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-3d-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{editingWorkerId ? 'Save' : 'Add Worker'}</span>
                </button>
              </div>
            </form>
          </section>

          {/* Workers Directory Table */}
          <section className="surface-3d rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Staff Roster ({workers.length})
              </h3>
            </div>

            {workers.length === 0 ? (
              <div className="py-10 px-6 text-center text-xs text-slate-500 dark:text-slate-400">
                No staff members registered yet. Add your first worker above.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[740px]">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 px-4">Code</th>
                      <th className="py-2.5 px-3">Worker Name</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3 text-right">Monthly Salary</th>
                      <th className="py-2.5 px-3 text-right">Work Days</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {workers.map((w) => (
                      <tr
                        key={w.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                      >
                        <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {w.employeeCode}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {w.name}
                          </div>
                          {w.phone && (
                            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {w.phone}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                          {w.role}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatINR(w.monthlySalary)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {w.standardWorkingDays} days
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleWorkerActive(w.id)}
                            className={`text-xs font-semibold hover:underline cursor-pointer ${
                              w.active
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {w.active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedWorkerId(w.id);
                                setActiveTab('salary');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-blue-200 dark:border-blue-800/70 rounded cursor-pointer"
                            >
                              <FileSpreadsheet className="w-3 h-3" />
                              <span>Salary Slip</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEditWorkerStart(w)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                            {confirmDeleteWorkerId === w.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteWorker(w.id)}
                                  className="px-2 py-1 text-[11px] font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteWorkerId(null)}
                                  className="px-1.5 py-1 text-[11px] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteWorkerId(w.id)}
                                aria-label={`Delete ${w.name}`}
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
      )}
    </div>
  );
}
