import { Injectable, Logger, BadRequestException, UnauthorizedException } from '@nestjs/common';

const API_BASE_URL = 'https://secure.splitwise.com/api/v3.0';

export interface SplitwiseUser {
  id: number;
  first_name: string;
  last_name: string | null;
  email: string | null;
}

export interface SplitwiseGroup {
  id: number;
  name: string;
  members: SplitwiseUser[];
  updated_at?: string | null;
}

export interface SplitwiseFriend extends SplitwiseUser {
  balance?: { currency_code: string; amount: string }[];
}

export interface SplitwiseExpenseUser {
  user: SplitwiseUser;
  user_id: number;
  paid_share: string;
  owed_share: string;
}

export interface SplitwiseExpense {
  id: number;
  group_id: number | null;
  description: string;
  details: string | null;
  payment: boolean;
  cost: string;
  currency_code: string;
  date: string;
  category: { id: number; name: string } | null;
  deleted_at: string | null;
  updated_at: string;
  created_at: string;
  users: SplitwiseExpenseUser[];
}

interface GetExpensesParams {
  updated_after?: string;
  group_id?: number;
  limit?: number;
  offset?: number;
}

/**
 * Thin fetch wrapper around the Splitwise v3 REST API. No SDK dependency — Splitwise's API
 * is a handful of plain bearer-token GET/POST endpoints, not worth pulling in a package for.
 */
@Injectable()
export class SplitwiseClient {
  private readonly logger = new Logger(SplitwiseClient.name);

  private async request<T>(accessToken: string, path: string, retries = 3): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.status === 429 && attempt < retries) {
        const delayMs = 1000 * Math.pow(2, attempt); // 1s, 2s, 4s
        this.logger.warn(`Splitwise rate limit hit on ${path}, retrying in ${delayMs}ms`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      if (response.status === 401) {
        throw new UnauthorizedException('Splitwise access token is invalid or expired');
      }

      if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new BadRequestException(`Splitwise API error (${response.status}): ${body}`);
      }

      return (await response.json()) as T;
    }
  }

  async getCurrentUser(accessToken: string): Promise<SplitwiseUser> {
    const data = await this.request<{ user: SplitwiseUser }>(accessToken, '/get_current_user');
    return data.user;
  }

  async getGroups(accessToken: string): Promise<SplitwiseGroup[]> {
    const data = await this.request<{ groups: SplitwiseGroup[] }>(accessToken, '/get_groups');
    return data.groups;
  }

  async getFriends(accessToken: string): Promise<SplitwiseFriend[]> {
    const data = await this.request<{ friends: SplitwiseFriend[] }>(accessToken, '/get_friends');
    return data.friends;
  }

  /** One page of expenses. Callers needing everything should use getAllExpenses. */
  async getExpenses(accessToken: string, params: GetExpensesParams): Promise<SplitwiseExpense[]> {
    const query = new URLSearchParams();
    query.set('limit', String(params.limit ?? 100));
    query.set('offset', String(params.offset ?? 0));
    if (params.updated_after) query.set('updated_after', params.updated_after);
    if (params.group_id !== undefined) query.set('group_id', String(params.group_id));

    const data = await this.request<{ expenses: SplitwiseExpense[] }>(
      accessToken,
      `/get_expenses?${query.toString()}`,
    );
    return data.expenses;
  }

  /** Pages through get_expenses until a short page signals the end. */
  async getAllExpenses(
    accessToken: string,
    params: Omit<GetExpensesParams, 'limit' | 'offset'>,
  ): Promise<SplitwiseExpense[]> {
    const PAGE_SIZE = 100;
    const all: SplitwiseExpense[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const page = await this.getExpenses(accessToken, { ...params, limit: PAGE_SIZE, offset });
      all.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
    return all;
  }
}
