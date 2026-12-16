import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type { AffectedCall, AvailabilityResponse, Call, CallsOverview, Rules, UnavailableRange, Weekly } from '@/lib/types';

export const keys = {
  calls: ['calls'] as const,
  next: ['calls', 'next'] as const,
  availability: ['availability'] as const,
};

export const useCalls = () => useQuery({ queryKey: keys.calls, queryFn: () => api<CallsOverview>('/calls'), refetchInterval: 60_000 });

export const useNextCall = (enabled = true) =>
  useQuery({
    queryKey: keys.next,
    queryFn: () => api<{ call: Call | null }>('/calls/next').then((r) => r.call),
    refetchInterval: 30_000,
    enabled,
  });

export const useAvailability = () => useQuery({ queryKey: keys.availability, queryFn: () => api<AvailabilityResponse>('/availability') });

function useInvalidateCalls() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: keys.calls });
}

export function useAcceptCall() {
  const invalidate = useInvalidateCalls();
  return useMutation({
    mutationFn: (id: string) => api<{ call: Call; released: string[] }>(`/calls/${id}/accept`, { method: 'POST' }),
    onSettled: invalidate,
  });
}

export function useDeclineCall() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; reason: string; message: string; sendBookingLink: boolean }) =>
      api<{ call: Call; refunded: number }>(`/calls/${id}/decline`, { method: 'POST', body }),
    // Optimistically drop the card so the list reacts instantly.
    onMutate: async ({ id }) => {
      await qc.cancelQueries({ queryKey: keys.calls });
      const prev = qc.getQueryData<CallsOverview>(keys.calls);
      if (prev) qc.setQueryData<CallsOverview>(keys.calls, { ...prev, requests: prev.requests.filter((r) => r.id !== id) });
      return { prev };
    },
    onError: (_e, _v, ctx) => ctx?.prev && qc.setQueryData(keys.calls, ctx.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.calls }),
  });
}

export function useUndoDecline() {
  const invalidate = useInvalidateCalls();
  return useMutation({ mutationFn: (id: string) => api(`/calls/${id}/undo-decline`, { method: 'POST' }), onSettled: invalidate });
}

export function useCancelCalls() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[] | 'all-upcoming') => api<{ cancelled: string[] }>('/calls/cancel', { method: 'POST', body: { ids } }),
    onSettled: () => qc.invalidateQueries({ queryKey: ['calls'] }),
  });
}

export function useSaveAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { timezone: string; weekly: Weekly; rules: Rules }) => api<AvailabilityResponse>('/availability', { method: 'PUT', body }),
    onSuccess: (data) => qc.setQueryData<AvailabilityResponse>(keys.availability, (prev) => ({ ...data, unavailable: prev?.unavailable ?? [] })),
  });
}

export const previewUnavailable = (startDate: string, endDate: string) =>
  api<{ affectedCalls: AffectedCall[] }>('/availability/unavailable/preview', { method: 'POST', body: { startDate, endDate, note: '' } });

export function useAddUnavailable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { startDate: string; endDate: string; note: string }) =>
      api<{ range: UnavailableRange; affectedCalls: AffectedCall[] }>('/availability/unavailable', { method: 'POST', body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.availability }),
  });
}

export function useRemoveUnavailable() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/availability/unavailable/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.availability }),
  });
}
