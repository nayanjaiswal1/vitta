import {
  NormalizedStatementDocument,
  StatementAiExtractionResult,
  StatementAiProviderName,
} from './statement-parsing.types';

export interface StatementAiProvider {
  readonly name: StatementAiProviderName;
  isAvailable(): boolean;
  extract(document: NormalizedStatementDocument): Promise<StatementAiExtractionResult>;
}
