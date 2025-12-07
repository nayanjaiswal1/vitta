# Transaction Auto-Detection & Suggestion Feature

## Overview

This feature automatically learns from your transaction history and provides intelligent suggestions when you create new transactions. It detects repeated transactions and prefills fields to save you time.

## How It Works

### 1. **Auto-Learning**
- Every time you create a transaction, the system analyzes it and creates/updates a pattern
- Patterns are built based on:
  - Transaction description
  - Merchant name (extracted from description)
  - Keywords
  - Category, account, tags
  - Average and last amount
  - Location and notes

### 2. **Smart Suggestions**
When you start typing a description for a new transaction:
- The system searches for matching patterns (after 2+ characters)
- Returns up to 5 suggestions ranked by:
  - Usage frequency
  - Confidence score
  - Recency
  - Keyword matches

### 3. **Confidence Scoring**
Each pattern has a confidence score (0-100) that:
- Increases when you use the same category/account consistently
- Increases when you accept suggestions
- Helps rank the most reliable suggestions first

## Features

### Backend Components

#### 1. **TransactionPattern Entity** (`transaction-pattern.entity.ts`)
Stores learned patterns with:
- Description and merchant name
- Suggested values (type, category, account, tags, amount, etc.)
- Usage statistics (count, last used date)
- Confidence score
- Active/inactive status

#### 2. **TransactionPatternService** (`transaction-pattern.service.ts`)
- `getSuggestions()` - Get suggestions based on partial description
- `learnFromTransaction()` - Auto-learn from new transactions
- `markPatternUsed()` - Track when suggestions are accepted
- `disablePattern()` - Disable unwanted suggestions
- `cleanupOldPatterns()` - Weekly cleanup of stale patterns

#### 3. **API Endpoints**
- `GET /transactions/suggestions/search?q=description` - Get suggestions
- `GET /transactions/patterns` - List all patterns
- `POST /transactions/patterns/:id/use` - Mark pattern as used
- `POST /transactions/patterns/:id/disable` - Disable pattern
- `DELETE /transactions/patterns/:id` - Delete pattern

### Frontend Components

#### 1. **TransactionSuggestions Component** (`TransactionSuggestions.tsx`)
- Beautiful dropdown UI showing suggestions
- Displays confidence score, usage count, suggested values
- Keyboard navigation (↑↓ arrows, Enter to select, Esc to close)
- Color-coded confidence levels

#### 2. **Integration in TransactionModal**
- Appears automatically when typing description (2+ chars)
- Only shows for new transactions (not when editing)
- Fills all suggested fields when selected
- Shows toast notification with pattern details

## Usage Example

### Scenario: Coffee Purchase

**First Time:**
1. You create a transaction:
   - Description: "Starbucks Coffee"
   - Type: Expense
   - Category: Food & Dining
   - Account: Credit Card
   - Amount: $5.50

**System Learns:**
- Pattern created for "Starbucks Coffee"
- Merchant name: "Starbucks"
- Keywords: ["starbucks", "coffee"]
- Confidence: 50%

**Second Time:**
1. Start typing "Star..."
2. Suggestion appears:
   ```
   Starbucks Coffee           [50%]
   Category: Food & Dining | $5.50 | Used 1 time
   Account: Credit Card
   ```
3. Press Enter or click to apply
4. All fields auto-filled!
5. Confidence increased to 55%

**After Multiple Uses:**
- Confidence reaches 80-100%
- Shown with green badge (high confidence)
- First in suggestion list

## Database Migration

You'll need to create a migration for the new `transaction_patterns` table:

```sql
CREATE TABLE transaction_patterns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  userId UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  merchantName VARCHAR(255),
  keywords TEXT[],
  suggestedType VARCHAR(50) NOT NULL,
  suggestedCategoryId UUID REFERENCES categories(id),
  suggestedAccountId UUID REFERENCES accounts(id),
  suggestedTagIds TEXT[],
  averageAmount DECIMAL(15,2),
  lastAmount DECIMAL(15,2),
  suggestedLocation VARCHAR(200),
  suggestedNotes TEXT,
  usageCount INTEGER DEFAULT 1,
  lastUsedAt TIMESTAMP NOT NULL,
  firstUsedAt TIMESTAMP NOT NULL,
  confidence INTEGER DEFAULT 50,
  isAutoLearned BOOLEAN DEFAULT true,
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_pattern_user_desc ON transaction_patterns(userId, description);
CREATE INDEX idx_pattern_user_merchant ON transaction_patterns(userId, merchantName);
CREATE INDEX idx_pattern_user_usage ON transaction_patterns(userId, usageCount);
```

## Configuration

### Pattern Cleanup
The system automatically cleans up old patterns weekly:
- Deletes patterns not used in 6 months
- Only if confidence < 40%
- Only if used < 3 times

This prevents database bloat while keeping useful patterns.

### Customization Options

You can adjust in `transaction-pattern.service.ts`:
- `DEFAULT_CONFIDENCE` (line 88) - Initial confidence score
- `CLEANUP_AGE_MONTHS` (line 374) - How old before cleanup
- `MIN_USAGE_FOR_KEEP` (line 377) - Minimum uses to avoid cleanup
- `SUGGESTION_LIMIT` (line 23) - Max suggestions shown

## User Benefits

1. **Time Saving**: No need to repeatedly fill same fields
2. **Consistency**: Same merchants always use same category/account
3. **Accuracy**: Learns your actual spending patterns
4. **Smart**: Improves over time as you use it
5. **Unobtrusive**: Only shows when helpful

## Privacy & Control

- Patterns are user-specific (never shared)
- Can disable individual patterns
- Can delete unwanted patterns
- Auto-learning only for manual entries (not bulk imports)
- No data sent to external services

## Future Enhancements

Potential improvements:
1. **Amount prediction**: Suggest amount based on historical averages
2. **Recurring detection**: Auto-detect monthly subscriptions
3. **Category suggestions**: Suggest better categories based on merchant
4. **Merchant database**: Pre-populate common merchant patterns
5. **Mobile optimization**: Swipe gestures for suggestions
6. **Smart tags**: Auto-suggest tags based on description
7. **Location tracking**: Auto-fill location for known merchants

## Technical Notes

### Performance
- Suggestions use debouncing (300ms) to reduce API calls
- Pattern matching uses Levenshtein distance for fuzzy matching
- Indexed database queries for fast lookups
- Background learning doesn't block transaction creation

### Algorithm Details

**Pattern Matching Score:**
```
Score = 0
+ 50 (exact match)
+ 30 (merchant name match)
+ 5 per keyword match
+ 20 (substring match)
+ 15 (reverse substring match)
Max: 50 (then added to pattern's confidence)
```

**Similarity Calculation:**
Uses Levenshtein distance to find similar descriptions (70%+ similarity threshold)

## Testing

To test the feature:

1. Create a transaction manually
2. Create another with similar description
3. Start typing the description again
4. Observe suggestions appearing
5. Select a suggestion
6. Verify all fields are filled

## Troubleshooting

**Suggestions not appearing:**
- Check you've typed at least 2 characters
- Verify you're creating a NEW transaction (not editing)
- Check browser console for errors
- Verify backend is running and accessible

**Wrong suggestions:**
- Disable unwanted patterns via patterns API
- System learns over time, give it a few transactions
- Check confidence scores in suggestions

**Performance issues:**
- Review database indexes
- Check pattern count (cleanup may be needed)
- Monitor API response times

## Summary

This feature brings intelligent automation to your financial management system, learning from your behavior to make data entry faster and more accurate. It's designed to be unobtrusive yet powerful, helping you maintain consistent transaction records with minimal effort.
