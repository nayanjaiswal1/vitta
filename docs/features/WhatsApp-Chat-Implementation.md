# WhatsApp-Like AI Financial Assistant Implementation Plan

## Project Overview

Transform the existing AI financial chatbot into a WhatsApp-style interface while preserving all AI capabilities (NLP, OCR, transaction parsing, document processing). This enhancement focuses on improving the user experience for adding expenses, uploading documents, and interacting with the AI assistant.

**Key Clarification:** This is a **user ↔ AI conversation** system, NOT user-to-user messaging. The AI helps users add transactions, parse documents, and answer financial questions.

### ⭐ Key New Feature: Inline Edit & Save

The most important new feature is the **inline editable transaction card** that appears directly in the chat:

1. **User sends message** (text or uploads document)
2. **AI parses** the transaction data (amount, merchant, date, category, etc.)
3. **Editable card appears** in the chat bubble (WhatsApp style)
4. **User reviews & edits** all fields inline (no navigation away from chat)
5. **User clicks "Save"** button
6. **Transaction saved** to database
7. **Success message** appears in chat

**Example Visual Flow:**
```
┌────────────────────────────────────┐
│ User: "Spent ₹500 on groceries"   │ ← Green bubble (right)
└────────────────────────────────────┘
         ↓
┌────────────────────────────────────┐
│ AI: "I found a transaction..."    │ ← White bubble (left)
│                                    │
│ ┌──────────────────────────────┐  │ ← Editable Card
│ │ 📄 Transaction Details       │  │
│ │ Merchant: [Groceries    ]    │  │ ← User can edit
│ │ Amount: [₹500.00        ]    │  │
│ │ Category: [Groceries ▼ ]    │  │
│ │ Date: [2025-11-23       ]    │  │
│ │                             │  │
│ │ [Cancel] [Save Transaction] │  │
│ └──────────────────────────────┘  │
└────────────────────────────────────┘
         ↓ User clicks "Save"
┌────────────────────────────────────┐
│ AI: "✓ Transaction saved!"        │
└────────────────────────────────────┘
```

**This is like WhatsApp's:**
- Inline polls
- Payment requests
- Location sharing
- Contact cards

**But for financial transactions!**

## Current State Analysis

### What We Have
✅ AI-powered financial assistant (OpenAI GPT-3.5-turbo)
✅ NLP pipeline (intent classification, entity extraction, linking)
✅ Document OCR processing (OpenAI Vision, Gemini, OCR Space)
✅ Conversation and message persistence (PostgreSQL)
✅ File upload infrastructure (10MB max, JPG/PNG/PDF)
✅ WebSocket infrastructure (notifications gateway)
✅ React chatbot widget (floating button, 400x600px popup)
✅ Autocomplete for @mentions and #tags
✅ Transaction confirmation workflow

### What Needs Enhancement
❌ Basic chat UI (not WhatsApp-like)
❌ No real-time message delivery (no WebSocket for chat)
❌ No message status indicators (sent/delivered/read)
❌ No typing/processing indicators
❌ No image/document previews in chat messages
❌ No full-page chat option (only floating widget)
❌ Limited file handling (one file per message)
❌ No modern messaging UX patterns

## Implementation Phases

---

## User Flow: How Edit & Save Works

### Example 1: Text Message for Adding Expense

**User types:** "I spent ₹500 on groceries at Big Bazaar yesterday"

**Flow:**
1. User sends message → Shows in green bubble (user side)
2. AI processes → Typing indicator appears (3 dots animation)
3. AI responds with:
   - **AI message bubble (white)** with text: "I found a transaction. Please review and save:"
   - **Editable Transaction Card** appears inside the same bubble:
     ```
     ┌─────────────────────────────────────┐
     │ 📄 Transaction Details   [HIGH]     │
     ├─────────────────────────────────────┤
     │ Merchant: Big Bazaar     [editable] │
     │ Amount: ₹500.00          [editable] │
     │ Date: 2025-11-22         [editable] │
     │ Category: Groceries      [dropdown] │
     │ Type: ○ Expense ○ Income            │
     │ Payment: Cash            [dropdown] │
     │ Notes: ...               [textarea] │
     ├─────────────────────────────────────┤
     │  [Cancel]      [Save Transaction]   │
     └─────────────────────────────────────┘
     ```
4. User edits fields (e.g., changes category to "Food & Dining", amount to ₹520)
5. User clicks **"Save Transaction"** button
6. API call: `POST /api/chat/messages/:id/save-transaction`
7. Transaction saved to database
8. Card disappears, replaced with: **"✓ Transaction saved successfully!"**
9. New AI message: "Great! I've added ₹520 expense for Big Bazaar under Food & Dining."

### Example 2: Upload Receipt Image

**User uploads:** Photo of restaurant bill

**Flow:**
1. User clicks paperclip → Selects image → Chooses OCR provider (Gemini/OpenAI)
2. Image appears in chat bubble with upload progress
3. AI processes with OCR → Typing indicator
4. AI responds with:
   - **AI message:** "I extracted the following from your receipt:"
   - **Image thumbnail** (clickable for full view)
   - **Editable Transaction Card** with extracted data:
     ```
     ┌─────────────────────────────────────┐
     │ 📄 Transaction Details   [MEDIUM]   │
     ├─────────────────────────────────────┤
     │ Merchant: Pizza Hut      [editable] │
     │ Amount: ₹1,250.00        [editable] │
     │ Date: 2025-11-23         [editable] │
     │ Category: Food & Dining  [dropdown] │
     │ Items:                              │
     │  • Margherita Pizza - ₹600          │
     │  • Garlic Bread - ₹250              │
     │  • Pepsi - ₹100                     │
     │  • Tax & Service - ₹300             │
     ├─────────────────────────────────────┤
     │  [Cancel]      [Save Transaction]   │
     └─────────────────────────────────────┘
     ```
5. User reviews, edits if needed (e.g., adds payment method: Credit Card)
6. Clicks **Save** → Transaction created with attached receipt image
7. Success message appears

### Example 3: Quick Text Expense

**User types:** "₹800 taxi"

**Flow:**
1. Message sent
2. AI parses: amount=800, category=Transportation (inferred)
3. Editable card appears with pre-filled:
   - Merchant: "Taxi"
   - Amount: ₹800
   - Category: Transportation
   - Date: Today
4. User adds note: "Airport to home" → Saves
5. Done in 5 seconds!

---

## Phase 1: Real-time Messaging Foundation (Backend)

### 1.1 WebSocket Gateway for Chat

