import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Field';
import { useToast } from '@/lib/toast';
import { approvalRouteFor } from '@/features/initialization/routing';
import { CAPACITY_MVA, CAPACITY_UNITS, formatCapacity, VOLTAGE_CLASSES, type VoltageClass } from '@/features/initialization/types';
import { useUpdateDpr } from '@/features/reports/api';
import type { DprRow } from '@/features/reports/types';

/** "2x20 MVA" → ["2", "20"], or blanks when it is not one of the listed ratings. */
function splitCapacity(capacity: string): [string, string] {
  const m = /^(\d+)\s*[x×]\s*([\d.]+)/i.exec(capacity);
  const units = m && (CAPACITY_UNITS as readonly string[]).includes(m[1]!) ? m[1]! : '';
  const mva = m && (CAPACITY_MVA as readonly string[]).includes(m[2]!) ? m[2]! : '';
  return [units, mva];
}

/**
 * Transformer details (voltage class and capacity). They are not asked at initialization, so they are
 * entered here, on the selected DPR, once they are known.
 */
function TransformerDetailsForm({ dpr, onDone }: { dpr: DprRow; onDone: () => void }) {
  const toast = useToast();
  const update = useUpdateDpr(dpr.id);
  const lineWork = dpr.workType === 'Line work';
  const [voltage, setVoltage] = useState((VOLTAGE_CLASSES as readonly string[]).includes(dpr.voltage) ? dpr.voltage : '');
  const [initialUnits, initialMva] = splitCapacity(dpr.capacity);
  const [units, setUnits] = useState(initialUnits);
  const [mva, setMva] = useState(initialMva);
  const half = Boolean(units) !== Boolean(mva);
  const capacityNeeded = !lineWork && (!units || !mva);
  const problem = !voltage ? 'Choose the voltage class.' : half || capacityNeeded ? 'Choose both the number of units and the MVA rating.' : '';

  const save = () => {
    if (problem) return;
    update.mutate(
      { voltage, capacity: units && mva ? formatCapacity(units, mva) : '' },
      {
        onSuccess: () => {
          toast({ title: 'Transformer details saved', description: dpr.id });
          onDone();
        },
        onError: () => toast({ title: 'Could not save the transformer details', description: 'Please try again.', tone: 'error' }),
      },
    );
  };

  return (
    <form
      aria-label="Transformer details"
      className="flex flex-wrap items-end gap-3 border-t border-gray-200 px-4 py-3 text-[13px]"
      onSubmit={(ev) => {
        ev.preventDefault();
        save();
      }}
    >
      <label className="block">
        <span className="mb-1 block text-xs text-gray-500">Voltage class</span>
        <Select aria-label="Voltage class" placeholder="Choose" options={VOLTAGE_CLASSES} value={voltage} onChange={(ev) => setVoltage(ev.target.value)} className="h-8 w-32" />
      </label>
      <div>
        <span className="mb-1 block text-xs text-gray-500">Capacity{lineWork ? ' (optional for line work)' : ''}</span>
        <div className="flex items-center gap-2">
          <Select aria-label="Number of units" placeholder="Units" options={CAPACITY_UNITS} value={units} onChange={(ev) => setUnits(ev.target.value)} className="h-8 w-24" />
          <span className="text-gray-400" aria-hidden>
            ×
          </span>
          <Select aria-label="MVA rating" placeholder="Rating" options={CAPACITY_MVA} value={mva} onChange={(ev) => setMva(ev.target.value)} className="h-8 w-28" />
          <span className="font-medium text-gray-700">MVA</span>
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary h-8" onClick={onDone}>
          Cancel
        </button>
        <button type="submit" className="btn-primary h-8" disabled={Boolean(problem) || update.isPending}>
          Save
        </button>
      </div>
      {problem && (
        <p className="w-full text-xs text-gray-500" role="status">
          {problem}
        </p>
      )}
    </form>
  );
}

/** The selected DPR's title and the details entered when it was initialized. */
export function DprSummaryHeader({ dpr }: { dpr: DprRow }) {
  const [editing, setEditing] = useState(false);
  const route = (VOLTAGE_CLASSES as readonly string[]).includes(dpr.voltage) ? approvalRouteFor(dpr.voltage as VoltageClass) : null;
  const created = new Date(dpr.createdAt);
  const noTransformer = !dpr.voltage || (!dpr.capacity && dpr.workType !== 'Line work');
  const facts: [string, string][] = [
    ['Project type', dpr.stream],
    ['Work type', dpr.workType ?? 'Station work'],
    ['APW code', dpr.apwCode ?? ''],
    ['Location', dpr.location],
    ['Zone', dpr.zone],
    ['Circle', dpr.circle],
    ['Division', dpr.division],
    ['Station', dpr.station || 'New site'],
    ['Voltage class', dpr.voltage],
    ['Capacity', dpr.capacity || (dpr.workType === 'Line work' ? 'Line work' : '')],
    ...(route ? ([['Voltage group', route.voltageGroup], ['Final approver', route.finalApprover ?? 'Not set for this voltage yet']] as [string, string][]) : []),
    ['Initialized on', Number.isNaN(created.getTime()) ? '—' : created.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })],
  ];
  return (
    <section aria-label="Selected DPR" className="rounded-lg border border-gray-200 bg-white">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-1 border-b border-gray-200 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="num text-xs text-gray-500">{dpr.id}</p>
          <h2 className="text-base font-semibold leading-snug text-gray-900">{dpr.project}</h2>
        </div>
        {!editing && (
          <button type="button" className="btn-ghost h-7 px-2 text-xs" onClick={() => setEditing(true)} aria-label={noTransformer ? 'Add transformer details' : 'Edit transformer details'}>
            <Pencil className="h-3 w-3" aria-hidden />
            {noTransformer ? 'Add transformer details' : 'Edit transformer details'}
          </button>
        )}
        <Badge tone={dpr.stage === 'Data Pending' ? 'amber' : 'blue'}>{dpr.stage}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 px-4 py-3 text-[13px] sm:grid-cols-3 lg:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs text-gray-500">{k}</dt>
            <dd className="truncate text-gray-900" title={v}>
              {v || '—'}
            </dd>
          </div>
        ))}
      </dl>
      {editing ? (
        <TransformerDetailsForm dpr={dpr} onDone={() => setEditing(false)} />
      ) : (
        noTransformer && (
          <p className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800" role="status">
            Transformer details are not entered yet. Press “Add transformer details” to set the voltage class{dpr.workType === 'Line work' ? '' : ' and capacity'}; the estimate template, BCR and report text use them.
          </p>
        )
      )}
    </section>
  );
}
