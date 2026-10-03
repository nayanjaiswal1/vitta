/**
 * AccountsLoadingState - Professional skeleton loader
 */

import { memo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system';

/**
 * Modern skeleton loading state
 * Matches table structure for smooth transition
 */
export const AccountsLoadingState = memo(() => {
  return (
    <div className="bg-card rounded-xl shadow-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <Table compact className="min-w-full divide-y divide-border">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Account
              </TableHead>
              <TableHead className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Type
              </TableHead>
              <TableHead className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Balance
              </TableHead>
              <TableHead className="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider">
                Status
              </TableHead>
              <TableHead className="px-6 py-4 text-right text-xs font-bold text-foreground uppercase tracking-wider">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-card divide-y divide-border">
            {[1, 2, 3, 4, 5].map((i) => (
              <TableRow key={i} className="animate-pulse">
                <TableCell className="px-6 py-4">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-muted/10 rounded-xl" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-muted/10 rounded w-32" />
                      <div className="h-3 bg-muted/10 rounded w-24" />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="h-6 bg-muted/10 rounded-md w-20" />
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="h-5 bg-muted/10 rounded w-24" />
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="h-6 bg-muted/10 rounded-md w-28" />
                </TableCell>
                <TableCell className="px-6 py-4 text-right">
                  <div className="flex justify-end">
                    <div className="h-10 w-10 bg-muted/10 rounded-lg" />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
});

AccountsLoadingState.displayName = 'AccountsLoadingState';