**Create:** `backend/src/modules/chat/chat.gateway.ts`

```typescript
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: process.env.FRONTEND_URL, credentials: true }
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets = new Map<string, string[]>(); // userId -> socketIds[]

  async handleConnection(client: Socket) {
    // Authenticate via JWT from cookies
    const userId = await this.authenticateSocket(client);
    if (!userId) {
      client.disconnect();
      return;
    }

    // Track user's socket connections
    const sockets = this.userSockets.get(userId) || [];
    sockets.push(client.id);
    this.userSockets.set(userId, sockets);

    // Join user's personal room
    client.join(`user:${userId}`);
  }

  handleDisconnect(client: Socket) {
    // Remove from tracking
  }

  // Emit message to user
  sendMessageToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  // Emit typing indicator
  sendTypingIndicator(userId: string, isTyping: boolean) {
    this.server.to(`user:${userId}`).emit('typing', { isTyping });
  }
}
```

**Events to implement:**
- `message:new` - New message from AI
- `message:status` - Update message status (delivered → read)
- `typing` - AI is processing/thinking
- `message:updated` - Message edited (for extracted data corrections)

### 1.2 Database Schema Updates

**Migration:** `backend/src/database/migrations/XXXXXX-EnhanceChatForWhatsApp.ts`

```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class EnhanceChatForWhatsApp implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add message status tracking
    await queryRunner.query(`
      ALTER TABLE chat_messages
      ADD COLUMN status VARCHAR(20) DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read')),
      ADD COLUMN read_at TIMESTAMP,
      ADD COLUMN edited_at TIMESTAMP,
      ADD COLUMN attachments JSONB DEFAULT '[]'::jsonb,
      ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;
    `);

    // Add indexes for performance
    await queryRunner.query(`
      CREATE INDEX idx_chat_messages_status ON chat_messages(status);
      CREATE INDEX idx_chat_messages_read_at ON chat_messages(read_at);
    `);

    // Update existing messages to 'read' status
    await queryRunner.query(`
      UPDATE chat_messages SET status = 'read', read_at = created_at WHERE status IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX idx_chat_messages_status;`);
    await queryRunner.query(`DROP INDEX idx_chat_messages_read_at;`);
    await queryRunner.query(`
      ALTER TABLE chat_messages
      DROP COLUMN status,
      DROP COLUMN read_at,
      DROP COLUMN edited_at,
      DROP COLUMN attachments,
      DROP COLUMN metadata;
    `);
  }
}
```

### 1.3 Update ChatMessage Entity

**Update:** `backend/src/modules/chat/entities/chat-message.entity.ts`

```typescript
@Entity('chat_messages')
export class ChatMessage {
  // ... existing fields ...

  @Column({ type: 'varchar', length: 20, default: 'sent' })
  status: 'sent' | 'delivered' | 'read';

  @Column({ type: 'timestamp', nullable: true })
  readAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  editedAt: Date;

  @Column({ type: 'jsonb', default: [] })
  attachments: {
    id: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    url: string;
    thumbnailUrl?: string;
    width?: number;
    height?: number;
  }[];

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;
}
```

### 1.4 Update ChatService

**Update:** `backend/src/modules/chat/chat.service.ts`

Key changes:
1. Inject `ChatGateway`
2. Emit WebSocket events when messages are created
3. Add typing indicators before AI processing
4. Update message status methods

```typescript
@Injectable()
export class ChatService {
  constructor(
    // ... existing injections ...
    private readonly chatGateway: ChatGateway,
  ) {}

  async sendMessage(userId: string, dto: SendMessageDto): Promise<ChatMessage> {
    // Start typing indicator
    this.chatGateway.sendTypingIndicator(userId, true);

    try {
      // ... existing NLP processing ...

      // Create user message
      const userMessage = await this.saveMessage({
        conversationId,
        role: 'user',
        content: dto.message,
        status: 'read', // User's own message is immediately read
        readAt: new Date(),
      });

      // Process with AI
      const aiResponse = await this.processWithAI(/* ... */);

      // Create AI message
      const aiMessage = await this.saveMessage({
        conversationId,
        role: 'assistant',
        content: aiResponse.content,
        status: 'sent', // Will be marked delivered/read by frontend
        parsedData: aiResponse.parsedData,
        actionResult: aiResponse.actionResult,
      });

      // Stop typing, emit new message
      this.chatGateway.sendTypingIndicator(userId, false);
      this.chatGateway.sendMessageToUser(userId, 'message:new', aiMessage);

      return aiMessage;
    } catch (error) {
      this.chatGateway.sendTypingIndicator(userId, false);
      throw error;
    }
  }

  async markMessageAsRead(userId: string, messageId: string): Promise<void> {
    const message = await this.chatMessagesRepository.findOne({
      where: { id: messageId },
      relations: ['conversation'],
    });

    if (message.conversation.userId !== userId) {
      throw new ForbiddenException();
    }

    message.status = 'read';
    message.readAt = new Date();
    await this.chatMessagesRepository.save(message);

    this.chatGateway.sendMessageToUser(userId, 'message:status', {
      messageId,
      status: 'read',
      readAt: message.readAt,
    });
  }

  async markMessageAsDelivered(userId: string, messageId: string): Promise<void> {
    // Similar to markAsRead
    const message = await this.chatMessagesRepository.findOne({
      where: { id: messageId },
    });

    if (message.status === 'sent') {
      message.status = 'delivered';
      await this.chatMessagesRepository.save(message);

      this.chatGateway.sendMessageToUser(userId, 'message:status', {
        messageId,
        status: 'delivered',
      });
    }
  }

  async saveTransactionFromMessage(
    userId: string,
    messageId: string,
    transactionData: any,
  ): Promise<Transaction> {
    // Verify message belongs to user
    const message = await this.chatMessagesRepository.findOne({
      where: { id: messageId },
      relations: ['conversation'],
    });

    if (!message || message.conversation.userId !== userId) {
      throw new ForbiddenException('Unauthorized access to message');
    }

    // Create transaction using TransactionsService
    const transaction = await this.transactionsService.create(userId, {
      accountId: transactionData.accountId || await this.getDefaultAccountId(userId),
      type: transactionData.type || 'EXPENSE',
      amount: transactionData.amount,
      description: transactionData.merchant || transactionData.description,
      date: transactionData.date ? new Date(transactionData.date) : new Date(),
      categoryId: await this.getCategoryId(transactionData.category),
      tags: transactionData.tags || [],
      paymentMethod: transactionData.paymentMethod || 'CASH',
      notes: transactionData.description,
    });

    // Update message to mark transaction as saved
    message.actionResult = {
      saved: true,
      transactionId: transaction.id,
      savedAt: new Date(),
    };
    await this.chatMessagesRepository.save(message);

    // Emit WebSocket event for real-time update
    this.chatGateway.sendMessageToUser(userId, 'message:updated', {
      messageId,
      actionResult: message.actionResult,
    });

    // Create audit log
    await this.auditService.log({
      userId,
      action: 'TRANSACTION_CREATED_FROM_CHAT',
      entity: 'Transaction',
      entityId: transaction.id,
      metadata: { messageId, chatSource: true },
    });

    return transaction;
  }

  private async getDefaultAccountId(userId: string): Promise<string> {
    // Get user's default account or first account
    const account = await this.accountsRepository.findOne({
      where: { userId, isDefault: true },
    });

    if (!account) {
      throw new BadRequestException('No default account found. Please select an account.');
    }

    return account.id;
  }

  private async getCategoryId(categoryName?: string): Promise<string | undefined> {
    if (!categoryName) return undefined;

    const category = await this.categoriesRepository.findOne({
      where: { name: categoryName },
    });

    return category?.id;
  }
}
```

