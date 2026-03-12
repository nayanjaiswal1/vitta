/**
 * AccountsLoadingState - Professional skeleton loader
 */

import { memo } from 'react';

/**
 * Modern skeleton loading state
 * Matches table structure for smooth transition
 */
export const AccountsLoadingState = memo(() => {
  return (
    <div className="bg-card rounded-xl shadow-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead>
            <tr className="bg-gradient-to-b from-gray-50 to-gray-100/50">
              <th className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Account
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Type
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Balance
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-4 text-right text-xs font-bold text-foreground uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {[1, 2, 3, 4, 5].map((i) => (
              <tr key={i} className="animate-pulse">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-muted/10 rounded-xl" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-muted/10 rounded w-32" />
                      <div className="h-3 bg-muted/10 rounded w-24" />
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="h-6 bg-muted/10 rounded-md w-20" />
                </td>
                <td className="px-6 py-4">
                  <div className="h-5 bg-muted/10 rounded w-24" />
                </td>
                <td className="px-6 py-4">
                  <div className="h-6 bg-muted/10 rounded-md w-28" />
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end">
                    <div className="h-10 w-10 bg-muted/10 rounded-lg" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});

AccountsLoadingState.displayName = 'AccountsLoadingState';
