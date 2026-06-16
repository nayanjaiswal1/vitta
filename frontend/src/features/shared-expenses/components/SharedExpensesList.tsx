import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserIcon, UsersIcon } from 'lucide-react';
import { Card, CardContent } from '@/design-system/Card';
import { Badge } from '@/design-system/Badge';
import { Avatar, AvatarFallback } from '@/design-system/Avatar';
import { useSharedExpenses } from '../hooks/useSharedExpenses';
import { SharedExpenseDisplayData } from '../types';
import { getCurrencySymbol } from '@/stores/preferencesStore';
import { QueryBoundary } from '@/design-system';

interface SharedExpensesListProps {
  filter?: 'all' | 'debts' | 'groups';
}

export function SharedExpensesList({ filter = 'all' }: SharedExpensesListProps) {
  const navigate = useNavigate();

  const filterParams =
    filter === 'debts'
      ? { isOneToOne: true }
      : filter === 'groups'
        ? { isOneToOne: false }
        : undefined;

  const { expenses, isLoading, isFetching, isError, refetch } = useSharedExpenses(filterParams);

  const handleClick = (expense: SharedExpenseDisplayData) => {
    navigate(`/shared-expenses/${expense.id}`);
  };

  return (
    <QueryBoundary
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      data={expenses}
      onRetry={refetch}
      errorTitle="Error loading expenses"
      empty={{ icon: UsersIcon, title: 'No expenses found' }}
    >
      {(list) => (
        <div className="space-y-2">
          {list.map((expense) => (
            <Card
              key={expense.id}
              onClick={() => handleClick(expense)}
              className="cursor-pointer hover:shadow-card transition-shadow"
            >
              <CardContent className="flex items-center gap-4 p-4">
                {/* Icon */}
                <Avatar
                  className={`bg-${expense.iconColor}-100`}
                  style={{
                    backgroundColor: `var(--${expense.iconColor}-100, #e5e7eb)`,
                  }}
                >
                  <AvatarFallback>
                    {expense.iconType === 'person' ? (
                      <UserIcon
                        className={`text-${expense.iconColor}-600`}
                        style={{ color: `var(--${expense.iconColor}-600, #4b5563)` }}
                      />
                    ) : (
                      <UsersIcon className="text-primary" />
                    )}
                  </AvatarFallback>
                </Avatar>

                {/* Name & Subtitle */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{expense.displayName}</h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {expense.displaySubtitle}
                  </p>
                </div>

                {/* Balance/Status Badge */}
                <div className="flex items-center gap-2">
                  {expense.isOneToOne && (
                    <Badge variant="outline" className="text-xs whitespace-nowrap">
                      1-to-1
                    </Badge>
                  )}
                  <Badge
                    variant={getBalanceVariant(expense)}
                    className="text-sm font-bold whitespace-nowrap"
                  >
                    {formatBalance(expense)}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </QueryBoundary>
  );
}

function getBalanceVariant(expense: SharedExpenseDisplayData): 'default' | 'secondary' | 'outline' {
  if (!expense.isOneToOne) return 'default';

  const userParticipant = expense.participants?.find((p) => p.userId !== null);
  const balance = userParticipant?.balance || 0;

  if (balance > 0) return 'default'; // Owed to you (positive)
  if (balance < 0) return 'secondary'; // You owe (negative)
  return 'outline'; // Settled
}

function formatBalance(expense: SharedExpenseDisplayData): string {
  if (!expense.isOneToOne) {
    // For groups, show total expenses or participant count
    return `${expense.participantCount} members`;
  }

  const userParticipant = expense.participants?.find((p) => p.userId !== null);
  const balance = userParticipant?.balance || 0;
  const absBalance = Math.abs(balance);

  if (balance === 0) return 'Settled';

  return `${getCurrencySymbol()}${absBalance.toFixed(2)}`;
}
