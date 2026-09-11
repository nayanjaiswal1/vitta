import { Injectable } from '@nestjs/common';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import { RegexStatementParserPlugin } from './regex-statement-parser.plugin';
import { TableStatementParserPlugin } from './table-statement-parser.plugin';
import { CreditCardStatementParserPlugin } from './credit-card-statement-parser.plugin';
import { NormalizedStatementDocument } from './statement-parsing.types';

@Injectable()
export class StatementParserPluginRegistryService {
  private readonly plugins: StatementParserPlugin[];

  constructor(
    regexPlugin: RegexStatementParserPlugin,
    tablePlugin: TableStatementParserPlugin,
    creditCardPlugin: CreditCardStatementParserPlugin,
  ) {
    this.plugins = [creditCardPlugin, tablePlugin, regexPlugin];
  }

  async rank(document: NormalizedStatementDocument): Promise<StatementParserPlugin[]> {
    const scored = await Promise.all(
      this.plugins.map(async (plugin) => ({
        plugin,
        score: await plugin.supports(document),
      })),
    );

    return scored
      .sort((left, right) => right.score - left.score)
      .filter((entry) => entry.score > 0)
      .map((entry) => entry.plugin);
  }
}
