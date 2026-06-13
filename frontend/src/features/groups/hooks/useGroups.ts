import { useQuery } from '@tanstack/react-query';
import { groupsApi } from '@services/api/groups.api';
import type { GroupsFilters } from '@/types/group.types';

export function useGroups(filters?: GroupsFilters) {
  return useQuery({
    queryKey: ['groups', filters],
    queryFn: () => groupsApi.getAll(filters),
  });
}
