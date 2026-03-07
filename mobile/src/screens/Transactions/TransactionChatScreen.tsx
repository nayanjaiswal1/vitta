import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Surface, Text, TextInput } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import api from '../../api';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  transactionCard?: {
    transactionId: string;
    title: string;
    subtitle?: string;
    amount: number;
    currency: string;
    status?: string;
    scope?: string;
  };
}

export const TransactionChatScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Describe a transaction or shared expense. I will ask for anything missing and save it as confirmed or pending review.',
    },
  ]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSend = async () => {
    const trimmed = message.trim();
    if (!trimmed || submitting) {
      return;
    }

    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}-user`, role: 'user', content: trimmed },
    ]);
    setMessage('');
    setSubmitting(true);

    try {
      let activeConversationId = conversationId;
      if (!activeConversationId) {
        const createdConversation: any = await api.createConversation({
          title: trimmed.slice(0, 32),
        });
        activeConversationId = createdConversation.id;
        setConversationId(activeConversationId);
      }

      const response: any = await api.sendChatMessage({
        message: trimmed,
        conversationId: activeConversationId || undefined,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          content: response.message,
          transactionCard: response.actionResult?.transactionCard,
        },
      ]);
    } catch (error: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-error`,
          role: 'assistant',
          content:
            error?.response?.data?.message || 'I could not process that transaction request.',
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.messages}>
        {messages.map((item) => (
          <View
            key={item.id}
            style={[
              styles.messageRow,
              item.role === 'user' ? styles.userRow : styles.assistantRow,
            ]}
          >
            <Surface
              style={[
                styles.bubble,
                item.role === 'user' ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              <Text style={item.role === 'user' ? styles.userText : styles.assistantText}>
                {item.content}
              </Text>
            </Surface>

            {item.transactionCard ? (
              <Button
                mode="outlined"
                style={styles.cardButton}
                onPress={() =>
                  navigation.navigate('TransactionDetail', { id: item.transactionCard!.transactionId })
                }
              >
                {item.transactionCard.title} • {item.transactionCard.currency}{' '}
                {Number(item.transactionCard.amount).toFixed(2)}
              </Button>
            ) : null}
          </View>
        ))}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          mode="outlined"
          value={message}
          onChangeText={setMessage}
          placeholder="Record a transaction..."
          style={styles.input}
          multiline
        />
        <Button mode="contained" onPress={handleSend} loading={submitting} disabled={submitting}>
          Send
        </Button>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  messages: {
    padding: 16,
    gap: 12,
  },
  messageRow: {
    gap: 8,
  },
  userRow: {
    alignItems: 'flex-end',
  },
  assistantRow: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '88%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: '#2563EB',
  },
  assistantBubble: {
    backgroundColor: '#FFFFFF',
  },
  userText: {
    color: '#FFFFFF',
  },
  assistantText: {
    color: '#0F172A',
  },
  cardButton: {
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  inputBar: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    padding: 16,
    gap: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
  },
});

export default TransactionChatScreen;
