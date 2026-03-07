# Status of Invoice & Document Upload Flow

This document summarizes the current state, identified issues, and recommended fixes for the Invoice and Receipt upload system within the Finance Management System.

## 1. Executive Summary

While a functional "Invoice/Receipt" flow exists within the **AI Chatbot**, the primary "Upload Receipt/Invoice" feature in the **Transactions Page** is currently broken. It points to a non-existent backend endpoint and lacks a "Review & Confirm" step required for AI-extracted data.

## 2. Identified Issues

### A. Broken Endpoint (Ghost Route)

The `FileUploadModal` in the Transactions page (`frontend/src/features/transactions/components/FileUploadModal.tsx`) calls a non-existent endpoint.

- **Frontend Call:** `POST /api/transactions/parse-file` (via `transactionsApi.parseFile`)
- **Backend Status:** No such route exists in `TransactionsController`.
- **Result:** Users attempting to upload via the Transactions page will receive a `404 Not Found` error.

### B. Conceptual Inconsistency

The `FileUploadModal.tsx` suffers from an identity crisis:

- **UI Labeling:** "Upload Receipt/Invoice" (implies single document processing).
- **Code Logic:** The success handler expects a list of multiple transactions (e.g., `data.data?.transactions?.length`), which is the logic used for **Bank Statement Imports**, not single invoices.

### C. System Fragmentation

There are currently three disconnected ways the system handles document processing:

1.  **Working Flow (Chat):** `POST /api/chat/upload-document`. This is the most complete "Invoice/Receipt" flow. It extracts data using AI and presents it for user confirmation.
2.  **General Flow (Document Processing):** `POST /api/document-processing/process`. A generic endpoint for bank statements and documents, used internally by other services.
3.  **Import Flow (Mismatch):** `POST /api/import/parse`. This is designed for CSV/Excel data. It expects a JSON body with base64 content (`ParseFileDto`), while the UI sends `Multipart/FormData`.

### D. Missing Confirmation Step

The Transactions UI lacks a "Review & Confirm" interface. Unlike the Chatbot, which allows users to edit and verify extracted AI data (Merchant, Amount, Date) before saving, the Transactions page modal tries to save immediately, which is prone to AI extraction errors.

## 3. Recommended Fixes

### Step 1: Unify the Backend Endpoint

Implement `POST /api/transactions/parse-file` in the `TransactionsController` or alias it to use the `ChatService` / `DocumentProcessingService` logic.

### Step 2: Fix the Frontend UI Flow

Update `FileUploadModal.tsx` to:

1.  Show a "Processing/Analyzing" state while the AI is working.
2.  Display the **Extracted Data Card** (similar to the Chatbot) once parsing is complete.
3.  Require a "Confirm" click to actually save the transaction to the database.

### Step 3: Align Service Definitions

Ensure that `transactionsApi.parseFile` in `frontend/src/services/api.ts` is pointed to the correct, existing backend route (likely under the `chat` or `document-processing` prefix until unified).

---

## 4. Reference: Working Flows

| Feature                  | UI Component          | Backend Endpoint                             | Status             |
| :----------------------- | :-------------------- | :------------------------------------------- | :----------------- |
| **Chatbot Upload**       | `AIChatbot.tsx`       | `/api/chat/upload-document`                  | ✅ Functional      |
| **Statement Processing** | `StatementsPage.tsx`  | `/api/document-processing/process-statement` | ✅ Functional      |
| **Transactions Upload**  | `FileUploadModal.tsx` | `/api/transactions/parse-file`               | ❌ Broken (404)    |
| **CSV Import**           | `ImportModal.tsx`     | `/api/import/parse`                          | ⚠️ Format Mismatch |
