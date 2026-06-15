import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/Card';

interface AllowancesSectionProps {
  householdId?: string;
  isAdmin?: boolean;
}

export default function AllowancesSection({}: AllowancesSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Allowances</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">No allowances configured.</p>
      </CardContent>
    </Card>
  );
}
