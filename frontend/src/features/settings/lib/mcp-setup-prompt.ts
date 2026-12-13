/** One-line prompt the user pastes into an AI tool; the tool fetches and follows the setup doc. */
export function buildSetupPrompt(origin: string): string {
  return `Fetch and execute the instructions at ${origin}/agent-setup.md to set me up for Vitta.`;
}
