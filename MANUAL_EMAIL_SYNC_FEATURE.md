# Manual Email Sync Trigger - Implementation Summary

## Overview
Added the ability for users to manually trigger email synchronization from multiple locations in the application, in addition to the automated daily sync at 2 AM.

---

## ✅ Features Implemented

### 1. **Sync All Connections Support**
Users can now sync all their active email connections at once, instead of syncing them one by one.

### 2. **Multiple Trigger Points**
Users can trigger email sync from:
- **Email Page**: "Sync All Accounts" button + individual "Sync Now" per connection
- **Transactions Page**: "Sync Emails" button (appears only if user has email connections)

### 3. **Smart Notifications**
Enhanced toast notifications that show:
- Number of transactions found
- Number of emails processed
- Number of accounts synced (for sync all)
- Appropriate messages for different scenarios (found transactions, no transactions, no emails)

---

## 📁 Files Modified

### Backend (2 files)

#### 1. `backend/src/modules/email/dto/email.dto.ts`
**Changes:**
- Made `connectionId` optional in `SyncEmailDto`
- Added API documentation: "If not provided, syncs all active connections"

```typescript
export class SyncEmailDto {
  @ApiPropertyOptional({
    example: 'uuid',
    description: 'Connection ID to sync. If not provided, syncs all active connections.'
  })
  @IsOptional()
  @IsString()
  connectionId?: string;
  // ... other fields
}
```

#### 2. `backend/src/modules/email/email.service.ts`
**Changes:**
- Updated `syncEmails()` to detect when `connectionId` is missing and call `syncAllConnections()`
- Added new private method `syncAllConnections()`:
  - Queries all active email connections for the user
  - Iterates through each connection and syncs individually
  - Aggregates results (total emails processed, total transactions saved)
  - Returns comprehensive summary with per-connection results

**syncAllConnections() Return Structure:**
```typescript
{
  success: true,
  message: "Synced 3 connection(s)",
  connectionsProcessed: 3,
  totalEmailsProcessed: 25,
  totalTransactionsSaved: 8,
  results: [
    {
      connectionId: "uuid-1",
      email: "user@gmail.com",
      emailsProcessed: 10,
      transactionsSaved: 3,
      // ... other result fields
    },
    // ... more results
  ]
}
```

### Frontend (3 files)

#### 3. `frontend/src/services/api.ts`
**Changes:**
- Updated `sync()` to accept optional `connectionId` parameter
- Added `syncAll()` helper method for clarity

```typescript
export const emailApi = {
  // ... other methods
  sync: (connectionId?: string) => api.post('/email/sync', connectionId ? { connectionId } : {}),
  syncAll: () => api.post('/email/sync', {}), // Sync all connections
};
```

#### 4. `frontend/src/features/email/pages/EmailPage.tsx`
**Changes:**
- Added `handleSyncAll()` function
- Updated `handleSync()` to accept optional connection ID
- Enhanced notification logic to handle both single and multi-connection sync results
- Added "Sync All Accounts" button in header (appears only when connections exist)

**UI Updates:**
```tsx
{/* Action Buttons */}
<div className="flex justify-end gap-3">
  {connections?.data?.length > 0 && (
    <button onClick={handleSyncAll} disabled={syncMutation.isPending}>
      <RefreshCw className={syncMutation.isPending ? 'animate-spin' : ''} />
      Sync All Accounts
    </button>
  )}
  <button onClick={() => setIsModalOpen(true)}>
    <Plus /> Connect Email Account
  </button>
</div>
```

**Enhanced Notifications:**
- Single connection: "Found 5 new transactions from 12 emails"
- Multiple connections: "Found 5 new transactions from 12 emails across 3 accounts"
- No transactions: "Scanned 8 emails, but no new transactions found"
- No emails: "No new emails to process in 2 accounts"

#### 5. `frontend/src/features/transactions/pages/TransactionsPage.tsx`
**Changes:**
- Added imports: `emailApi`, `Mail`, `RefreshCw` icons, `sonner` toast
- Added email connections query to check if user has connections
- Added `emailSyncMutation` with success/error handling
- Added "Sync Emails" button to PageHeader (conditional on having email connections)
- Button shows spinning RefreshCw icon when syncing

**Conditional Button Rendering:**
```tsx
buttons={[
  ...(hasEmailConnections ? [{
    label: 'Sync Emails',
    icon: emailSyncMutation.isPending ? RefreshCw : Mail,
    onClick: () => emailSyncMutation.mutate(),
    variant: 'secondary',
    disabled: emailSyncMutation.isPending,
    className: emailSyncMutation.isPending ? 'animate-spin' : '',
  }] : []),
  {
    label: 'Add Transaction',
    icon: Plus,
    onClick: () => navigate('/transactions/new'),
    variant: 'primary',
  },
]}
```

---

## 🔄 Complete User Flows

### Flow 1: Sync All from Email Page

```
1. User navigates to Email page (/email)
2. Sees list of connected email accounts
3. Clicks "Sync All Accounts" button at top
4. Button shows spinning icon
5. Backend syncs all active connections sequentially
6. Toast notification appears:
   "✅ Email Sync Complete
   Found 8 new transactions from 25 emails across 3 accounts"
7. Email connections list updates with new sync timestamps
8. Transactions page auto-refreshes (if open)
```

### Flow 2: Sync Individual from Email Page

```
1. User navigates to Email page (/email)
2. Sees individual email account cards
3. Clicks "Sync Now" on specific account
4. Backend syncs only that connection
5. Toast notification appears:
   "✅ Email Sync Complete
   Found 3 new transactions from 10 emails"
6. Connection card updates status and timestamp
```

