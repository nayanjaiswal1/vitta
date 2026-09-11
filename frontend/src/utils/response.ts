export function extractArrayData<T>(
  response: T[] | { data: T[] } | { accounts: T[] } | undefined | null,
): T[] {
  if (!response) return [];
  if (Array.isArray(response)) return response;
  if ('data' in response && Array.isArray(response.data)) return response.data;
  if ('accounts' in response && Array.isArray(response.accounts)) return response.accounts;
  return [];
}

export function extractData<T>(response: T | { data: T } | undefined | null): T | undefined {
  if (!response) return undefined;
  if (typeof response === 'object' && response !== null && 'data' in response)
    return (response as { data: T }).data;
  return response as T;
}

export function getErrorMessage(error: unknown, fallback = 'An error occurred'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && 'message' in error) {
    return ((error as { message: unknown }).message as string) || fallback;
  }
  return fallback;
}

export function getAxiosErrorMessage(error: unknown, fallback = 'An error occurred'): string {
  if (!error) return fallback;
  const err = error as {
    response?: { data?: { message?: string; error?: string | { message?: string } } };
    message?: string;
  };
  const errorField = err.response?.data?.error;
  const errorStr = typeof errorField === 'string' ? errorField : errorField?.message;
  return err.response?.data?.message || errorStr || err.message || fallback;
}
