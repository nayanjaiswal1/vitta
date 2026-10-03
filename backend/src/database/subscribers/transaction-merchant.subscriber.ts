import { EntitySubscriberInterface, EventSubscriber, InsertEvent, UpdateEvent } from 'typeorm';
import { canonicalMerchantName, matchMerchant } from '../../../../shared/brands/merchants';
import { Transaction } from '../entities/transaction.entity';

const fromDescription = (description: string | null | undefined) =>
  matchMerchant(description)?.name ?? null;

/**
 * Keeps `merchantName` filled and tidy on every save, whatever the source (form, API, MCP,
 * statement sync, email, import, revert): a known brand is stored by its canonical name
 * ("SWIGGY LIMITED" → "Swiggy"), and a missing merchant is read from the description
 * ("UPI/SWIGGY/4123@axisbank" → "Swiggy").
 *
 * ponytail: QueryBuilder `.update()` calls carry no old row, so they're skipped; none of them
 * touch description or merchant today.
 */
@EventSubscriber()
export class TransactionMerchantSubscriber implements EntitySubscriberInterface<Transaction> {
  listenTo() {
    return Transaction;
  }

  beforeInsert({ entity }: InsertEvent<Transaction>) {
    if (!entity) return;
    entity.merchantName =
      canonicalMerchantName(entity.merchantName) ?? fromDescription(entity.description);
    if (!entity.name) entity.name = entity.merchantName || entity.description;
  }

  beforeUpdate({ entity, databaseEntity: before }: UpdateEvent<Transaction>) {
    if (!entity || !before) return;
    const merchant = canonicalMerchantName(entity.merchantName);
    if (merchant !== before.merchantName) {
      // Set by the caller: tidy it, or — when cleared — fall back to the description.
      entity.merchantName = merchant ?? fromDescription(entity.description);
      return;
    }
    // Unchanged: while the merchant came from the old description, follow a new one that names
    // another brand. A merchant someone typed in is never overwritten.
    const wasDerived =
      !before.merchantName || before.merchantName === fromDescription(before.description);
    if (wasDerived)
      entity.merchantName = fromDescription(entity.description) ?? before.merchantName;
  }
}
