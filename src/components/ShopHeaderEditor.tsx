import { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { ShopProfile } from '../types/billing';

interface ShopHeaderEditorProps {
  profile: ShopProfile;
  onChange: (updated: ShopProfile) => void;
}

export default function ShopHeaderEditor({ profile, onChange }: ShopHeaderEditorProps) {
  const [editing, setEditing] = useState(false);

  const updateField = (field: keyof ShopProfile, value: string) => {
    onChange({ ...profile, [field]: value });
  };

  return (
    <section
      aria-label="Shop Header"
      className="surface-3d rounded-xl p-5"
    >
      <div className="flex items-start justify-between gap-4">
        {editing ? (
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Shop / Centre Name
              </label>
              <input
                type="text"
                value={profile.shopName}
                onChange={(e) => updateField('shopName', e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                placeholder="Charvi Cyber Centre"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Kendra Subtitle
              </label>
              <input
                type="text"
                value={profile.subtitle}
                onChange={(e) => updateField('subtitle', e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                placeholder="CSC Kendra & Digital Seva Point"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Shop Address
              </label>
              <input
                type="text"
                value={profile.address}
                onChange={(e) => updateField('address', e.target.value)}
                className="w-full px-3 py-1.5 text-sm bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                placeholder="Street, Market, City, PIN"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={profile.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  CSC / Reg. No.
                </label>
                <input
                  type="text"
                  value={profile.regNumber}
                  onChange={(e) => updateField('regNumber', e.target.value)}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  placeholder="CSC-ID: ..."
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  GSTIN (Optional)
                </label>
                <input
                  type="text"
                  value={profile.gstNumber}
                  onChange={(e) => updateField('gstNumber', e.target.value.toUpperCase())}
                  className="w-full px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-md shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  placeholder="27ABCDE1234F1Z5"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {profile.shopName || 'Charvi Cyber Centre'}
              </h2>
              {profile.subtitle && (
                <span className="text-sm text-slate-500 dark:text-slate-400">
                  {profile.subtitle}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              <span>{profile.address || 'Add shop address'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {profile.phone || 'Add phone number'}
              </span>
              {profile.regNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{profile.regNumber}</span>
                </>
              )}
              {profile.gstNumber && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">GSTIN: {profile.gstNumber}</span>
                </>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setEditing((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
            editing
              ? 'btn-3d-primary text-white'
              : 'btn-3d-secondary text-slate-700 dark:text-slate-200'
          }`}
        >
          {editing ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Done Editing</span>
            </>
          ) : (
            <>
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Shop Info</span>
            </>
          )}
        </button>
      </div>
      {editing && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-700/80 pt-2.5">
          All changes are automatically saved in this browser and immediately reflected on printed receipts.
        </p>
      )}
    </section>
  );
}
