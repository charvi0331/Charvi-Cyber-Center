import { useState } from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { CatalogService, ServiceCategory } from '../types/billing';
import { createId, DEFAULT_SERVICES } from '../utils/billingStorage';

interface ServiceCatalogManagerProps {
  services: CatalogService[];
  onChange: (updated: CatalogService[]) => void;
}

const CATEGORIES: ServiceCategory[] = [
  'Printing & Copy',
  'CSC & Gov Services',
  'Photo & Cyber',
  'Other',
];

export default function ServiceCatalogManager({
  services,
  onChange,
}: ServiceCatalogManagerProps) {
  const [newName, setNewName] = useState('');
  const [newRate, setNewRate] = useState('20');
  const [newUnit, setNewUnit] = useState('service');
  const [newCategory, setNewCategory] = useState<ServiceCategory>('CSC & Gov Services');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleUpdateService = (id: string, patch: Partial<CatalogService>) => {
    onChange(services.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleDeleteService = (id: string) => {
    onChange(services.filter((s) => s.id !== id));
  };

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const added: CatalogService = {
      id: createId('srv'),
      name: newName.trim(),
      defaultRate: Math.max(0, parseFloat(newRate) || 0),
      unit: newUnit.trim() || 'service',
      category: newCategory,
    };
    onChange([...services, added]);
    setNewName('');
    setNewRate('20');
    setNewUnit('service');
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Add New Quick Service */}
      <section className="surface-3d rounded-xl p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Add New Quick-Add Service
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-4">
          Add custom CSC applications, typing, or cyber cafe rates to your one-click billing bar.
        </p>

        <form
          onSubmit={handleAddService}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-4">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Service Name
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Caste Certificate / Resume"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Category
            </label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as ServiceCategory)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Default Rate (₹)
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={newRate}
              onChange={(e) => setNewRate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Unit
            </label>
            <input
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              placeholder="page / app"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="submit"
              className="btn-3d-primary w-full inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white rounded-md whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>
        </form>
      </section>

      {/* Editable Price Table */}
      <section className="surface-3d rounded-xl">
        <div className="p-5 border-b border-slate-200 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Service Rate Card ({services.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Changes to rates or labels are saved automatically in your browser.
            </p>
          </div>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600 dark:text-slate-300">
                Restore default 11 services?
              </span>
              <button
                type="button"
                onClick={() => {
                  onChange(DEFAULT_SERVICES);
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-3d-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 text-left text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-2.5 px-4">Service Name</th>
                <th className="py-2.5 px-3 w-48">Category</th>
                <th className="py-2.5 px-3 w-32 text-right">Rate (₹)</th>
                <th className="py-2.5 px-3 w-28">Unit</th>
                <th className="py-2.5 px-4 w-16 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {services.map((srv) => (
                <tr key={srv.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2 px-4">
                    <input
                      type="text"
                      value={srv.name}
                      onChange={(e) =>
                        handleUpdateService(srv.id, { name: e.target.value })
                      }
                      className="w-full px-2.5 py-1 text-sm text-slate-900 dark:text-slate-100 bg-transparent border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 rounded focus:outline-none"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <select
                      value={srv.category}
                      onChange={(e) =>
                        handleUpdateService(srv.id, {
                          category: e.target.value as ServiceCategory,
                        })
                      }
                      className="w-full px-2 py-1 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={srv.defaultRate}
                      onChange={(e) =>
                        handleUpdateService(srv.id, {
                          defaultRate: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full px-2.5 py-1 text-right text-sm font-mono tabular-nums bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <input
                      type="text"
                      value={srv.unit}
                      onChange={(e) =>
                        handleUpdateService(srv.id, { unit: e.target.value })
                      }
                      className="w-full px-2 py-1 text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </td>
                  <td className="py-2 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleDeleteService(srv.id)}
                      aria-label={`Delete ${srv.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
