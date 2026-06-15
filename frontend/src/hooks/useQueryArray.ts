import { useQuery, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';

type QueryFunction<T> = () => Promise<T[]>;

interface UseQueryArrayOptions<T> extends Omit<UseQueryOptions<T[]>, 'queryFn'> {
  queryFn: QueryFunction<T>;
}

export function useQueryArray<T>(options: UseQueryArrayOptions<T>): UseQueryResult<T[], Error> {
  return useQuery(options as any) as UseQueryResult<T[], Error>;
}
