import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { chatApi } from '@services/api';
import AIPage from './AIPage';

vi.mock('@services/api', () => ({ chatApi: { getSuggestions: vi.fn(), sendMessage: vi.fn() } }));

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  // Shapes as the axios client returns them: already unwrapped from {success, data}.
  vi.mocked(chatApi.getSuggestions).mockResolvedValue([
    { text: 'Check my balance', command: 'What is my total balance?' },
  ]);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <AIPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
});

const send = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Check my balance' }));
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
};

it('shows the reply and continues the conversation the server created', async () => {
  vi.mocked(chatApi.sendMessage).mockResolvedValue({ conversationId: 'c1', message: 'You have 5' });
  await send();
  expect(await screen.findByText('You have 5')).toBeInTheDocument();
  expect(chatApi.sendMessage).toHaveBeenLastCalledWith({
    message: 'What is my total balance?',
    conversationId: undefined,
  });

  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'And last month?' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await vi.waitFor(() =>
    expect(chatApi.sendMessage).toHaveBeenLastCalledWith({
      message: 'And last month?',
      conversationId: 'c1',
    }),
  );
});

it('says so when a message fails, and sends the same text again', async () => {
  vi.mocked(chatApi.sendMessage)
    .mockRejectedValueOnce(new Error('down'))
    .mockResolvedValueOnce({ conversationId: 'c1', message: 'Back now' });
  await send();
  fireEvent.click(await screen.findByRole('button', { name: 'Send again' }));
  expect(await screen.findByText('Back now')).toBeInTheDocument();
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});
