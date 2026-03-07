import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ChatMessages from './ChatMessages';

describe('ChatMessages', () => {
  it('opens transaction details from assistant transaction cards', async () => {
    const user = userEvent.setup();
    const onOpenTransaction = vi.fn();

    render(
      <ChatMessages
        messages={[
          {
            role: 'assistant',
            content: 'Saved as pending review.',
            timestamp: new Date('2026-03-07T10:00:00.000Z'),
            transactionCard: {
              transactionId: 'txn-42',
              title: 'Dinner',
              subtitle: 'Shared expense',
              amount: 800,
              currency: 'INR',
              status: 'pending_review',
              scope: 'shared',
            },
          },
        ]}
        messagesEndRef={{ current: null }}
        processingStage="idle"
        getProcessingMessage={() => ''}
        handleConfirmTransaction={vi.fn()}
        handleCancelExtraction={vi.fn()}
        isSubmitting={false}
        suggestions={[]}
        handleSuggestion={vi.fn()}
        onOpenTransaction={onOpenTransaction}
      />,
    );

    const transactionButton = screen.getByRole('button', { name: /Dinner/i });

    await user.click(transactionButton);

    expect(onOpenTransaction).toHaveBeenCalledWith('txn-42');
    expect(transactionButton).toHaveTextContent(/shared/i);
    expect(transactionButton).toHaveTextContent(/pending_review/i);
  });
});
