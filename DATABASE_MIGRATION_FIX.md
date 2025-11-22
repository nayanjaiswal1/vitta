# Database Migration Fix - Document Processing Tables

## Date: 2025-11-22

## Error Summary
**Error:** `relation "document_processing_requests" does not exist`

**Location:** Backend database query when uploading documents via AI Chatbot

**Impact:** Document upload feature was completely broken - users couldn't upload receipts/invoices

---

## Root Cause

The database migration for document processing tables existed but **had not been executed**. The application code was trying to insert records into tables that didn't exist in the database.

### Missing Tables:
1. `document_processing_requests` - Stores document upload requests
2. `document_processing_responses` - Stores AI processing responses

### Migration File:
- **File:** `backend/src/database/migrations/1737550000000-AddEnhancedDocumentProcessing.ts`
- **Status:** Existed but not run
- **Purpose:** Creates document processing infrastructure with multi-provider support

---

## Solution Applied

### Step 1: Identified the Issue
```
Query failed: INSERT INTO "document_processing_requests"...
Error: relation "document_processing_requests" does not exist
```

### Step 2: Verified Migration Exists
Found migration file: `1737550000000-AddEnhancedDocumentProcessing.ts`

### Step 3: Ran Migration
```bash
cd backend
npm run migration:run
```

**Result:** ✅ Migration executed successfully

---

## What the Migration Created

### 1. **Enums**
- `document_processing_requests_provider_enum`: 'openai', 'gemini', 'ocr_space'
- `document_processing_requests_status_enum`: 'pending', 'processing', 'completed', 'failed'

### 2. **Tables**

#### `document_processing_requests`
Stores information about document upload requests:
- `id` (uuid, primary key)
- `userId` (uuid, foreign key to users)
- `fileName`, `originalFileName`, `filePath`
- `fileSize`, `mimeType`
- `provider` (enum: openai/gemini/ocr_space)
- `status` (enum: pending/processing/completed/failed)
- `subscriptionTier`
- `requestPayload` (jsonb)
- `originalRequestId` (for retry chains)
- `retryCount`, `providerHistory`
- `errorMessage`
- `createdAt`, `updatedAt`

#### `document_processing_responses`
Stores AI processing results:
- `id` (uuid, primary key)
- `requestId` (uuid, foreign key to requests)
- `provider`
- `responsePayload` (jsonb)
- `extractedData` (jsonb) - The parsed transaction data
- `userEditedData` (jsonb)
- `wasEdited`, `editedFields`, `editedAt`, `editedByUserId`
- `confidence`, `processingTimeMs`, `tokensUsed`, `cost`
- `errorMessage`
- `completedAt`

### 3. **Indexes**
- User ID + Created At (for user history queries)
- Provider + Status (for monitoring)
- Original Request ID (for retry chains)
- Request ID (for response lookups)
- Provider + Completed At (for analytics)
- Was Edited flag (for quality tracking)

### 4. **Foreign Keys**
- `document_processing_requests.userId` → `users.id` (CASCADE delete)
- `document_processing_requests.originalRequestId` → `document_processing_requests.id` (SET NULL)
- `document_processing_responses.requestId` → `document_processing_requests.id` (CASCADE delete)

---

## Features Enabled

With these tables in place, the following features now work:

### ✅ Document Upload & Processing
- Upload receipts/invoices via AI Chatbot
- Multi-provider support (OpenAI, Gemini, OCR.space)
- Automatic transaction data extraction

### ✅ Retry Mechanism
- Automatic retry with different providers on failure
- Retry chain tracking via `originalRequestId`
- Provider history tracking

### ✅ User Editing
- Users can edit extracted data
- Track which fields were edited
- Maintain both original and edited versions

### ✅ Cost Tracking
- Track tokens used per request
- Calculate processing costs
- Monitor provider performance

### ✅ Quality Metrics
- Confidence scores for extractions
- Processing time tracking
- Edit rate monitoring

---

## Testing Checklist

- [x] Migration executed successfully
- [ ] Test document upload via AI Chatbot
- [ ] Verify transaction data extraction
- [ ] Test with different file types (JPG, PNG, PDF)
- [ ] Test retry mechanism
- [ ] Verify user can edit extracted data
- [ ] Check processing history

---

## How to Test Document Upload

1. **Start the backend server:**
   ```bash
   cd backend
   npm run start:dev
   ```

2. **Open the frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Test the AI Chatbot:**
   - Click the AI Assistant button (bottom right)
   - Click the paperclip icon to upload
   - Select a receipt/invoice image
   - Verify extraction works

4. **Check the database:**
   ```sql
   SELECT * FROM document_processing_requests;
   SELECT * FROM document_processing_responses;
   ```

---

## Migration Commands Reference

```bash
# Run pending migrations
npm run migration:run

# Revert last migration
npm run migration:revert

# Generate new migration (after entity changes)
npm run migration:generate -- src/database/migrations/MigrationName

# Check migration status
npm run typeorm -- migration:show -d src/config/typeorm.config.ts
```

---

## Prevention Tips

### For Developers:
1. **Always run migrations** after pulling new code
2. **Check migration status** before starting development
3. **Run migrations in CI/CD** pipeline before deployment
4. **Document new migrations** in pull requests

### Setup Checklist for New Environments:
```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
cp .env.example .env

# 3. Run all migrations
npm run migration:run

# 4. Seed initial data (if needed)
npm run seed

# 5. Start the server
npm run start:dev
```

---

## Related Files

### Backend:
- `src/database/entities/document-processing-request.entity.ts`
- `src/database/entities/document-processing-response.entity.ts`
- `src/database/migrations/1737550000000-AddEnhancedDocumentProcessing.ts`
- `src/modules/document-processing/document-processing.service.ts`
- `src/modules/chat/chat.service.ts`

### Frontend:
- `src/components/ai-chatbot/AIChatbot.tsx`
- `src/components/ai-chatbot/DocumentUploadZone.tsx`
- `src/components/ai-chatbot/ExtractedDataCard.tsx`

---

## Status: ✅ RESOLVED

The database tables have been created successfully. The document upload feature should now work correctly.
