import React from 'react';
import { useUrlTab } from '@hooks/useUrlTab';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/design-system';
import { PageHeader } from '@/components/ui/PageHeader';
import { SharedExpensesList } from '../components/SharedExpensesList';

const TABS = ['all', 'debts', 'groups'] as const;

export function SharedExpensesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useUrlTab(TABS);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        buttons={[
          {
            label: 'New Expense',
            icon: Plus,
            onClick: () => navigate('/shared-expenses/new'),
            variant: 'primary' as const,
          },
        ]}
      />

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-muted/50 p-1 rounded-lg">
          <TabsTrigger value="all" className="rounded-md">
            All
          </TabsTrigger>
          <TabsTrigger value="debts" className="rounded-md">
            Personal Debts
          </TabsTrigger>
          <TabsTrigger value="groups" className="rounded-md">
            Groups
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="mt-0">
          <SharedExpensesList filter="all" />
        </TabsContent>

        <TabsContent value="debts" className="mt-0">
          <SharedExpensesList filter="debts" />
        </TabsContent>

        <TabsContent value="groups" className="mt-0">
          <SharedExpensesList filter="groups" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
