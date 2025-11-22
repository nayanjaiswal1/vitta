# Chat History Implementation Plan

## Overview
Implement a complete chat flow with persistent history storage for the AI chatbot feature.

## Current State
- Chat conversations are stored in memory (Map) in the backend
- Frontend maintains messages in component state
- No persistence - history is lost on page refresh or server restart
- No conversation management features

## Implementation Steps

### 1. Database Entities

#### ChatConversation Entity
- id (UUID)
- userId (FK to User)
- title (auto-generated from first message)
- createdAt
- updatedAt
- lastMessageAt
- metadata (JSON - for context storage)
- isArchived (boolean)

#### ChatMessage Entity
- id (UUID)
- conversationId (FK to ChatConversation)
- role (enum: 'user', 'assistant', 'system')
- content (text)
- intent (enum - MessageIntent)
- confidence (float)
- parsedData (JSON - extracted entities, amounts, etc.)
- actionResult (JSON - result of executed actions)
- createdAt
- metadata (JSON)

### 2. Backend Updates

#### New DTOs
- CreateConversationDto
- UpdateConversationDto
- GetConversationsDto (with pagination)

#### Chat Service Updates
- Replace in-memory Map with database persistence
- Add conversation CRUD operations
- Add message persistence on send
- Load conversation history from database
- Auto-generate conversation titles
- Archive old conversations

#### Chat Controller Updates
- GET /chat/conversations - List all conversations
- POST /chat/conversations - Create new conversation
- GET /chat/conversations/:id - Get conversation with messages
- PATCH /chat/conversations/:id - Update conversation (rename, archive)
- DELETE /chat/conversations/:id - Delete conversation
- GET /chat/conversations/:id/messages - Get messages (paginated)

### 3. Frontend Updates

#### New Components
- ConversationList - Sidebar showing all conversations
- ConversationHeader - Show conversation title, actions
- MessageList - Scrollable message history
- ConversationSettings - Rename, delete, archive

#### AIChatbot Component Updates
- Load conversation list on mount
- Switch between conversations
- Create new conversation
- Load message history when switching conversations
- Persist messages to backend
- Show conversation management UI

#### State Management
- Add conversation state to component
- Track active conversation
- Handle conversation switching
- Manage message pagination

### 4. Features

#### Conversation Management
- Create new conversation
- Rename conversation
- Delete conversation
- Archive conversation
- Search conversations

#### Message Features
- Load message history
- Pagination for old messages
- Message timestamps
- Message metadata display
- Copy message content

#### Auto-features
- Auto-generate conversation title from first message
- Auto-save messages
- Auto-create conversation on first message
- Context preservation across messages

## File Changes

### Backend
- `backend/src/database/entities/chat-conversation.entity.ts` (NEW)
- `backend/src/database/entities/chat-message.entity.ts` (NEW)
- `backend/src/database/entities/index.ts` (UPDATE)
- `backend/src/modules/chat/dto/chat.dto.ts` (UPDATE)
- `backend/src/modules/chat/chat.service.ts` (UPDATE)
- `backend/src/modules/chat/chat.controller.ts` (UPDATE)
- `backend/src/modules/chat/chat.module.ts` (UPDATE)

### Frontend
- `frontend/src/components/ai-chatbot/AIChatbot.tsx` (UPDATE)
- `frontend/src/components/ai-chatbot/ConversationList.tsx` (NEW)
- `frontend/src/components/ai-chatbot/ConversationHeader.tsx` (NEW)
- `frontend/src/components/ai-chatbot/MessageList.tsx` (NEW)
- `frontend/src/services/api.ts` (UPDATE)
- `frontend/src/types/chat.types.ts` (NEW)

## Benefits
1. Persistent chat history across sessions
2. Multiple conversation support
3. Better UX with conversation management
4. Searchable conversation history
5. Context preservation
6. Better analytics and insights from chat data
