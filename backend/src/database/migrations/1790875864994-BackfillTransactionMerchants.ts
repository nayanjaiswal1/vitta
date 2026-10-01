import { MigrationInterface, QueryRunner } from 'typeorm';
import { matchBank } from '../../../../shared/brands/banks';
import { canonicalMerchantName, matchMerchant } from '../../../../shared/brands/merchants';

const BATCH = 1000;

/**
 * Data only (no schema change). `merchant_name` becomes the one place a transaction's merchant
 * lives, as `TransactionMerchantSubscriber` keeps it from now on:
 * - receipts kept it in `metadata.merchantName` and emails in `metadata.merchant` — moved into
 *   the column, keys dropped. An email statement's lines all carried the bank's name there, so
 *   a value that is just a bank is skipped;
 * - known brands get their canonical name ("SWIGGY LIMITED" → "Swiggy");
 * - rows with no merchant get one from the description when it names a known brand.
 */
export class BackfillTransactionMerchants1790875864994 implements MigrationInterface {
  name = 'BackfillTransactionMerchants1790875864994';

  public async up(queryRunner: QueryRunner): Promise<void> {
    let lastId = '00000000-0000-0000-0000-000000000000';
    for (;;) {
      const rows: {
        id: string;
        description: string | null;
        merchant_name: string | null;
        meta_merchant: string | null;
        doc_merchant: string | null;
        email_merchant: string | null;
      }[] = await queryRunner.query(
        `SELECT id, description, merchant_name,
                metadata->>'merchantName' AS meta_merchant,
                metadata->'documentSummary'->>'merchantName' AS doc_merchant,
                metadata->>'merchant' AS email_merchant
           FROM transactions WHERE id > $1 ORDER BY id LIMIT $2`,
        [lastId, BATCH],
      );
      if (!rows.length) break;
      lastId = rows[rows.length - 1].id;

      const ids: string[] = [];
      const names: string[] = [];
      for (const row of rows) {
        const emailMerchant = matchBank(row.email_merchant) ? null : row.email_merchant;
        const name =
          canonicalMerchantName(
            row.merchant_name ?? row.meta_merchant ?? row.doc_merchant ?? emailMerchant,
          ) ??
          matchMerchant(row.description)?.name ??
          null;
        if (name && name !== row.merchant_name) {
          ids.push(row.id);
          names.push(name.slice(0, 255));
        }
      }
      if (ids.length) {
        await queryRunner.query(
          `UPDATE transactions t SET merchant_name = v.name
             FROM unnest($1::uuid[], $2::varchar[]) AS v(id, name) WHERE t.id = v.id`,
          [ids, names],
        );
      }
    }
    await queryRunner.query(
      `UPDATE transactions SET metadata = metadata - 'merchantName' - 'merchant'
         WHERE metadata ?| array['merchantName', 'merchant']`,
    );
  }

  public async down(): Promise<void> {
    // Not reversible, and nothing needs restoring: merchants were only filled in or tidied (a
    // receipt's own merchant is still in metadata.documentSummary).
  }
}
