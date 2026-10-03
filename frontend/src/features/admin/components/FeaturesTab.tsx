import { Check, Ban } from 'lucide-react';
import { SubscriptionTier, FeatureFlag } from '@/types/settings.types';
import { FEATURE_ACCESS } from '@/config/subscription-config';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/design-system';

export const FeaturesTab = () => {
  return (
    <div className="space-y-4">
      <div className="bg-primary/10 border border-primary/20 rounded-lg p-3">
        <p className="text-sm text-primary">Feature availability across subscription tiers.</p>
      </div>

      <div className="overflow-x-auto">
        <Table compact className="w-full text-sm">
          <TableHeader>
            <TableRow className="border-b border-border">
              <TableHead className="text-left py-2 px-3 font-medium text-foreground">
                Feature
              </TableHead>
              {Object.values(SubscriptionTier).map((tier) => (
                <TableHead key={tier} className="text-center py-2 px-3 font-medium text-foreground">
                  {tier}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {Object.values(FeatureFlag).map((flag) => {
              const tiers = FEATURE_ACCESS[flag] || [];
              return (
                <TableRow key={flag} className="hover:bg-muted">
                  <TableCell className="py-3 px-3 font-medium text-foreground">
                    {flag.replace(/_/g, ' ')}
                  </TableCell>
                  {Object.values(SubscriptionTier).map((tier) => (
                    <TableCell key={tier} className="py-3 px-3 text-center">
                      {tiers.includes(tier) ? (
                        <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-success/10">
                          <Check className="w-3.5 h-3.5 text-success" />
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-muted/10">
                          <Ban className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
