# Document Upload Debugging Guide

## Issue Description
The `/api/chat/upload-document` endpoint returns a 400 Bad Request when called from the frontend UI.

## Endpoint Details

**URL:** `POST http://localhost:3000/api/chat/upload-document`

**Location:** `backend/src/modules/chat/chat.controller.ts:144`

**Requirements:**
- Valid JWT authentication (httpOnly cookie)
- Multipart form data with file
- File size: max 10MB
- Allowed types: JPG, PNG, PDF

## Common Issues & Solutions

### 1. Authentication Issues (401 Unauthorized)

**Symptom:** Response status 401, message "Invalid or expired token"

**Causes:**
- Not logged in
- Session expired
- Cookie not being sent from frontend

**Solutions:**
```bash
# Check if you're logged in
# Open browser DevTools → Application → Cookies → localhost:3000
# Look for: access_token, refresh_token cookies

# If missing, log in first:
# Go to http://localhost:5173/login
```

### 2. No File Uploaded (400 Bad Request)

**Symptom:** "No file uploaded" error

**Cause:** The `file` field is missing in the form data

**Check:**
```javascript
// In browser DevTools → Network → upload-document request
// Check Form Data section, should see:
// file: (binary)
// conversationId: uuid (optional)
// provider: gemini/openai/ocr_space (optional)
```

**Solution:**
```typescript
// Ensure file is appended correctly
const formData = new FormData();
formData.append('file', file); // 'file' must match backend @UploadedFile()
```

### 3. Invalid File Type (400 Bad Request)

**Symptom:** "Invalid file type. Only JPG, PNG, and PDF files are allowed."

**Allowed MIME types:**
- `image/jpeg`
- `image/jpg`
- `image/png`
- `application/pdf`

**Check file:**
```javascript
console.log('File type:', file.type);
console.log('File name:', file.name);
```

### 4. File Too Large (400 Bad Request)

**Symptom:** "File size exceeds 10MB limit"

**Limits:**
- Chat upload: 10MB (backend/src/modules/chat/chat.controller.ts:174)
- Document processing: 50MB for PDFs (Gemini limit)

**Check:**
```javascript
console.log('File size:', (file.size / 1024 / 1024).toFixed(2), 'MB');
```

### 5. Provider Configuration Issues

**Symptom:** "Provider GEMINI is not available for FREE tier"

**Provider Access by Tier:**
| Tier | Available Providers |
|------|---------------------|
| FREE | OCR_SPACE |
| BASIC | OCR_SPACE, GEMINI |
| PREMIUM | OCR_SPACE, GEMINI, OPENAI |

**Solution:**
- Check user subscription tier
- Use appropriate provider or upgrade subscription

### 6. Missing Gemini API Key

**Symptom:** "Gemini API key is not configured"

**Solution:**
```bash
# Add to backend/.env
GEMINI_API_KEY=AIzaSyD...your-key-here

# Restart backend
cd backend
npm run start:dev
```

### 7. CORS Issues

**Symptom:** Request blocked by CORS policy

**Check:**
```bash
# In backend/.env
FRONTEND_URL=http://localhost:5173
CORS_ORIGIN=http://localhost:5173

# Ensure frontend is running on port 5173
```

## Debugging Steps

### Step 1: Check Authentication

Open browser DevTools → Console:
```javascript
// Check if cookies exist
document.cookie.includes('access_token')
```

If false, you need to log in first.

### Step 2: Inspect Network Request

1. Open browser DevTools → Network tab
2. Try uploading a document
3. Find the `upload-document` request
4. Check:
   - **Request Headers:** Should include Cookie with access_token
   - **Request Payload/Form Data:** Should show file and provider
   - **Response:** Check status code and error message

### Step 3: Check Backend Logs

```bash
# If using Docker
docker-compose logs -f backend | grep upload-document

# If running locally
# Check the terminal where npm run start:dev is running
```

Look for error messages from:
- `ChatController.uploadDocument`
- `ChatService.processDocument`
- `DocumentProcessingService.processDocument`
- `GeminiService.processDocument`

### Step 4: Test with curl

```bash
# First, get your access token from browser cookies
# DevTools → Application → Cookies → access_token

# Test the endpoint
curl -X POST http://localhost:3000/api/chat/upload-document \
  -H "Cookie: access_token=YOUR_TOKEN_HERE" \
  -F "file=@/path/to/your/receipt.jpg" \
  -F "provider=gemini" \
  -v
```

### Step 5: Check File Input

In the frontend code, verify:

```typescript
// 1. File input ref is connected
<input
  ref={fileInputRef}
  type="file"
  accept=".jpg,.jpeg,.png,.pdf"
  onChange={(e) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelected(file);
  }}
/>

// 2. File is passed correctly to API
const handleFileSelected = async (file: File) => {
  console.log('Selected file:', {
    name: file.name,
    type: file.type,
    size: file.size
  });

  await chatApi.uploadDocument(file, conversationId, accountId, provider);
};
```