### 1.5 Update ChatController

**Update:** `backend/src/modules/chat/chat.controller.ts`

Add endpoints:
```typescript
@Patch('messages/:id/read')
async markAsRead(@CurrentUser() user, @Param('id') messageId: string) {
  await this.chatService.markMessageAsRead(user.id, messageId);
  return { success: true };
}

@Get('files/:messageId/:fileId')
async downloadFile(
  @CurrentUser() user,
  @Param('messageId') messageId: string,
  @Param('fileId') fileId: string,
  @Res() res: Response,
) {
  const file = await this.chatService.getMessageFile(user.id, messageId, fileId);
  res.download(file.path, file.fileName);
}

@Post('messages/:id/save-transaction')
async saveTransactionFromChat(
  @CurrentUser() user,
  @Param('id') messageId: string,
  @Body() transactionData: any,
) {
  // Save the edited transaction data
  const transaction = await this.chatService.saveTransactionFromMessage(
    user.id,
    messageId,
    transactionData,
  );

  return {
    success: true,
    transaction,
    message: 'Transaction saved successfully!',
  };
}
```

### 1.6 Update ChatModule

**Update:** `backend/src/modules/chat/chat.module.ts`

```typescript
@Module({
  imports: [
    TypeOrmModule.forFeature([ChatConversation, ChatMessage]),
    // ... other imports ...
  ],
  providers: [
    ChatService,
    ChatGateway, // ADD THIS
    // ... other providers ...
  ],
  controllers: [ChatController],
  exports: [ChatService, ChatGateway],
})
export class ChatModule {}
```

---

## Phase 2: WhatsApp-Like UI Components (Frontend)

### 2.1 Component Library Structure

**Create:** `frontend/src/components/whatsapp-chat/` folder

```
whatsapp-chat/
├── index.ts                          # Barrel exports
├── WhatsAppChatContainer.tsx         # Main container (widget or full-page)
├── WhatsAppChatBubble.tsx            # Message bubble component
├── EditableTransactionCard.tsx       # ⭐ NEW: Inline editable transaction form
├── MessageStatus.tsx                 # Checkmark indicators
├── DateSeparator.tsx                 # "Today", "Yesterday" labels
├── TypingIndicator.tsx               # Animated dots
├── AttachmentPreview.tsx             # Image/PDF previews
├── ChatInput.tsx                     # Enhanced input with emoji
├── EmojiPicker.tsx                   # Emoji picker overlay
├── ImageLightbox.tsx                 # Full-screen image viewer
├── ConversationList.tsx              # List of conversations (for full-page)
├── ChatHeader.tsx                    # Header with actions
└── styles/
    └── whatsapp.module.css          # WhatsApp-style CSS (includes transaction card styles)
```

### 2.2 WhatsAppChatBubble Component

**Create:** `frontend/src/components/whatsapp-chat/WhatsAppChatBubble.tsx`

```tsx
import React, { useState } from 'react';
import { format } from 'date-fns';
import { MessageStatus } from './MessageStatus';
import { AttachmentPreview } from './AttachmentPreview';
import { EditableTransactionCard } from './EditableTransactionCard';
import styles from './styles/whatsapp.module.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
  status?: 'sent' | 'delivered' | 'read';
  attachments?: any[];
  parsedData?: any;
  actionResult?: any;
}

export const WhatsAppChatBubble: React.FC<{
  message: Message;
  onSaveTransaction?: (messageId: string, data: any) => void;
}> = ({ message, onSaveTransaction }) => {
  const isUser = message.role === 'user';
  const [isEditing, setIsEditing] = useState(false);

  // Check if this is a transaction-related message with parsed data
  const hasTransactionData = message.parsedData?.type === 'transaction' ||
                             message.parsedData?.merchant ||
                             message.parsedData?.amount;

  const handleSave = async (editedData: any) => {
    await onSaveTransaction?.(message.id, editedData);
    setIsEditing(false);
  };

  return (
    <div className={`${styles.messageBubble} ${isUser ? styles.userBubble : styles.aiBubble}`}>
      {/* Attachments (images/PDFs) */}
      {message.attachments?.length > 0 && (
        <div className={styles.attachments}>
          {message.attachments.map((att) => (
            <AttachmentPreview key={att.id} attachment={att} />
          ))}
        </div>
      )}

      {/* Message content */}
      <div className={styles.messageContent}>
        {message.content}
      </div>

      {/* Editable Transaction Card - Shows parsed data from AI */}
      {hasTransactionData && !message.actionResult?.saved && (
        <EditableTransactionCard
          data={message.parsedData}
          onSave={handleSave}
          onCancel={() => setIsEditing(false)}
        />
      )}

      {/* Success message after saving */}
      {message.actionResult?.saved && (
        <div className={styles.successCard}>
          ✓ Transaction saved successfully!
        </div>
      )}

      {/* Timestamp + Status */}
      <div className={styles.messageFooter}>
        <span className={styles.timestamp}>
          {format(new Date(message.createdAt), 'h:mm a')}
        </span>
        {isUser && message.status && (
          <MessageStatus status={message.status} />
        )}
      </div>

      {/* Bubble tail/arrow */}
      <div className={`${styles.bubbleTail} ${isUser ? styles.userTail : styles.aiTail}`} />
    </div>
  );
};
```

