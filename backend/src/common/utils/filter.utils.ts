export interface QueryFilters {
  searchTerm?: string;
  accountType?: string;
  reconciliationStatus?: string;
  minBalance?: number;
  maxBalance?: number;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc' | 'ASC' | 'DESC';
  [key: string]: any;
}

export function parseQueryFilters(query: Record<string, any>): QueryFilters {
  const parsed: QueryFilters = {};

  if (query.searchTerm && String(query.searchTerm).trim()) {
    parsed.searchTerm = String(query.searchTerm).trim();
  }

  if (query.accountType && String(query.accountType).trim()) {
    parsed.accountType = String(query.accountType).trim();
  }

  if (query.reconciliationStatus && String(query.reconciliationStatus).trim()) {
    parsed.reconciliationStatus = String(query.reconciliationStatus).trim();
  }

  if (query.minBalance !== undefined && query.minBalance !== null && query.minBalance !== '') {
    const val = Number(query.minBalance);
    if (!isNaN(val)) parsed.minBalance = val;
  }

  if (query.maxBalance !== undefined && query.maxBalance !== null && query.maxBalance !== '') {
    const val = Number(query.maxBalance);
    if (!isNaN(val)) parsed.maxBalance = val;
  }

  const page = Number(query.page);
  parsed.page = !isNaN(page) && page > 0 ? page : 1;

  const limit = Number(query.limit);
  parsed.limit = !isNaN(limit) && limit > 0 ? Math.min(limit, 100) : 50;

  if (query.sortBy && String(query.sortBy).trim()) {
    parsed.sortBy = String(query.sortBy).trim();
  }

  if (query.sortOrder === 'asc' || query.sortOrder === 'ASC') {
    parsed.sortOrder = 'ASC';
  } else if (query.sortOrder === 'desc' || query.sortOrder === 'DESC') {
    parsed.sortOrder = 'DESC';
  }

  return parsed;
}
