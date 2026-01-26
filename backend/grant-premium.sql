-- Grant premium subscription to 219388445+nayanjaiswal1@users.noreply.github.com

-- First, find the user ID
-- Then update or insert subscription

-- Update existing subscription or insert new one
INSERT INTO subscriptions (id, "userId", tier, status, "currentPeriodStart", "currentPeriodEnd", "createdAt", "updatedAt")
SELECT
  gen_random_uuid(),
  u.id,
  'premium',
  'active',
  NOW(),
  NOW() + INTERVAL '1 year',
  NOW(),
  NOW()
FROM users u
WHERE u.email = '219388445+nayanjaiswal1@users.noreply.github.com'
  AND NOT EXISTS (
    SELECT 1 FROM subscriptions s WHERE s."userId" = u.id
  )
ON CONFLICT DO NOTHING;

-- Update existing subscription
UPDATE subscriptions s
SET
  tier = 'premium',
  status = 'active',
  "currentPeriodStart" = NOW(),
  "currentPeriodEnd" = NOW() + INTERVAL '1 year',
  "updatedAt" = NOW()
FROM users u
WHERE s."userId" = u.id
  AND u.email = '219388445+nayanjaiswal1@users.noreply.github.com';

-- Verify the change
SELECT u.email, u."firstName", u."lastName", s.tier, s.status, s."currentPeriodEnd"
FROM users u
LEFT JOIN subscriptions s ON s."userId" = u.id
WHERE u.email = '219388445+nayanjaiswal1@users.noreply.github.com';