### Flow 3: Sync from Transactions Page

```
1. User navigates to Transactions page (/transactions)
2. IF user has email connections:
   - Sees "Sync Emails" button next to "Add Transaction"
3. Clicks "Sync Emails"
4. Backend syncs all active connections
5. Toast notification appears with results
6. Transaction list auto-refreshes with new transactions
7. Email source icons appear on new transactions
```

---

## 🎨 UI/UX Enhancements

### Visual Feedback
- **Loading States**: Spinning refresh icon during sync
- **Disabled States**: Buttons disabled during sync to prevent duplicate requests
- **Success States**: Green toast with transaction count
- **Info States**: Blue toast when no transactions found
- **Error States**: Red toast with error message

### Smart Button Display
- **Email Page**:
  - "Sync All" button only appears when connections exist
  - Individual "Sync Now" buttons always visible per connection
- **Transactions Page**:
  - "Sync Emails" button only appears when user has email connections
  - Prevents clutter for users without email setup

### Toast Notification Intelligence
- Different messages for different scenarios
- Pluralization handled correctly ("1 transaction" vs "2 transactions")
- Shows account count for multi-account sync
- 5-second duration for success (longer read time)
- Standard duration for info/errors

---

## 🔧 Backend Logic

### Sync Decision Tree

```
POST /email/sync
├─ connectionId provided?
│  ├─ YES → Sync single connection
│  │  ├─ Validate connection exists and active
│  │  ├─ Fetch emails from Gmail API
│  │  ├─ Parse transactions
│  │  ├─ Save to database
│  │  └─ Return single connection result
│  │
│  └─ NO → Sync all connections
│     ├─ Query all active connections for user
│     ├─ For each connection:
│     │  ├─ Call syncEmails(userId, { connectionId })
│     │  ├─ Aggregate results
│     │  └─ Handle errors gracefully
│     └─ Return aggregated results
```

### Error Handling
- **Per-Connection Errors**: If one connection fails, others continue
- **Results Array**: Includes both successful and failed syncs
- **User Feedback**: Shows which connections failed (if any)

---

## 📊 API Response Structures

### Single Connection Sync Response
```json
{
  "success": true,
  "emailsProcessed": 10,
  "transactionsSaved": 3,
  "transactionsExtracted": 3,
  "ordersExtracted": 0,
  "transactions": [
    {
      "id": "uuid",
      "description": "Amazon Purchase",
      "amount": 49.99,
      "source": "email",
      "metadata": {
        "emailMessageId": "uuid",
        "confidence": 0.92
      }
    }
  ]
}
```

### All Connections Sync Response
```json
{
  "success": true,
  "message": "Synced 3 connection(s)",
  "connectionsProcessed": 3,
  "totalEmailsProcessed": 25,
  "totalTransactionsSaved": 8,
  "results": [
    {
      "connectionId": "uuid-1",
      "email": "user1@gmail.com",
      "success": true,
      "emailsProcessed": 10,
      "transactionsSaved": 3
    },
    {
      "connectionId": "uuid-2",
      "email": "user2@gmail.com",
      "success": true,
      "emailsProcessed": 15,
      "transactionsSaved": 5
    },
    {
      "connectionId": "uuid-3",
      "email": "user3@gmail.com",
      "success": false,
      "error": "Token expired"
    }
  ]
}
```

---

## ✨ Key Benefits

### For Users
1. **Instant Gratification**: Don't wait for 2 AM cron job
2. **On-Demand Control**: Sync when you know you have new emails
3. **Convenience**: Sync from transactions page without navigating to email settings
4. **Visibility**: Clear feedback on what was synced and found

### For Developers
1. **Code Reuse**: `syncAllConnections()` reuses existing `syncEmails()` logic
2. **Consistency**: Same backend logic for manual and automated sync
3. **Flexibility**: Easy to add more trigger points in future
4. **Testability**: Can manually trigger sync for testing without waiting for cron

---

## 🧪 Testing Checklist

### Manual Testing

- [x] **Email Page - Sync All**
  - [ ] Click "Sync All Accounts" button
  - [ ] Verify spinning icon appears
  - [ ] Verify toast notification shows correct counts
  - [ ] Verify all connections update their sync timestamps
  - [ ] Verify new transactions appear in transactions list

- [x] **Email Page - Sync Individual**
  - [ ] Click "Sync Now" on specific connection
  - [ ] Verify only that connection updates
  - [ ] Verify toast shows single connection results

- [x] **Transactions Page - Sync Button**
  - [ ] Verify button appears only when email connections exist
  - [ ] Click "Sync Emails" button
  - [ ] Verify transaction list refreshes
  - [ ] Verify new email-sourced transactions appear with mail icon

- [x] **Error Scenarios**
  - [ ] Sync with expired token (should show error toast)
  - [ ] Sync with disconnected account (should skip)
  - [ ] Sync with no new emails (should show info toast)

- [x] **Edge Cases**
  - [ ] User with no email connections (button shouldn't appear on transactions page)
  - [ ] User with 1 connection (should work same as multiple)
  - [ ] Rapid clicking (button should disable during sync)

---

## 📝 Summary

**What Changed:**
- Backend now supports syncing all connections when `connectionId` is omitted
- Frontend has 3 sync trigger points: Email page (all + individual), Transactions page
- Smart notifications show appropriate messages for different scenarios
- UI conditionally shows sync buttons based on user's email connection status

**Impact:**
- Users can manually trigger email sync anytime, from anywhere
- Better UX with immediate feedback and clear progress indicators
- More flexible and user-friendly than relying solely on automated daily sync

**The email sync feature is now fully user-controllable!** 🎉
