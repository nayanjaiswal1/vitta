/**
 * Validation script to ensure frontend and backend subscription configs are in sync
 * Run with: npx ts-node scripts/validate-subscription-config.ts
 */

import * as fs from 'fs';
import * as path from 'path';

const BACKEND_CONFIG = path.join(__dirname, '../backend/src/common/config/subscription-config.ts');
const FRONTEND_CONFIG = path.join(__dirname, '../frontend/src/config/subscription-config.ts');

interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

function validateConfigs(): ValidationResult {
  const result: ValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
  };

  // Check if both files exist
  if (!fs.existsSync(BACKEND_CONFIG)) {
    result.errors.push(`Backend config not found: ${BACKEND_CONFIG}`);
    result.valid = false;
    return result;
  }

  if (!fs.existsSync(FRONTEND_CONFIG)) {
    result.errors.push(`Frontend config not found: ${FRONTEND_CONFIG}`);
    result.valid = false;
    return result;
  }

  const backendContent = fs.readFileSync(BACKEND_CONFIG, 'utf-8');
  const frontendContent = fs.readFileSync(FRONTEND_CONFIG, 'utf-8');

  // Extract enum definitions
  const extractEnum = (content: string, enumName: string): string[] => {
    const regex = new RegExp(`export enum ${enumName}\\s*{([^}]*)}`, 's');
    const match = content.match(regex);
    if (!match) return [];

    return match[1]
      .split(',')
      .map((line) => line.trim().split('=')[0].trim())
      .filter((line) => line && !line.startsWith('//'));
  };

  // Validate SubscriptionTier enum
  const backendTiers = extractEnum(backendContent, 'SubscriptionTier');
  const frontendTiers = extractEnum(frontendContent, 'SubscriptionTier');

  if (JSON.stringify(backendTiers) !== JSON.stringify(frontendTiers)) {
    result.errors.push('SubscriptionTier enums do not match between frontend and backend');
    result.errors.push(`  Backend: ${backendTiers.join(', ')}`);
    result.errors.push(`  Frontend: ${frontendTiers.join(', ')}`);
    result.valid = false;
  }

  // Validate FeatureFlag enum
  const backendFeatures = extractEnum(backendContent, 'FeatureFlag');
  const frontendFeatures = extractEnum(frontendContent, 'FeatureFlag');

  if (JSON.stringify(backendFeatures.sort()) !== JSON.stringify(frontendFeatures.sort())) {
    result.errors.push('FeatureFlag enums do not match between frontend and backend');

    const backendSet = new Set(backendFeatures);
    const frontendSet = new Set(frontendFeatures);

    const onlyInBackend = backendFeatures.filter((f) => !frontendSet.has(f));
    const onlyInFrontend = frontendFeatures.filter((f) => !backendSet.has(f));

    if (onlyInBackend.length > 0) {
      result.errors.push(`  Only in backend: ${onlyInBackend.join(', ')}`);
    }
    if (onlyInFrontend.length > 0) {
      result.errors.push(`  Only in frontend: ${onlyInFrontend.join(', ')}`);
    }

    result.valid = false;
  }

  // Validate AddonType enum
  const backendAddons = extractEnum(backendContent, 'AddonType');
  const frontendAddons = extractEnum(frontendContent, 'AddonType');

  if (JSON.stringify(backendAddons) !== JSON.stringify(frontendAddons)) {
    result.errors.push('AddonType enums do not match between frontend and backend');
    result.errors.push(`  Backend: ${backendAddons.join(', ')}`);
    result.errors.push(`  Frontend: ${frontendAddons.join(', ')}`);
    result.valid = false;
  }

  // Check for TIER_LIMITS consistency (basic check)
  const backendHasTierLimits = backendContent.includes('export const TIER_LIMITS');
  const frontendHasTierLimits = frontendContent.includes('export const TIER_LIMITS');

  if (backendHasTierLimits !== frontendHasTierLimits) {
    result.errors.push('TIER_LIMITS definition mismatch');
    result.valid = false;
  }

  // Check for FEATURE_ACCESS consistency
  const backendHasFeatureAccess = backendContent.includes('export const FEATURE_ACCESS');
  const frontendHasFeatureAccess = frontendContent.includes('export const FEATURE_ACCESS');

  if (backendHasFeatureAccess !== frontendHasFeatureAccess) {
    result.errors.push('FEATURE_ACCESS definition mismatch');
    result.valid = false;
  }

  // Check for ADDON_EFFECTS consistency
  const backendHasAddonEffects = backendContent.includes('export const ADDON_EFFECTS');
  const frontendHasAddonEffects = frontendContent.includes('export const ADDON_EFFECTS');

  if (backendHasAddonEffects !== frontendHasAddonEffects) {
    result.errors.push('ADDON_EFFECTS definition mismatch');
    result.valid = false;
  }

  // Check for helper functions
  const helperFunctions = [
    'hasFeatureAccess',
    'getRequiredTier',
    'getTierFeatures',
    'getTierLimits',
    'calculateEffectiveLimits',
    'isLimitExceeded',
    'isTierHigherOrEqual',
    'getNextTier',
    'getUpgradeFeatures',
  ];

  for (const func of helperFunctions) {
    const inBackend = backendContent.includes(`export function ${func}`);
    const inFrontend = frontendContent.includes(`export function ${func}`);

    if (inBackend !== inFrontend) {
      result.errors.push(`Helper function ${func} missing in ${inBackend ? 'frontend' : 'backend'}`);
      result.valid = false;
    }
  }

  // Warnings for potential issues
  if (backendContent.length !== frontendContent.length) {
    const diff = Math.abs(backendContent.length - frontendContent.length);
    if (diff > 500) {
      result.warnings.push(
        `File sizes differ significantly (${diff} characters). Ensure configs are truly in sync.`
      );
    }
  }

  return result;
}

// Run validation
console.log('🔍 Validating subscription configuration consistency...\n');

const result = validateConfigs();

if (result.errors.length > 0) {
  console.log('❌ Validation FAILED\n');
  console.log('Errors:');
  result.errors.forEach((error) => console.log(`  - ${error}`));
  console.log();
}

if (result.warnings.length > 0) {
  console.log('⚠️  Warnings:');
  result.warnings.forEach((warning) => console.log(`  - ${warning}`));
  console.log();
}

if (result.valid && result.errors.length === 0) {
  console.log('✅ Validation PASSED');
  console.log('Frontend and backend subscription configs are in sync!\n');
  process.exit(0);
} else {
  console.log('\n❌ Please fix the errors above to ensure config consistency.\n');
  process.exit(1);
}
