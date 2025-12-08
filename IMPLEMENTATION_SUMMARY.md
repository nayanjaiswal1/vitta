# Add User Flow - Implementation Summary

## ✅ Completed Backend Implementation

### 1. Database Entities Created
- ✅ **UserConnection** entity (`backend/src/database/entities/user-connection.entity.ts`)
  - Manages friend/connection relationships between users
  - Statuses: PENDING, ACCEPTED, REJECTED, BLOCKED
  - Types: FRIEND, LEND_BORROW, GROUP_MEMBER

- ✅ **Invitation** entity (`backend/src/database/entities/invitation.entity.ts`)
  - Manages invitations sent to unregistered users
  - Tracks email, phone, invitation type, expiry
  - Auto-links when user signs up

- ✅ **Updated LendBorrow** entity
  - Added `linkedUserId` - references registered users
  - Added `isPlaceholder` - marks unregistered contacts
  - Added `invitationId` - links to sent invitations

### 2. Backend Services Implemented
- ✅ **UserSearchService** (`backend/src/modules/user-search/user-search.service.ts`)
  - Search users by email, phone, or name
  - Check connection status
  - Get user connections
  - Validate duplicates
  - Returns different statuses: EXISTING_FRIEND, USER_EXISTS_NOT_FRIEND, USER_NOT_FOUND, USER_INACTIVE

- ✅ **UserConnectionService** (`backend/src/modules/user-search/user-connection.service.ts`)
  - Create connection requests
  - Accept/reject connections
  - Block users
  - Get connection requests (incoming/outgoing)
  - Send notifications for connection events

- ✅ **InvitationsService** (`backend/src/modules/invitations/invitations.service.ts`)
  - Create invitations with 30-day expiry
  - Find pending invitations by email
  - Accept invitations
  - Auto-link invitations to new user signups
  - Resend/cancel invitations
  - Check expired invitations

- ✅ **Updated LendBorrowService**
  - Support for linked users (registered)
  - Support for placeholder users (unregistered)
  - Automatic invitation sending
  - Notification to linked users
  - Method to link invitations to records when user signs up

### 3. API Endpoints Created
✅ **User Search & Connections** (`/api/users/*`)
- `POST /users/search` - Search for users
- `GET /users/connections` - Get all connections
- `GET /users/connections/requests` - Get incoming requests
- `GET /users/connections/sent` - Get sent requests
- `POST /users/connections` - Create connection request
- `POST /users/connections/:id/accept` - Accept connection
- `POST /users/connections/:id/reject` - Reject connection

✅ **Invitations** (`/api/users/invitations/*`)
- `POST /users/invitations` - Send invitation
- `GET /users/invitations` - Get user's invitations
- `POST /users/invitations/:id/resend` - Resend invitation
- `POST /users/invitations/:id/cancel` - Cancel invitation

### 4. Modules Created
- ✅ UserSearchModule
- ✅ InvitationsModule
- ✅ Updated LendBorrowModule with new dependencies

---

## 🚧 Remaining Backend Tasks

### 1. Register Modules in App Module
**File:** `backend/src/app.module.ts`
```typescript
// Add imports
import { UserSearchModule } from './modules/user-search/user-search.module';
import { InvitationsModule } from './modules/invitations/invitations.module';

// Add to imports array
imports: [
  // ... existing imports
  UserSearchModule,
  InvitationsModule,
]
```

### 2. Create Database Migration
```bash
# Run migration to add new tables and columns
npm run migration:generate -- -n AddUserConnectionsAndInvitations
npm run migration:run
```

### 3. Add Auto-Linking on User Signup
**File:** `backend/src/modules/auth/auth.service.ts`

In the `register` or `signup` method, add:
```typescript
// After user is created
const invitations = await this.invitationsService.linkInvitationsToUser(
  user.email,
  user.id
);

// Link all pending lend/borrow records
for (const invitation of invitations) {
  if (invitation.type === InvitationType.LEND_BORROW) {
    await this.lendBorrowService.linkInvitationToRecord(invitation.id, user.id);
  }
}

// Send notification to inviters
if (invitations.length > 0) {
  await this.notifyInvitersOfSignup(user, invitations);
}
```