### 2.3 EditableTransactionCard Component

**Create:** `frontend/src/components/whatsapp-chat/EditableTransactionCard.tsx`

This is the **key component** that shows parsed transaction data in an editable form within the chat bubble (WhatsApp-style).

```tsx
import React, { useState } from 'react';
import { Calendar, DollarSign, Tag, FileText, Save, X, Edit2 } from 'lucide-react';
import { format } from 'date-fns';
import styles from './styles/whatsapp.module.css';

interface TransactionData {
  merchant?: string;
  amount?: number;
  date?: string;
  category?: string;
  description?: string;
  type?: 'EXPENSE' | 'INCOME' | 'TRANSFER';
  paymentMethod?: string;
  tags?: string[];
  items?: Array<{ name: string; price: number }>;
  confidence?: 'high' | 'medium' | 'low';
}

interface Props {
  data: TransactionData;
  onSave: (editedData: TransactionData) => void;
  onCancel: () => void;
}

export const EditableTransactionCard: React.FC<Props> = ({ data, onSave, onCancel }) => {
  const [isEditing, setIsEditing] = useState(true);
  const [formData, setFormData] = useState<TransactionData>({
    merchant: data.merchant || '',
    amount: data.amount || 0,
    date: data.date || format(new Date(), 'yyyy-MM-dd'),
    category: data.category || '',
    description: data.description || '',
    type: data.type || 'EXPENSE',
    paymentMethod: data.paymentMethod || 'CASH',
    tags: data.tags || [],
    items: data.items || [],
  });

  const handleChange = (field: keyof TransactionData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <div className={styles.transactionCard}>
      {/* Header with confidence badge */}
      <div className={styles.cardHeader}>
        <div className={styles.cardTitle}>
          <FileText size={16} />
          <span>Transaction Details</span>
        </div>
        {data.confidence && (
          <span className={`${styles.confidenceBadge} ${styles[data.confidence]}`}>
            {data.confidence.toUpperCase()} CONFIDENCE
          </span>
        )}
      </div>

      {/* Editable Fields */}
      <div className={styles.cardBody}>
        {/* Merchant/Description */}
        <div className={styles.formField}>
          <label>
            <FileText size={14} />
            Merchant/Description
          </label>
          <input
            type="text"
            value={formData.merchant}
            onChange={(e) => handleChange('merchant', e.target.value)}
            className={styles.input}
            placeholder="e.g., Starbucks, Grocery Store"
          />
        </div>

        {/* Amount */}
        <div className={styles.formField}>
          <label>
            <DollarSign size={14} />
            Amount
          </label>
          <input
            type="number"
            step="0.01"
            value={formData.amount}
            onChange={(e) => handleChange('amount', parseFloat(e.target.value))}
            className={styles.input}
            placeholder="0.00"
          />
        </div>

        {/* Date */}
        <div className={styles.formField}>
          <label>
            <Calendar size={14} />
            Date
          </label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => handleChange('date', e.target.value)}
            className={styles.input}
          />
        </div>

        {/* Category */}
        <div className={styles.formField}>
          <label>
            <Tag size={14} />
            Category
          </label>
          <select
            value={formData.category}
            onChange={(e) => handleChange('category', e.target.value)}
            className={styles.select}
          >
            <option value="">Select category</option>
            <option value="Food & Dining">Food & Dining</option>
            <option value="Shopping">Shopping</option>
            <option value="Transportation">Transportation</option>
            <option value="Bills & Utilities">Bills & Utilities</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Healthcare">Healthcare</option>
            <option value="Groceries">Groceries</option>
            <option value="Other">Other</option>
          </select>
        </div>

        {/* Type */}
        <div className={styles.formField}>
          <label>Type</label>
          <div className={styles.radioGroup}>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="type"
                value="EXPENSE"
                checked={formData.type === 'EXPENSE'}
                onChange={(e) => handleChange('type', e.target.value)}
              />
              Expense
            </label>
            <label className={styles.radioLabel}>
              <input
                type="radio"
                name="type"
                value="INCOME"
                checked={formData.type === 'INCOME'}
                onChange={(e) => handleChange('type', e.target.value)}
              />
              Income
            </label>
          </div>
        </div>

        {/* Payment Method */}
        <div className={styles.formField}>
          <label>Payment Method</label>
          <select
            value={formData.paymentMethod}
            onChange={(e) => handleChange('paymentMethod', e.target.value)}
            className={styles.select}
          >
            <option value="CASH">Cash</option>
            <option value="CREDIT_CARD">Credit Card</option>
            <option value="DEBIT_CARD">Debit Card</option>
            <option value="UPI">UPI</option>
            <option value="NET_BANKING">Net Banking</option>
          </select>
        </div>

        {/* Items (if extracted from receipt) */}
        {formData.items && formData.items.length > 0 && (
          <div className={styles.itemsList}>
            <label>Items:</label>
            {formData.items.map((item, index) => (
              <div key={index} className={styles.item}>
                <span>{item.name}</span>
                <span className={styles.itemPrice}>₹{item.price.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Description */}
        <div className={styles.formField}>
          <label>Additional Notes</label>
          <textarea
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            className={styles.textarea}
            placeholder="Add any notes..."
            rows={2}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className={styles.cardActions}>
        <button onClick={onCancel} className={styles.cancelBtn}>
          <X size={16} />
          Cancel
        </button>
        <button onClick={handleSave} className={styles.saveBtn}>
          <Save size={16} />
          Save Transaction
        </button>
      </div>
    </div>
  );
};
```

### 2.3 MessageStatus Component

**Create:** `frontend/src/components/whatsapp-chat/MessageStatus.tsx`

```tsx
import React from 'react';
import { Check, CheckCheck } from 'lucide-react';
import styles from './styles/whatsapp.module.css';

interface Props {
  status: 'sent' | 'delivered' | 'read';
}

export const MessageStatus: React.FC<Props> = ({ status }) => {
  if (status === 'sent') {
    return <Check className={styles.statusIcon} size={16} />;
  }

  if (status === 'delivered') {
    return <CheckCheck className={styles.statusIcon} size={16} />;
  }

  // Read - blue double check
  return <CheckCheck className={`${styles.statusIcon} ${styles.readIcon}`} size={16} />;
};
```

### 2.4 DateSeparator Component

**Create:** `frontend/src/components/whatsapp-chat/DateSeparator.tsx`

