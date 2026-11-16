import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { listSearchParams, readAdminFilters, readTicketFilters, type AdminUserFilters } from '@/lib/listState';
import type { ListTicketsParams } from '@/types';

const useListFilters = <T extends ListTicketsParams | AdminUserFilters>(read: (params: URLSearchParams) => T) => {
  const [params, setParams] = useSearchParams();
  const filters = read(params);
  const canonical = listSearchParams(filters).toString();
  useEffect(() => {
    if (params.toString() !== canonical) setParams(canonical, { replace: true });
  }, [canonical, params, setParams]);
  const setFilters = (update: T | ((current: T) => T)) => {
    const next = typeof update === 'function' ? update(read(params)) : update;
    setParams(listSearchParams(next));
  };
  return { filters, setFilters };
};
export const useTicketFilters = () => useListFilters(readTicketFilters);
export const useAdminFilters = () => useListFilters(readAdminFilters);