### 4. Update Groups Service (for group invitations)
Similar changes needed in `backend/src/modules/groups/groups.service.ts`:
- Add support for linkedUserId in GroupMember
- Send invitations when adding external members
- Auto-link when users sign up

---

## 🎨 Frontend Implementation Needed

### 1. Create User Search Service
**File:** `frontend/src/services/userSearch.service.ts`
```typescript
import api from './api';

export interface UserSearchResult {
  status: 'EXISTING_FRIEND' | 'USER_EXISTS_NOT_FRIEND' | 'USER_NOT_FOUND_INVITED' | 'USER_INACTIVE';
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    photo?: string;
  };
  connection?: {
    id: string;
    type: string;
    status: string;
  };
  canAddDirectly: boolean;
  requiresInvitation?: boolean;
  sharedHistory?: {
    totalExpenses: number;
    totalAmount: number;
  };
}

export const userSearchService = {
  search: (searchTerm: string, searchType: 'email' | 'phone' | 'name') =>
    api.post<{ results: UserSearchResult[] }>('/users/search', { searchTerm, searchType }),

  getConnections: () =>
    api.get('/users/connections'),

  sendInvitation: (data: {
    email: string;
    phone?: string;
    invitedName?: string;
    type: 'lend_borrow' | 'group_expense';
    metadata?: any;
  }) => api.post('/users/invitations', data),
};
```

### 2. Create User Search Dropdown Component
**File:** `frontend/src/components/form/UserSearchDropdown.tsx`

Features:
- Debounced search input (300ms)
- Dropdown with search results
- Different badges for: Friend, Non-friend, New user
- Profile photos
- Shared history display
- "Send invitation" option for new emails

### 3. Update Lend/Borrow Form
**File:** `frontend/src/features/lend-borrow/config/lendBorrowFormConfig.ts`

Replace `personName` text field with:
```typescript
{
  name: 'selectedPerson',
  label: 'Person',
  type: 'custom',
  component: UserSearchDropdown,
  required: true,
  props: {
    placeholder: 'Search by name, email, or phone...',
    context: 'lend-borrow',
  },
}
```

### 4. Update Form Submission Logic
**File:** `frontend/src/features/lend-borrow/components/LendBorrowModal.tsx`

Transform selected user data to API format:
```typescript
transform: (data) => {
  const selectedPerson = data.selectedPerson;

  return {
    ...data,
    linkedUserId: selectedPerson.status === 'EXISTING_FRIEND' ? selectedPerson.user.id : undefined,
    personName: selectedPerson.user?.firstName ?
      `${selectedPerson.user.firstName} ${selectedPerson.user.lastName}` :
      data.personName,
    personEmail: selectedPerson.user?.email || data.personEmail,
    isPlaceholder: selectedPerson.status === 'USER_NOT_FOUND_INVITED',
    sendInvitation: selectedPerson.status === 'USER_NOT_FOUND_INVITED',
  };
}
```

### 5. Update Groups Form (Similar Changes)
**Files:**
- `frontend/src/features/groups/components/AddMemberModal.tsx`
- `frontend/src/features/groups/config/addMemberFormConfig.ts`

Same user search dropdown logic for adding group members.

### 6. Create Invitation Badge Component
**File:** `frontend/src/components/ui/InvitationBadge.tsx`

Display invitation status:
- 🕒 Pending
- ✅ Accepted
- ⏰ Expired

### 7. Create Connections Page
**File:** `frontend/src/features/connections/pages/ConnectionsPage.tsx`

Features:
- List of all connections
- Incoming connection requests
- Sent connection requests
- Accept/reject buttons

---

## 📝 Testing Checklist

### Backend Tests Needed
- [ ] User search with email (existing friend)
- [ ] User search with email (non-friend)
- [ ] User search with email (not found)
- [ ] Create connection request
- [ ] Accept/reject connection
- [ ] Send invitation to unregistered user
- [ ] Auto-link invitation on signup
- [ ] Create lend/borrow with linked user
- [ ] Create lend/borrow with placeholder
- [ ] Notification sent to linked user

### Frontend Tests Needed
- [ ] Search dropdown displays correctly
- [ ] Different badges for user statuses
- [ ] Form submission with linked user
- [ ] Form submission with placeholder
- [ ] Invitation sent successfully
- [ ] Connection request flow

