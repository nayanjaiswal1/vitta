# @flagforge/backend

**NestJS backend package for FlagForge feature flags**

[![npm version](https://badge.fury.io/js/@flagforge/backend.svg)](https://badge.fury.io/js/@flagforge/backend)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

NestJS module that provides feature flag endpoints compatible with `flagforge-react`.

---

## Installation

```bash
npm install @flagforge/backend
```

### Peer Dependencies

```bash
npm install @nestjs/common @nestjs/core @nestjs/typeorm typeorm rxjs
```

---

## Quick Start

### 1. Import the module in your NestJS app

```ts
// app.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FlagForgeModule } from '@flagforge/backend';
import { FeatureFlag } from './entities/feature-flag.entity';
import { TierFeatureAccess } from './entities/tier-feature-access.entity';
import { UserFeatureOverride } from './entities/user-feature-override.entity';
import { User } from './entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({ ... }),
    TypeOrmModule.forFeature([
      FeatureFlag,
      TierFeatureAccess,
      UserFeatureOverride,
      User,
    ]),
    FlagForgeModule.forRoot({
      featureFlag: FeatureFlag,
      tierFeatureAccess: TierFeatureAccess,
      userFeatureOverride: UserFeatureOverride,
      user: User,
    }),
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
```

### 2. Ensure JWT auth is set up

The controller expects `req.user.id` to be populated by your JWT guard.

---

## API Endpoints

### GET `/api/flags`

Returns all feature flags for the authenticated user.

**Response:**
```json
{
  "AI_ASSISTANT": true,
  "NEW_DASHBOARD": false,
  "EXPORT_REPORTS": true
}
```

### GET `/api/flags/enabled`

Returns only enabled flag keys.

**Response:**
```json
["AI_ASSISTANT", "EXPORT_REPORTS"]
```

### GET `/api/flags/check/:featureKey`

Check if a specific feature is enabled.

**Response:**
```json
{
  "featureKey": "AI_ASSISTANT",
  "enabled": true
}
```

### POST `/api/flags/check`

Check multiple features at once.

**Request:**
```json
{
  "featureKeys": ["AI_ASSISTANT", "NEW_DASHBOARD"]
}
```

**Response:**
```json
{
  "results": {
    "AI_ASSISTANT": true,
    "NEW_DASHBOARD": false
  }
}
```

### POST `/api/flags/refresh-cache`

Manually refresh the feature flag cache.

---

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `featureFlag` | Entity | Required | FeatureFlag entity |
| `tierFeatureAccess` | Entity | Required | TierFeatureAccess entity |
| `userFeatureOverride` | Entity | Required | UserFeatureOverride entity |
| `user` | Entity | Required | User entity |
| `apiPath` | string | `/api/flags` | API URL path |
| `cacheTtl` | number | `300000` | Cache TTL in ms |
| `enableController` | boolean | `true` | Enable the controller |

---

## Usage with flagforge-react

```tsx
// main.tsx
import { FlagProvider } from "flagforge-react";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <FlagProvider apiUrl="/api/flags/">
    <App />
  </FlagProvider>
);
```

---

## Entity Requirements

Your entities must have these fields:

### FeatureFlag
- `id`: string (UUID)
- `key`: string (unique)
- `name`: string
- `isActive`: boolean
- `tierAccess`: Relation to TierFeatureAccess

### TierFeatureAccess
- `id`: string (UUID)
- `featureFlagId`: string
- `tier`: string (SubscriptionTier)
- `isEnabled`: boolean

### UserFeatureOverride
- `id`: string (UUID)
- `userId`: string
- `featureFlagId`: string
- `isEnabled`: boolean
- `expiresAt`: Date (optional)

### User
- `id`: string (UUID)
- `subscriptionTier`: string

---

## License

MIT — [Nayan Jaiswal](mailto:219388445+nayanjaiswal1@users.noreply.github.com)
