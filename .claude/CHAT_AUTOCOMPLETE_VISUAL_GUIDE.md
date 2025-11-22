# Chat Autocomplete - Visual Guide

## 🎨 How the Autocomplete Works

### User types `#` in chat:
```
┌─────────────────────────────────────────────┐
│ Chat Input                                  │
├─────────────────────────────────────────────┤
│ I spent $50 on groceries #█                 │
└─────────────────────────────────────────────┘
                ↓
┌─────────────────────────────────────────────┐
│ # Select a category or tag                  │
├─────────────────────────────────────────────┤
│ 🏷️  Food              [Category]  ← selected│
│ 🏷️  Groceries         [Category]            │
│ #  Household          [Tag]                 │
│ #  Shopping           [Tag]                 │
└─────────────────────────────────────────────┘
```

### User types `@` in chat:
```
┌─────────────────────────────────────────────┐
│ Chat Input                                  │
├─────────────────────────────────────────────┤
│ Split dinner with @█                        │
└─────────────────────────────────────────────┘
                ↓
┌─────────────────────────────────────────────┐
│ @ Select a group or person                  │
├─────────────────────────────────────────────┤
│ 👥 Family             [Group]    ← selected │
│ 👥 Roommates          [Group]               │
│ 👥 Work Team          [Group]               │
└─────────────────────────────────────────────┘
```

### Filtering in action:
```
User types: #foo

┌─────────────────────────────────────────────┐
│ I spent $50 on #foo█                        │
└─────────────────────────────────────────────┘
                ↓
┌─────────────────────────────────────────────┐
│ # Select a category or tag                  │
├─────────────────────────────────────────────┤
│ 🏷️  Food              [Category]  ← selected│
│ #  Food-related       [Tag]                 │
└─────────────────────────────────────────────┘
(Only matching items shown)
```

## ⌨️ Keyboard Controls

| Key | Action |
|-----|--------|
| `↑` | Move selection up |
| `↓` | Move selection down |
| `Enter` / `Tab` | Select highlighted item |
| `Esc` | Close autocomplete |
| Type to continue | Filter results |

## 🎯 Component Structure

```
ChatInputWithAutocomplete
│
├─ Input Field
│  └─ Detects # or @ while typing
│
├─ Autocomplete Dropdown (conditional)
│  ├─ Header (shows what you're selecting)
│  └─ Options List
│     ├─ Option 1 (with icon, name, badge)
│     ├─ Option 2
│     └─ Option N...
│
└─ Helper Text
   └─ Shows keyboard shortcuts
```

## 🔄 Data Flow

```
User types "#"
    ↓
Component detects trigger
    ↓
Fetch categories & tags from API
    ↓
Filter by user's query
    ↓
Display in dropdown
    ↓
User selects option (click/keyboard)
    ↓
Insert formatted text into input
    ↓
Close autocomplete
    ↓
User continues typing or sends message
```

## 💬 Message Examples

### Input Examples:
```
✅ "I spent $50 on groceries #Food"
   → Creates expense with Food category

✅ "Paid $100 for dinner with @Family #Restaurant"
   → Creates expense linked to Family group, Restaurant category

✅ "Received $500 salary #Income #Work"
   → Creates income with Income category and Work tag

✅ "Split $80 electricity bill with @Roommates equally"
   → Creates shared expense with Roommates group
```

### What Gets Autocompleted:

**Categories** (from your budget categories):
- Food, Transportation, Entertainment, Utilities, etc.

**Tags** (custom labels):
- Work, Personal, Urgent, Recurring, etc.

**Groups** (shared expense groups):
- Family, Friends, Roommates, Work Team, etc.

## 🎨 Visual Design

### Color Codes:
- 🔵 **Category Badge**: Blue background (`bg-blue-100 text-blue-700`)
- 🟣 **Tag Badge**: Purple background (`bg-purple-100 text-purple-700`)
- 🟢 **Group Badge**: Green background (`bg-green-100 text-green-700`)

### States:
- **Default**: White background, gray border
- **Hover**: Light gray background (`hover:bg-gray-100`)
- **Selected**: Blue background with blue left border (`bg-blue-50 border-l-2 border-blue-500`)

### Icons:
- `#` (Hash) - Categories and Tags
- `@` (AtSign) - Groups and People
- `👥` (Users) - Group entries

## 🔧 Integration Example

Replace your current input in `AIChatbot.tsx`:

### Before:
```tsx
<input
  type="text"
  value={message}
  onChange={(e) => setMessage(e.target.value)}
  onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
  placeholder="Type a message..."
  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm"
/>
```

### After:
```tsx
<ChatInputWithAutocomplete
  value={message}
  onChange={setMessage}
  onSubmit={handleSend}
  placeholder="Type @ or # for suggestions..."
  disabled={sendMessageMutation.isPending}
  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
/>
```

## 📱 Responsive Behavior

- **Mobile**: Dropdown adjusts to screen width
- **Desktop**: Fixed width with scrollable content
- **Max Items**: Shows up to 10 results at once
- **Scroll**: Auto-scrolls selected item into view

## 🚦 Edge Cases Handled

✅ No results found → Dropdown closes
✅ User deletes # or @ → Dropdown closes
✅ Multiple # or @ in message → Only autocompletes current one
✅ Cursor in middle of word → Replaces word correctly
✅ Click outside → Dropdown stays open (user must select or escape)
✅ Fast typing → Debounced filtering

## 🎁 Bonus Features

1. **Smart Cursor Positioning**: After selection, cursor moves to the right place
2. **Space Auto-added**: Selecting an item adds a space after it
3. **Case-insensitive Search**: "food" matches "Food" and "FOOD"
4. **Visual Feedback**: Clear indication of what's selected
5. **Accessible**: Works with keyboard only (no mouse needed)

Your autocomplete component is **production-ready** and provides a polished, professional user experience! 🎉
