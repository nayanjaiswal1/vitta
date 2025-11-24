# Google Gemini Integration Setup Guide

This guide explains how to set up and use Google Gemini for AI-powered document processing in the Finance Management System.

## Overview

The FMS now uses **Google Gemini 2.5 Flash** for intelligent document processing, offering:

- **Native PDF Vision**: Process PDFs up to 1,000 pages (50MB) with native understanding
- **Superior Document Understanding**: Extract transaction data from receipts, invoices, and financial documents
- **Structured JSON Output**: Automatic extraction of merchant name, amount, date, items, and more
- **Cost-Effective**: Input $0.15/1M tokens, Output $0.60/1M tokens (significantly cheaper than GPT-4)
- **Multi-Format Support**: JPG, PNG, WEBP images and PDF documents

## Getting Your Gemini API Key

1. Visit [Google AI Studio](https://aistudio.google.com/apikey)
2. Sign in with your Google account
3. Click **"Get API Key"** or **"Create API Key"**
4. Copy your API key (starts with `AIza...`)

**Important**: Keep your API key secure and never commit it to version control.

## Configuration

### Step 1: Add API Key to Environment

1. Open `backend/.env` (or create it from `.env.example`)
2. Add your Gemini API key:

```env
# Google Gemini Configuration
GEMINI_API_KEY=AIzaSyD...your-actual-key-here
```

### Step 2: Restart Backend

```bash
cd backend
npm run start:dev
```

You should see a log message confirming Gemini is configured.

## Usage

### Document Processing Flow

The system uses a tiered approach for document processing:

| Subscription Tier | Default Provider | Available Providers |
|------------------|------------------|---------------------|
| **FREE** | OCR.space | OCR.space |
| **BASIC** | Gemini | OCR.space, Gemini |
| **PREMIUM** | OpenAI | OCR.space, Gemini, OpenAI |

### API Endpoints

#### 1. Process Document
```http
POST /api/document-processing/process
Content-Type: multipart/form-data

file: [image/pdf file]
provider: "GEMINI" (optional)
```

#### 2. Reprocess with Different Provider
```http
POST /api/document-processing/reprocess
Content-Type: application/json

{
  "originalRequestId": "uuid",
  "newProvider": "GEMINI"
}
```

### Supported File Types

| Type | Extensions | Max Size | Notes |
|------|-----------|----------|-------|
| Images | JPG, PNG, WEBP | 10MB | High-resolution supported |
| PDFs | PDF | 50MB | Up to 1,000 pages |

## What Gemini Extracts

From receipts and financial documents, Gemini extracts:

### Core Transaction Data
- **Merchant Name**: Business or vendor name
- **Amount**: Transaction total
- **Currency**: USD, EUR, INR, GBP, etc.
- **Date**: Transaction date (YYYY-MM-DD)

### Additional Fields
- **Tax Amount**: Calculated tax (if shown)
- **Tip Amount**: Gratuity (for restaurants)
- **Payment Method**: Cash, card, credit, debit
- **Category**: Auto-categorized (food_dining, groceries, transportation, etc.)

### Line Items
- **Item Name**: Product/service description
- **Price**: Individual item cost
- **Quantity**: Number of items

### Example Response

```json
{
  "request": {
    "id": "uuid",
    "status": "COMPLETED",
    "provider": "GEMINI",
    "fileName": "receipt.pdf"
  },
  "response": {
    "extractedData": {
      "merchantName": "Whole Foods Market",
      "date": "2025-01-15",
      "amount": 87.54,
      "currency": "USD",
      "tax": 7.54,
      "tip": null,
      "total": 87.54,
      "category": "groceries",
      "paymentMethod": "credit",
      "items": [
        { "name": "Organic Bananas", "price": 3.99, "quantity": 2 },
        { "name": "Almond Milk", "price": 5.49, "quantity": 1 },
        { "name": "Chicken Breast", "price": 12.99, "quantity": 1 }
      ]
    },
    "confidence": 0.92,
    "processingTimeMs": 2340,
    "tokensUsed": 1250,
    "cost": 0.000938
  }
}
```

## Advanced Features

### 1. Multi-Provider Comparison

Process the same document with multiple providers and compare results:

```typescript
// First, process with Gemini
const geminiResult = await processDocument({ file, provider: 'GEMINI' });

// Then reprocess with OpenAI
const openaiResult = await reprocessDocument({
  originalRequestId: geminiResult.request.id,
  newProvider: 'OPENAI'
});

// Merge best results from both
const merged = await mergeProviderResults({
  responseIds: [geminiResult.response.id, openaiResult.response.id]
});
```

### 2. Manual Editing

Edit extracted data before saving:

```http
POST /api/document-processing/save-edited
Content-Type: application/json

{
  "responseId": "uuid",
  "editedData": {
    "merchantName": "Corrected Name",
    "amount": 100.00,
    "category": "food_dining"
  }
}
```

### 3. Processing History

View all processing attempts for a document:

```http
GET /api/document-processing/history/:requestId
```

## Best Practices

### 1. Document Quality
- ✅ Use clear, well-lit images
- ✅ Ensure text is readable (not blurry)
- ✅ Rotate images to correct orientation
- ❌ Avoid heavily compressed or low-quality scans

### 2. Cost Optimization
- Use **Gemini** for BASIC tier users (good balance of cost/quality)
- Reserve **OpenAI** for complex documents that Gemini struggles with
- Use **OCR.space** for simple text-only receipts (FREE tier)

### 3. Error Handling
- Check `confidence` score (>0.7 is good, >0.9 is excellent)
- Review low-confidence extractions manually
- Use reprocessing with different providers for unclear results

## Pricing Comparison

| Provider | Input Cost | Output Cost | Best For |
|----------|-----------|-------------|----------|
| **Gemini 2.5 Flash** | $0.15/1M tokens | $0.60/1M tokens | PDF documents, detailed receipts |
| **GPT-4o Mini** | $0.15/1M tokens | $0.60/1M tokens | Complex analysis, multi-page docs |
| **OCR.space** | Free | Free | Simple text extraction |

**Example Document Cost** (typical receipt):
- Tokens used: ~1,500 (1,200 input + 300 output)
- Gemini cost: $0.00036
- ~2,700 receipts per $1

## Troubleshooting

### Issue: "Gemini API key is not configured"
**Solution**: Ensure `GEMINI_API_KEY` is set in `backend/.env` and restart the server.

### Issue: "Invalid request: Bad request"
**Solution**:
- Check file size (<50MB for PDFs)
- Ensure file is a valid image or PDF
- Verify file isn't corrupted

### Issue: "Gemini API rate limit exceeded"
**Solution**:
- Wait a few minutes before retrying
- Consider upgrading your Google Cloud quota
- Check [Google AI Studio quotas](https://ai.google.dev/pricing)

### Issue: "Content was blocked by Gemini safety filters"
**Solution**:
- Ensure document doesn't contain sensitive/inappropriate content
- Try a different document
- Use a different provider (OpenAI or OCR.space)

### Issue: Low confidence scores
**Solution**:
- Improve image quality (higher resolution, better lighting)
- Try reprocessing with OpenAI
- Manually edit the extracted data

## API Rate Limits

Google AI Studio (Free Tier):
- **Requests per minute**: 15 RPM
- **Requests per day**: 1,500 RPD
- **Tokens per minute**: 1,000,000 TPM

For higher limits, use Google Cloud Vertex AI.

## Migration from OpenAI-Only

If you were previously using only OpenAI:

1. Add Gemini API key to `.env`
2. No code changes needed (automatic provider selection)
3. BASIC tier users will automatically use Gemini
4. PREMIUM tier users keep OpenAI by default but can choose Gemini

## Additional Resources

- [Google AI Studio](https://aistudio.google.com/)
- [Gemini API Documentation](https://ai.google.dev/gemini-api/docs)
- [Document Processing Guide](https://ai.google.dev/gemini-api/docs/document-processing)
- [Vision Capabilities](https://ai.google.dev/gemini-api/docs/vision)
- [Pricing Calculator](https://ai.google.dev/pricing)

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review backend logs: `docker-compose logs -f backend`
3. Open an issue on GitHub with:
   - Error message
   - Document type (image/PDF)
   - File size
   - Relevant logs (redact API keys!)
