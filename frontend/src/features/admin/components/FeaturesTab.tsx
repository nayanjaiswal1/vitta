import { Check, Ban } from 'lucide-react';
import { SubscriptionTier, FeatureFlag, FEATURE_ACCESS } from '@/config/subscription-config';

export const FeaturesTab = () => {
  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-sm text-blue-700">Feature availability across subscription tiers.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 px-3 font-medium text-foreground">Feature</th>
              {Object.values(SubscriptionTier).map((tier) => (
                <th key={tier} className="text-center py-2 px-3 font-medium text-foreground">
                  {tier}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {Object.values(FeatureFlag).map((flag) => {
              const tiers = FEATURE_ACCESS[flag] || [];
              return (
                <tr key={flag} className="hover:bg-muted">
                  <td className="py-3 px-3 font-medium text-foreground">
                    {flag.replace(/_/g, ' ')}
                  </td>
                  {Object.values(SubscriptionTier).map((tier) => (
                    <td key={tier} className="py-3 px-3 text-center">
                      {tiers.includes(tier) ? (
                        <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100">
                          <Check className="w-3.5 h-3.5 text-green-600" />
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100">
                          <Ban className="w-3.5 h-3.5 text-gray-400" />
                        </div>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
