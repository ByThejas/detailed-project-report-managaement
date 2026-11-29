import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPatch, useSampleData } from '@/lib/apiClient';
import { sampleStore } from '@/lib/sampleStore';
import { programmeReportsSample } from '@/mocks/reports';
import type { DprRow, ProgrammeReport } from './types';

export function useProgrammeReports() {
  return useQuery({
    queryKey: ['reports', 'programme'],
    queryFn: ({ signal }) =>
      useSampleData ? Promise.resolve(programmeReportsSample) : apiGet<ProgrammeReport[]>('/api/v1/reports/programme', signal),
    staleTime: Infinity,
  });
}

export function useDprRegister() {
  return useQuery({
    queryKey: ['dprs', 'list'],
    queryFn: ({ signal }) => (useSampleData ? Promise.resolve(sampleStore.list()) : apiGet<DprRow[]>('/api/v1/dprs', signal)),
    staleTime: 60_000,
  });
}

/** Saves details of a DPR entered after initialization (voltage class, transformer capacity, APW code). */
export function useUpdateDpr(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Pick<DprRow, 'voltage' | 'capacity' | 'apwCode'>>) => {
      if (!useSampleData) return apiPatch<DprRow>(`/api/v1/dprs/${encodeURIComponent(id)}`, patch);
      const row = sampleStore.update(id, patch);
      if (!row) throw new Error('This DPR is no longer in this browser.');
      return row;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dprs'] }),
  });
}
