/**
 * AccountsEmptyState - Professional empty state with design system
 */

import { memo } from 'react';
import { Wallet, Plus } from 'lucide-react';

interface AccountsEmptyStateProps {
  onAddAccount: () => void;
  isFiltered?: boolean;
}

/**
 * Enterprise empty state with design system
 *
 * Design system:
 * - NO decorative gradients
 * - Clean, professional layout
 * - Clear hierarchy
 * - Actionable CTA
 *
 * Variants:
 * - No accounts: Onboarding with CTA
 * - Filtered: Clear filters guidance
 */
export const AccountsEmptyState = memo<AccountsEmptyStateProps>(
  ({ onAddAccount, isFiltered = false }) => {
    if (isFiltered) {
      return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16 text-center">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-6">
              <Wallet className="h-8 w-8 text-gray-400" strokeWidth={1.5} />
            </div>
            <h3 className="text-[18px] leading-[28px] font-semibold text-gray-900 mb-2">
              No accounts found
            </h3>
            <p className="text-[14px] leading-[20px] text-gray-600">
              Try adjusting your filters or search terms to find what you're looking for.
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-16 text-center">
        <div className="max-w-md mx-auto">
          {/* Icon */}
          <div className="w-20 h-20 bg-primary-50 rounded-xl flex items-center justify-center mx-auto mb-6 border border-primary-100">
            <Wallet className="h-10 w-10 text-primary-600" strokeWidth={1.5} />
          </div>

          {/* Heading */}
          <h3 className="text-[20px] leading-[28px] font-semibold text-gray-900 mb-3">
            Welcome to Accounts
          </h3>

          {/* Description */}
          <p className="text-[14px] leading-[20px] text-gray-600 mb-8">
            Track all your financial accounts in one place. Add your bank accounts, credit cards,
            cash, and investments to get started with comprehensive financial management.
          </p>

          {/* CTA Button */}
          <button
            onClick={onAddAccount}
            className="inline-flex items-center gap-2 h-11 px-6 bg-primary-600 text-white font-medium text-[14px] leading-[20px] rounded-lg hover:bg-primary-700 active:bg-primary-800 transition-colors duration-150 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} />
            <span>Add Your First Account</span>
          </button>
        </div>
      </div>
    );
  },
);

AccountsEmptyState.displayName = 'AccountsEmptyState';
