import { Card, CardContent, CardHeader, CardTitle } from '@/design-system/Card';

interface SpendingLimitsSectionProps {
  householdId: string;
  isAdmin: boolean;
}

export default function SpendingLimitsSection({
  householdId,
  isAdmin,
}: SpendingLimitsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Spending Limits</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">No spending limits configured.</p>
      </CardContent>
    </Card>
  );
}