```tsx
import React from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import styles from './styles/whatsapp.module.css';

interface Props {
  date: Date;
}

export const DateSeparator: React.FC<Props> = ({ date }) => {
  const label = formatDateLabel(date);

  return (
    <div className={styles.dateSeparator}>
      <span className={styles.dateLabel}>{label}</span>
    </div>
  );
};

function formatDateLabel(date: Date): string {
  if (isToday(date)) return 'TODAY';
  if (isYesterday(date)) return 'YESTERDAY';
  return format(date, 'MMMM d, yyyy').toUpperCase(); // "NOVEMBER 23, 2024"
}
```

### 2.5 TypingIndicator Component

**Create:** `frontend/src/components/whatsapp-chat/TypingIndicator.tsx`

```tsx
import React from 'react';
import styles from './styles/whatsapp.module.css';

export const TypingIndicator: React.FC = () => {
  return (
    <div className={styles.typingBubble}>
      <div className={styles.typingDots}>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  );
};
```

### 2.6 AttachmentPreview Component

**Create:** `frontend/src/components/whatsapp-chat/AttachmentPreview.tsx`

```tsx
import React, { useState } from 'react';
import { FileText, Download } from 'lucide-react';
import { ImageLightbox } from './ImageLightbox';
import styles from './styles/whatsapp.module.css';

interface Attachment {
  id: string;
  fileName: string;
  mimeType: string;
  url: string;
  thumbnailUrl?: string;
}

export const AttachmentPreview: React.FC<{ attachment: Attachment }> = ({ attachment }) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const isImage = attachment.mimeType.startsWith('image/');
  const isPdf = attachment.mimeType === 'application/pdf';

  if (isImage) {
    return (
      <>
        <img
          src={attachment.thumbnailUrl || attachment.url}
          alt={attachment.fileName}
          className={styles.imagePreview}
          onClick={() => setLightboxOpen(true)}
        />
        {lightboxOpen && (
          <ImageLightbox
            src={attachment.url}
            alt={attachment.fileName}
            onClose={() => setLightboxOpen(false)}
          />
        )}
      </>
    );
  }

  if (isPdf) {
    return (
      <div className={styles.pdfPreview}>
        <FileText size={48} />
        <span>{attachment.fileName}</span>
        <a href={attachment.url} download className={styles.downloadBtn}>
          <Download size={16} /> Download
        </a>
      </div>
    );
  }

  return (
    <div className={styles.filePreview}>
      <FileText size={24} />
      <span>{attachment.fileName}</span>
      <a href={attachment.url} download>
        <Download size={16} />
      </a>
    </div>
  );
};
```

### 2.7 WhatsApp Styling

**Create:** `frontend/src/components/whatsapp-chat/styles/whatsapp.module.css`

```css
/* WhatsApp color scheme */
:root {
  --whatsapp-green: #25D366;
  --whatsapp-green-dark: #128C7E;
  --whatsapp-teal: #075E54;
  --whatsapp-light-gray: #E5E5EA;
  --whatsapp-bg: #ECE5DD;
}

/* Message Bubbles */
.messageBubble {
  position: relative;
  max-width: 65%;
  margin-bottom: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  word-wrap: break-word;
  box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.13);
}

.userBubble {
  background-color: var(--whatsapp-green);
  color: white;
  align-self: flex-end;
  margin-left: auto;
  border-bottom-right-radius: 2px;
}

.aiBubble {
  background-color: white;
  color: #303030;
  align-self: flex-start;
  border-bottom-left-radius: 2px;
}

/* Bubble tails */
.bubbleTail {
  position: absolute;
  bottom: 0;
  width: 0;
  height: 0;
  border-style: solid;
}

.userTail {
  right: -8px;
  border-width: 0 0 13px 8px;
  border-color: transparent transparent transparent var(--whatsapp-green);
}

.aiTail {
  left: -8px;
  border-width: 0 8px 13px 0;
  border-color: transparent white transparent transparent;
}

/* Message footer (timestamp + status) */
.messageFooter {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  justify-content: flex-end;
}

.timestamp {
  font-size: 11px;
  opacity: 0.7;
}

.statusIcon {
  opacity: 0.7;
}

.readIcon {
  color: #53BDEB; /* WhatsApp blue */
  opacity: 1;
}

/* Date separator */
.dateSeparator {
  display: flex;
  justify-content: center;
  margin: 16px 0;
}

.dateLabel {
  background-color: white;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  color: #667781;
  box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.13);
}

/* Typing indicator */
.typingBubble {
  background-color: white;
  padding: 12px 16px;
  border-radius: 8px;
  max-width: 70px;
  margin-bottom: 12px;
  box-shadow: 0 1px 0.5px rgba(0, 0, 0, 0.13);
}

.typingDots {
  display: flex;
  gap: 4px;
}

.typingDots span {
  width: 8px;
  height: 8px;
  background-color: #90949C;
  border-radius: 50%;
  animation: typing 1.4s infinite;
}

.typingDots span:nth-child(2) {
  animation-delay: 0.2s;
}

.typingDots span:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes typing {
  0%, 60%, 100% {
    transform: translateY(0);
  }
  30% {
    transform: translateY(-10px);
  }
}

/* Image preview */
.imagePreview {
  max-width: 100%;
  max-height: 400px;
  border-radius: 8px;
  cursor: pointer;
  margin-bottom: 8px;
}

.imagePreview:hover {
  opacity: 0.9;
}

/* Attachments */
.attachments {
  margin-bottom: 8px;
}

/* Chat container background */
.chatContainer {
  background-color: var(--whatsapp-bg);
  background-image: url('/whatsapp-bg-pattern.png'); /* Optional */
}

/* Editable Transaction Card */
.transactionCard {
  background: white;
  border-radius: 12px;
  padding: 16px;
  margin-top: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  border: 1px solid #E0E0E0;
}

.cardHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid #F0F0F0;
}

.cardTitle {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 14px;
  color: #303030;
}

.confidenceBadge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.confidenceBadge.high {
  background-color: #D4EDDA;
  color: #155724;
}

.confidenceBadge.medium {
  background-color: #FFF3CD;
  color: #856404;
}

.confidenceBadge.low {
  background-color: #F8D7DA;
  color: #721C24;
}

.cardBody {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.formField {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.formField label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 500;
  color: #606060;
}

.input,
.select,
.textarea {
  padding: 10px 12px;
  border: 1px solid #D0D0D0;
  border-radius: 8px;
  font-size: 14px;
  font-family: inherit;
  transition: border-color 0.2s;
}

.input:focus,
.select:focus,
.textarea:focus {
  outline: none;
  border-color: var(--whatsapp-green);
}

.radioGroup {
  display: flex;
  gap: 16px;
}

.radioLabel {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  cursor: pointer;
}

.radioLabel input[type="radio"] {
  cursor: pointer;
}

.itemsList {
  background: #F9F9F9;
  padding: 12px;
  border-radius: 8px;
}

.itemsList label {
  font-size: 12px;
  font-weight: 600;
  color: #606060;
  margin-bottom: 8px;
  display: block;
}

.item {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  border-bottom: 1px solid #E0E0E0;
}

.item:last-child {
  border-bottom: none;
}

.itemPrice {
  font-weight: 600;
  color: var(--whatsapp-green-dark);
}

.cardActions {
  display: flex;
  gap: 12px;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #F0F0F0;
}

.cancelBtn,
.saveBtn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.cancelBtn {
  background: #F0F0F0;
  color: #606060;
}

.cancelBtn:hover {
  background: #E0E0E0;
}

.saveBtn {
  background: var(--whatsapp-green);
  color: white;
}

.saveBtn:hover {
  background: var(--whatsapp-green-dark);
}

.successCard {
  background: #D4EDDA;
  color: #155724;
  padding: 12px 16px;
  border-radius: 8px;
  margin-top: 12px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}
```