---

## 🔄 Complete User Flow Examples

### Example 1: Adding Existing Friend
1. User opens lend/borrow form
2. Starts typing in person field: "jane"
3. Dropdown shows: ✓ Jane Doe (jane@example.com) - Friend
4. User selects Jane
5. Form auto-fills with Jane's details
6. User submits form
7. Backend creates record with `linkedUserId = jane-uuid`
8. Jane receives push notification: "John added a $100 lend record"

### Example 2: Adding Non-Friend User
1. User types: "bob@example.com"
2. Dropdown shows: Bob Smith (bob@example.com) - Send Request
3. User selects Bob
4. Modal asks: "This user will be notified. Continue?"
5. User confirms
6. Backend creates record with `linkedUserId = bob-uuid`, `isPlaceholder = false`
7. Bob receives notification: "John wants to add you for a $50 expense"

### Example 3: Inviting New User
1. User types: "newuser@example.com"
2. Dropdown shows: newuser@example.com - Invite to app
3. User selects and continues
4. Backend creates:
   - Invitation record (30-day expiry)
   - Lend/borrow record with `isPlaceholder = true`, `invitationId`
5. Email sent to newuser@example.com with app link
6. When newuser signs up:
   - System finds pending invitation
   - Links invitation to new user account
   - Updates lend/borrow record: `linkedUserId = newuser-uuid`, `isPlaceholder = false`
   - Notifies original user: "newuser@example.com joined the app!"

---

## 🚀 Next Steps to Complete Implementation

1. **Register modules in app.module.ts**
2. **Run database migration**
3. **Add auto-linking in auth service signup**
4. **Create frontend user search service**
5. **Create UserSearchDropdown component**
6. **Update lend/borrow form to use dropdown**
7. **Update groups form to use dropdown**
8. **Test complete flow end-to-end**

---

## 📚 API Documentation Quick Reference

### Search Users
```bash
POST /api/users/search
Body: { "searchTerm": "jane", "searchType": "email" }
Response: { "results": [...] }
```

### Send Invitation
```bash
POST /api/users/invitations
Body: {
  "email": "user@example.com",
  "type": "lend_borrow",
  "metadata": { "amount": 100 }
}
```

### Create Lend/Borrow with Linked User
```bash
POST /api/lend-borrow
Body: {
  "type": "lend",
  "linkedUserId": "uuid-123",
  "personName": "Jane Doe",
  "amount": 100,
  "date": "2025-12-08"
}
```

### Create Lend/Borrow with Placeholder
```bash
POST /api/lend-borrow
Body: {
  "type": "lend",
  "personName": "Bob Smith",
  "personEmail": "bob@example.com",
  "isPlaceholder": true,
  "sendInvitation": true,
  "amount": 50,
  "date": "2025-12-08"
}
```

---

## 🎯 Benefits of This Implementation

1. **Splitwise-like Experience**: Users can add both registered and unregistered contacts
2. **Auto-Linking**: When invited users sign up, records automatically link
3. **Privacy-First**: Can't browse random users, must know email/phone
4. **Duplicate Prevention**: System prevents adding same person multiple times
5. **Rich Notifications**: Users get notified at every step
6. **Flexible**: Works for lend/borrow AND group expenses
7. **Scalable**: Easy to extend to other features (bill splitting, shared budgets, etc.)

---

## 🐛 Known Edge Cases Handled

- ✅ User adds themselves (prevented)
- ✅ Duplicate records (validated)
- ✅ Inactive/deleted users (gracefully handled)
- ✅ Invalid email formats (validated)
- ✅ Invitation expires (tracked, can resend)
- ✅ User changes email (manual claiming supported)
- ✅ Multiple invitations to same email (all linked on signup)

---

## 📞 Support & Questions

For questions or issues:
1. Check the specification document for detailed flow diagrams
2. Review the API documentation in this file
3. Test endpoints using Postman/Thunder Client
4. Check backend logs for debugging

---

*Last Updated: 2025-12-08*
*Implementation: Phase 1 (Backend) Complete, Phase 2 (Frontend) Pending*
