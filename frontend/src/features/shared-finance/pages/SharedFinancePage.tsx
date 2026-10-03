import GroupsPage from '@/features/groups/pages/GroupsPage';
import { PageTitle } from '@/components/ui/PageTitle';
import { PEOPLE_AND_GROUPS_LABEL } from '@/features/groups/utils/groupMembers';

export default function SharedFinancePage() {
  return (
    <div className="space-y-6">
      <PageTitle
        title={PEOPLE_AND_GROUPS_LABEL}
        description="Track money with people and split expenses with groups"
      />
      <GroupsPage />
    </div>
  );
}