---

## Phase 3: Real-time WebSocket Integration (Frontend)

### 3.1 Custom WebSocket Hook

**Create:** `frontend/src/hooks/useChatWebSocket.ts`

```typescript
import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/stores/authStore';

interface ChatWebSocketOptions {
  conversationId?: string;
  onNewMessage?: (message: any) => void;
  onMessageStatus?: (update: any) => void;
  onTyping?: (isTyping: boolean) => void;
}

export function useChatWebSocket(options: ChatWebSocketOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;

    // Connect to /chat namespace
    const socket = io(`${import.meta.env.VITE_WS_URL}/chat`, {
      withCredentials: true, // Send cookies for auth
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      console.log('Chat WebSocket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Chat WebSocket disconnected');
      setIsConnected(false);
    });

    // Listen for new messages
    socket.on('message:new', (message) => {
      console.log('New message received:', message);
      options.onNewMessage?.(message);

      // Auto-mark as delivered
      markAsDelivered(message.id);
    });

    // Listen for message status updates
    socket.on('message:status', (update) => {
      console.log('Message status update:', update);
      options.onMessageStatus?.(update);
    });

    // Listen for typing indicators
    socket.on('typing', ({ isTyping }) => {
      setIsTyping(isTyping);
      options.onTyping?.(isTyping);
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [isAuthenticated, options.conversationId]);

  // Helper to mark message as delivered
  const markAsDelivered = async (messageId: string) => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/chat/messages/${messageId}/delivered`, {
        method: 'PATCH',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Failed to mark message as delivered:', error);
    }
  };

  // Helper to mark message as read
  const markAsRead = async (messageId: string) => {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/chat/messages/${messageId}/read`, {
        method: 'PATCH',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  };

  return {
    isConnected,
    isTyping,
    socket: socketRef.current,
    markAsRead,
  };
}
```

### 3.2 Update Main Chat Component

**Update:** `frontend/src/components/ai-chatbot/AIChatbot.tsx`

```tsx
import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useChatWebSocket } from '@/hooks/useChatWebSocket';
import { WhatsAppChatBubble } from '@/components/whatsapp-chat/WhatsAppChatBubble';
import { DateSeparator } from '@/components/whatsapp-chat/DateSeparator';
import { TypingIndicator } from '@/components/whatsapp-chat/TypingIndicator';
import { ChatInput } from '@/components/whatsapp-chat/ChatInput';
import { chatApi } from '@/services/api';

export const AIChatbot: React.FC = () => {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // Fetch conversation and messages
  const { data: messages = [] } = useQuery({
    queryKey: ['chat-messages', conversationId],
    queryFn: () => chatApi.getMessages(conversationId!),
    enabled: !!conversationId,
  });

  // WebSocket connection
  const { isTyping, markAsRead } = useChatWebSocket({
    conversationId: conversationId || undefined,
    onNewMessage: (newMessage) => {
      // Add message to cache optimistically
      queryClient.setQueryData(['chat-messages', conversationId], (old: any[]) => [
        ...(old || []),
        newMessage,
      ]);

      // Mark as read when message is visible
      setTimeout(() => markAsRead(newMessage.id), 500);
    },
    onMessageStatus: (update) => {
      // Update message status in cache
      queryClient.setQueryData(['chat-messages', conversationId], (old: any[]) =>
        old?.map((msg) =>
          msg.id === update.messageId
            ? { ...msg, status: update.status, readAt: update.readAt }
            : msg
        ) || []
      );
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: (content: string) => chatApi.sendMessage(conversationId, content),
    onMutate: async (content) => {
      // Optimistic update - add user message immediately
      const optimisticMessage = {
        id: `temp-${Date.now()}`,
        role: 'user',
        content,
        createdAt: new Date(),
        status: 'sent',
      };

      queryClient.setQueryData(['chat-messages', conversationId], (old: any[]) => [
        ...(old || []),
        optimisticMessage,
      ]);
    },
    onSuccess: (response) => {
      // Create conversation if first message
      if (!conversationId) {
        setConversationId(response.conversationId);
      }
    },
  });

  // Save transaction from editable card
  const saveTransactionMutation = useMutation({
    mutationFn: ({ messageId, data }: { messageId: string; data: any }) =>
      chatApi.saveTransactionFromMessage(messageId, data),
    onSuccess: (response, variables) => {
      // Update the message in cache to show success
      queryClient.setQueryData(['chat-messages', conversationId], (old: any[]) =>
        old?.map((msg) =>
          msg.id === variables.messageId
            ? { ...msg, actionResult: { saved: true }, parsedData: null }
            : msg
        ) || []
      );

      // Optionally add a new AI message confirming the save
      const confirmMessage = {
        id: `confirm-${Date.now()}`,
        role: 'assistant',
        content: response.message || 'Transaction saved successfully!',
        createdAt: new Date(),
        status: 'read',
      };

      queryClient.setQueryData(['chat-messages', conversationId], (old: any[]) => [
        ...(old || []),
        confirmMessage,
      ]);
    },
  });

  const handleSaveTransaction = async (messageId: string, data: any) => {
    await saveTransactionMutation.mutateAsync({ messageId, data });
  };

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Group messages by date
  const messagesByDate = groupMessagesByDate(messages);

  return (
    <div className="whatsapp-chat-container">
      {/* Header */}
      <div className="chat-header">
        <h3>AI Financial Assistant</h3>
      </div>

      {/* Messages */}
      <div className="messages-container">
        {Object.entries(messagesByDate).map(([date, msgs]) => (
          <React.Fragment key={date}>
            <DateSeparator date={new Date(date)} />
            {msgs.map((message) => (
              <WhatsAppChatBubble
                key={message.id}
                message={message}
                onSaveTransaction={handleSaveTransaction}
              />
            ))}
          </React.Fragment>
        ))}

        {/* Typing indicator */}
        {isTyping && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <ChatInput
        onSend={(content) => sendMessageMutation.mutate(content)}
        disabled={sendMessageMutation.isPending}
      />
    </div>
  );
};

// Helper to group messages by date
function groupMessagesByDate(messages: any[]): Record<string, any[]> {
  return messages.reduce((groups, message) => {
    const date = new Date(message.createdAt).toDateString();
    return {
      ...groups,
      [date]: [...(groups[date] || []), message],
    };
  }, {});
}
```

---

## Phase 4: Enhanced File Handling

### 4.1 Backend: Multiple Attachments Support

**Update:** `backend/src/modules/chat/chat.service.ts`

Add thumbnail generation:

```typescript
import * as sharp from 'sharp'; // Install: npm install sharp

async uploadDocument(
  userId: string,
  file: Express.Multer.File,
  conversationId?: string,
): Promise<any> {
  // ... existing upload logic ...

  let thumbnailUrl = null;

  // Generate thumbnail for images
  if (file.mimetype.startsWith('image/')) {
    const thumbnailPath = `uploads/chat/thumbnails/${file.filename}`;
    await sharp(file.path)
      .resize(300, 300, { fit: 'inside', withoutEnlargement: true })
      .toFile(thumbnailPath);

    thumbnailUrl = `/api/chat/thumbnails/${file.filename}`;
  }

  // Generate thumbnail for PDF (first page)
  if (file.mimetype === 'application/pdf') {
    // Use pdf-thumbnail library or similar
    thumbnailUrl = await this.generatePdfThumbnail(file.path);
  }

  const attachment = {
    id: uuidv4(),
    fileName: file.originalname,
    fileSize: file.size,
    mimeType: file.mimetype,
    url: `/api/chat/files/${file.filename}`,
    thumbnailUrl,
  };

  // Process with OCR
  const extractedData = await this.documentProcessingService.processDocument(file, provider);

  return { attachment, extractedData };
}
```

### 4.2 Frontend: Image Lightbox

**Create:** `frontend/src/components/whatsapp-chat/ImageLightbox.tsx`

```tsx
import React from 'react';
import { X, Download } from 'lucide-react';
import styles from './styles/whatsapp.module.css';

interface Props {
  src: string;
  alt: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<Props> = ({ src, alt, onClose }) => {
  return (
    <div className={styles.lightboxOverlay} onClick={onClose}>
      <div className={styles.lightboxHeader}>
        <button onClick={onClose} className={styles.closeBtn}>
          <X size={24} />
        </button>
        <a href={src} download className={styles.downloadBtn}>
          <Download size={20} /> Download
        </a>
      </div>

      <img
        src={src}
        alt={alt}
        className={styles.lightboxImage}
        onClick={(e) => e.stopPropagation()}
      />
    </div>
  );
};
```

---

## Phase 5: Dual Layout (Widget + Full Page)

### 5.1 Full-Page Chat View

**Create:** `frontend/src/features/chat/pages/ChatPage.tsx`

```tsx
import React, { useState } from 'react';
import { ConversationList } from '@/components/whatsapp-chat/ConversationList';
import { WhatsAppChatContainer } from '@/components/whatsapp-chat/WhatsAppChatContainer';
import styles from './ChatPage.module.css';

export const ChatPage: React.FC = () => {
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  return (
    <div className={styles.chatPageLayout}>
      {/* Left sidebar - conversations */}
      <div className={styles.conversationsSidebar}>
        <ConversationList
          activeId={activeConversationId}
          onSelect={setActiveConversationId}
        />
      </div>

      {/* Right - active chat */}
      <div className={styles.chatArea}>
        {activeConversationId ? (
          <WhatsAppChatContainer conversationId={activeConversationId} />
        ) : (
          <div className={styles.emptyState}>
            <p>Select a conversation to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
};
```

### 5.2 Conversation List Component

**Create:** `frontend/src/components/whatsapp-chat/ConversationList.tsx`

```tsx
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { chatApi } from '@/services/api';
import styles from './styles/whatsapp.module.css';

interface Props {
  activeId: string | null;
  onSelect: (id: string) => void;
}

export const ConversationList: React.FC<Props> = ({ activeId, onSelect }) => {
  const { data: conversations = [] } = useQuery({
    queryKey: ['chat-conversations'],
    queryFn: chatApi.getConversations,
  });

  return (
    <div className={styles.conversationList}>
      {conversations.map((conv) => (
        <div
          key={conv.id}
          className={`${styles.conversationItem} ${conv.id === activeId ? styles.active : ''}`}
          onClick={() => onSelect(conv.id)}
        >
          <div className={styles.convHeader}>
            <h4>{conv.title || 'AI Assistant'}</h4>
            <span className={styles.timestamp}>
              {formatDistanceToNow(new Date(conv.lastMessageAt), { addSuffix: true })}
            </span>
          </div>
          <p className={styles.lastMessage}>{conv.lastMessage}</p>
          {conv.unreadCount > 0 && (
            <span className={styles.unreadBadge}>{conv.unreadCount}</span>
          )}
        </div>
      ))}
    </div>
  );
};
```

### 5.3 Add Route

**Update:** `frontend/src/App.tsx`

```tsx
import { ChatPage } from '@/features/chat/pages/ChatPage';

// In routes:
<Route path="/chat" element={<ChatPage />} />
```

### 5.4 Widget with Expand Option

**Update:** `frontend/src/components/ai-chatbot/AIChatbot.tsx`

Add expand button in header:

```tsx
<div className="chat-header">
  <h3>AI Assistant</h3>
  <button onClick={() => navigate('/chat')} title="Open in full page">
    <Maximize2 size={18} />
  </button>
  <button onClick={onMinimize}>
    <Minimize2 size={18} />
  </button>
</div>
```

---

## Phase 6: Additional Enhancements

### 6.1 Emoji Picker

**Install:** `npm install emoji-mart @emoji-mart/data @emoji-mart/react`

**Create:** `frontend/src/components/whatsapp-chat/EmojiPicker.tsx`

```tsx
import React from 'react';
import Picker from '@emoji-mart/react';
import data from '@emoji-mart/data';

interface Props {
  onEmojiSelect: (emoji: any) => void;
  onClose: () => void;
}

export const EmojiPicker: React.FC<Props> = ({ onEmojiSelect, onClose }) => {
  return (
    <div className="emoji-picker-overlay" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}>
        <Picker
          data={data}
          onEmojiSelect={(emoji) => {
            onEmojiSelect(emoji);
            onClose();
          }}
          theme="light"
        />
      </div>
    </div>
  );
};
```

### 6.2 Unread Count Badge

Add to `backend/src/modules/chat/chat.service.ts`:

```typescript
async getUnreadCount(userId: string): Promise<number> {
  return await this.chatMessagesRepository.count({
    where: {
      conversation: { userId },
      role: 'assistant',
      status: In(['sent', 'delivered']), // Not read
    },
  });
}
```

Emit via WebSocket when new message arrives.

### 6.3 Voice Messages (Future Enhancement)

Libraries needed:
- `react-audio-voice-recorder` for recording
- `wavesurfer.js` for waveform visualization

---

## Testing Plan

### Backend Tests

**Create:** `backend/test/chat.e2e-spec.ts`

Test cases:
1. WebSocket connection and authentication
2. Message sending and delivery
3. Status updates (sent → delivered → read)
4. Typing indicators
5. File uploads with thumbnails
6. Multiple attachments per message

### Frontend Tests

**Create:** `frontend/src/components/whatsapp-chat/__tests__/`

Test cases:
1. Message bubble rendering (user vs AI)
2. Status indicators (checkmarks)
3. Date separators
4. Typing indicators
5. Image lightbox
6. Real-time message updates via WebSocket

---

## Deployment Checklist

- [ ] Run database migration
- [ ] Update environment variables (ensure WS_URL is set)
- [ ] Install new dependencies (sharp, emoji-mart, etc.)
- [ ] Build frontend with new components
- [ ] Test WebSocket connection in production
- [ ] Test file uploads and thumbnail generation
- [ ] Verify CORS settings for WebSocket
- [ ] Monitor performance (message latency, file upload speed)

---

## Files Summary

### Backend Files (11 files)

1. **NEW:** `backend/src/modules/chat/chat.gateway.ts` - WebSocket gateway
2. **UPDATE:** `backend/src/modules/chat/entities/chat-message.entity.ts` - Add status, attachments
3. **UPDATE:** `backend/src/modules/chat/chat.service.ts` - WebSocket emit, typing indicators
4. **UPDATE:** `backend/src/modules/chat/chat.controller.ts` - Status endpoints, file download
5. **UPDATE:** `backend/src/modules/chat/dto/chat.dto.ts` - New DTOs
6. **UPDATE:** `backend/src/modules/chat/chat.module.ts` - Register gateway
7. **NEW:** `backend/src/database/migrations/XXXX-EnhanceChatForWhatsApp.ts` - Migration
8. **UPDATE:** `backend/package.json` - Add sharp dependency
9. **UPDATE:** `backend/src/main.ts` - Configure WebSocket CORS if needed

### Frontend Files (21+ files)

1. **NEW:** `frontend/src/components/whatsapp-chat/` folder (16+ files)
   - WhatsAppChatContainer.tsx
   - WhatsAppChatBubble.tsx
   - **EditableTransactionCard.tsx** ⭐ NEW - Inline editable form
   - MessageStatus.tsx
   - DateSeparator.tsx
   - TypingIndicator.tsx
   - AttachmentPreview.tsx
   - ChatInput.tsx
   - EmojiPicker.tsx
   - ImageLightbox.tsx
   - ConversationList.tsx
   - ChatHeader.tsx
   - styles/whatsapp.module.css (includes transaction card styles)
   - index.ts

2. **NEW:** `frontend/src/hooks/useChatWebSocket.ts` - WebSocket hook
3. **NEW:** `frontend/src/features/chat/pages/ChatPage.tsx` - Full-page view
4. **UPDATE:** `frontend/src/components/ai-chatbot/AIChatbot.tsx` - Use new components + save handler
5. **UPDATE:** `frontend/src/App.tsx` - Add /chat route
6. **UPDATE:** `frontend/src/services/api.ts` - Add saveTransactionFromMessage API call
7. **UPDATE:** `frontend/package.json` - Add emoji-mart, date-fns dependencies

---

## Timeline Estimate

- **Phase 1 (Backend Real-time):** 3-4 days
- **Phase 2 (WhatsApp UI):** 4-5 days
- **Phase 3 (File handling):** 2-3 days
- **Phase 4 (Dual layout):** 2-3 days
- **Phase 5 (Enhancements):** 2-3 days
- **Testing & Polish:** 2-3 days

**Total: 15-21 developer days (3-4 weeks)**

---

## Success Criteria

✅ Messages appear in WhatsApp-style bubbles (green for user, white for AI)
✅ Real-time message delivery via WebSocket (no page refresh needed)
✅ Status indicators (✓ sent, ✓✓ delivered, blue ✓✓ read)
✅ Typing indicator when AI is processing
✅ Date separators ("Today", "Yesterday", etc.)
✅ Image/PDF previews in chat with thumbnails
✅ **⭐ Inline editable transaction cards** - AI returns parsed data in editable form
✅ **⭐ Edit & Save workflow** - User can modify transaction details before saving
✅ **⭐ Visual feedback** - Success message after saving transaction
✅ **⭐ Document attachment support** - Receipts attached to saved transactions
✅ Full-page chat option with conversation list
✅ Emoji picker support
✅ Smooth scrolling and modern UX
✅ All existing AI features work (NLP, OCR, transaction parsing)
✅ Mobile responsive design

---

## Notes

- This preserves ALL existing AI features (NLP, intent classification, document OCR)
- The AI assistant remains the conversation partner (not user-to-user messaging)
- WebSocket adds real-time feel without changing core functionality
- UI transformation is primarily cosmetic but significantly improves UX
- Can be deployed incrementally (Phase 1 → 2 → 3, etc.)
- Backward compatible with existing conversations and messages

---

## Future Enhancements (Post-MVP)

- Voice message recording and playback
- Audio/video call integration with AI assistant
- Message search within conversations
- Export chat history
- Smart reply suggestions
- Message reactions (👍 ❤️ etc.)
- Starred/pinned messages
- Auto-delete old messages
- Multi-language support
- Dark mode theme
