-- Migration to update subscription tier naming
-- Updates PRO tier to PREMIUM for consistency

-- 1. Update subscriptions table
UPDATE subscriptions
SET tier = 'PREMIUM'
WHERE tier IN ('PRO', 'pro');

-- 2. Update subscription_plans table
UPDATE subscription_plans
SET tier = 'PREMIUM'
WHERE tier IN ('PRO', 'pro');

-- 3. Update addon types to use new naming convention
UPDATE addons
SET type = 'EXTRA_STORAGE'
WHERE type IN ('STORAGE', 'storage');

UPDATE addons
SET type = 'EXTRA_TRANSACTIONS'
WHERE type IN ('TRANSACTIONS', 'transactions');

UPDATE addons
SET type = 'EXTRA_API_CALLS'
WHERE type IN ('API_CALLS', 'api_calls');

UPDATE addons
SET type = 'EXTRA_USERS'
WHERE type IN ('USERS', 'users');

UPDATE addons
SET type = 'EXTRA_REPORTS'
WHERE type IN ('REPORTS', 'reports');

UPDATE addons
SET type = 'PRIORITY_SUPPORT'
WHERE type = 'CUSTOM' AND name LIKE '%Priority Support%';

-- 4. Update addon_catalog table
UPDATE addon_catalog
SET type = 'EXTRA_STORAGE'
WHERE type IN ('STORAGE', 'storage');

UPDATE addon_catalog
SET type = 'EXTRA_TRANSACTIONS'
WHERE type IN ('TRANSACTIONS', 'transactions');

UPDATE addon_catalog
SET type = 'EXTRA_API_CALLS'
WHERE type IN ('API_CALLS', 'api_calls');

UPDATE addon_catalog
SET type = 'EXTRA_USERS'
WHERE type IN ('USERS', 'users');

UPDATE addon_catalog
SET type = 'EXTRA_REPORTS'
WHERE type IN ('REPORTS', 'reports');

UPDATE addon_catalog
SET type = 'PRIORITY_SUPPORT'
WHERE type = 'CUSTOM' AND name LIKE '%Priority Support%';

-- Verify changes
SELECT 'Subscriptions' as table_name, tier, COUNT(*) as count
FROM subscriptions
GROUP BY tier
UNION ALL
SELECT 'Subscription Plans' as table_name, tier, COUNT(*) as count
FROM subscription_plans
GROUP BY tier
UNION ALL
SELECT 'Addons' as table_name, type, COUNT(*) as count
FROM addons
GROUP BY type
UNION ALL
SELECT 'Addon Catalog' as table_name, type, COUNT(*) as count
FROM addon_catalog
GROUP BY type;
