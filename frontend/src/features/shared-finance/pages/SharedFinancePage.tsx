import GroupsPage from '@/features/groups/pages/GroupsPage';
import { PageTitle } from '@/components/ui/PageTitle';

export default function SharedFinancePage() {
  return (
    <div className="space-y-6">
      <PageTitle
        title="Money & People"
        description="Manage shared expenses with people and groups"
      />
      <GroupsPage />
    </div>
  );
}
