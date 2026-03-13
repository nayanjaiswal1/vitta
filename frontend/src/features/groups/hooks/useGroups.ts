import { useQuery } from '@tanstack/react-query';
import { groupsApi, GroupsFilters } from '@services/api/groups.api';

export interface Group {
  id: string;
  name: string;
  description?: string;
  currency: string;
  createdAt?: string;
  updatedAt?: string;
}

export function useGroups(filters?: GroupsFilters) {
  return useQuery({
    queryKey: ['groups', filters],
    queryFn: () => groupsApi.getAll(filters),
  });
}