## Expected Successful Response

```json
{
  "success": true,
  "extractedData": {
    "merchantName": "Whole Foods Market",
    "date": "2025-01-15",
    "amount": 87.54,
    "currency": "USD",
    "tax": 7.54,
    "category": "groceries",
    "items": [
      { "name": "Organic Bananas", "price": 3.99, "quantity": 2 }
    ]
  },
  "requestId": "uuid",
  "responseId": "uuid",
  "provider": "GEMINI",
  "confidence": 0.92,
  "fileInfo": {
    "fileName": "receipt.jpg",
    "filePath": "/uploads/...",
    "mimeType": "image/jpeg",
    "size": 1234567
  },
  "conversationId": "uuid"
}
```

## Common Frontend Issues

### Issue: File not being sent

**Problem in AIChatbot.tsx:**
```typescript
// WRONG - file might be null
uploadDocumentMutation.mutateAsync({ file });

// RIGHT - check file exists
if (!file) {
  console.error('No file selected');
  return;
}
uploadDocumentMutation.mutateAsync({ file, provider });
```

### Issue: FormData not configured correctly

**Check api.ts:**
```typescript
// The 'file' key MUST match backend @UploadedFile()
formData.append('file', file); // ✅ Correct

// Don't set Content-Type header manually - browser sets it automatically with boundary
return api.post('/chat/upload-document', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }, // ❌ Remove this!
});

// CORRECT VERSION:
return api.post('/chat/upload-document', formData);
// Axios automatically sets Content-Type: multipart/form-data with boundary
```

### Issue: Provider validation

**Check provider value:**
```typescript
// Valid values (case-sensitive):
const validProviders = ['OPENAI', 'GEMINI', 'OCR_SPACE'];

// If using lowercase, convert:
formData.append('provider', provider.toUpperCase());
```

## Testing Checklist

- [ ] User is logged in (check cookies)
- [ ] File is selected and not null
- [ ] File type is JPG/PNG/PDF
- [ ] File size is under 10MB
- [ ] Backend server is running (port 3000)
- [ ] Frontend server is running (port 5173)
- [ ] Gemini API key is configured (if using GEMINI provider)
- [ ] CORS is configured correctly
- [ ] User tier allows selected provider
- [ ] Network request shows file in form data
- [ ] Cookies are included in request

## Quick Fixes

### Fix 1: Remove Content-Type header

```typescript
// frontend/src/services/api.ts
uploadDocument: (file: File, conversationId?: string, accountId?: string, provider?: string) => {
  const formData = new FormData();
  formData.append('file', file);
  if (conversationId) formData.append('conversationId', conversationId);
  if (accountId) formData.append('accountId', accountId);
  if (provider) formData.append('provider', provider);

  // Remove Content-Type header - let browser set it automatically
  return api.post('/chat/upload-document', formData);
},
```

### Fix 2: Add error logging

```typescript
// frontend/src/components/ai-chatbot/AIChatbot.tsx
const uploadDocumentMutation = useMutation({
  mutationFn: ({ file, provider }: { file: File; provider?: string }) => {
    console.log('Uploading file:', {
      name: file.name,
      type: file.type,
      size: file.size,
      provider
    });
    setProcessingStage('uploading');
    return chatApi.uploadDocument(file, activeConversationId || undefined, undefined, provider);
  },
  onError: (error: any) => {
    console.error('Upload error:', error.response?.data || error.message);
    console.error('Full error:', error);
    // ... rest of error handling
  },
});
```

### Fix 3: Verify file input

```tsx
<input
  ref={fileInputRef}
  type="file"
  accept="image/jpeg,image/jpg,image/png,application/pdf"
  style={{ display: 'none' }}
  onChange={(e) => {
    const file = e.target.files?.[0];
    console.log('File selected:', file);
    if (file) {
      handleFileSelected(file, selectedProvider);
    }
    // Reset input so same file can be selected again
    e.target.value = '';
  }}
/>
```

## Still Having Issues?

1. **Check backend terminal for errors**
2. **Check browser console for errors**
3. **Check Network tab for request/response details**
4. **Enable debug logging:**

```typescript
// frontend/src/services/api.ts - Add request logging
api.interceptors.request.use(
  (config) => {
    console.log('API Request:', {
      method: config.method,
      url: config.url,
      headers: config.headers,
      data: config.data
    });
    config.withCredentials = true;
    return config;
  },
  (error) => Promise.reject(error),
);
```

5. **Check database for user subscription:**
```sql
SELECT id, email, "subscriptionTier" FROM users WHERE id = 'your-user-id';
```

## Contact Support

If the issue persists:
1. Provide the exact error message
2. Include browser console logs
3. Include network request/response details
4. Include backend logs
5. Specify which provider you're using
6. Confirm your subscription tier
