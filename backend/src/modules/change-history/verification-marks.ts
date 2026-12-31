import type { Repository } from 'typeorm';
import type { ChangeRecord, Transaction } from '@database/entities';

/**
 * Marks rows as verified by a statement (`metadata.statementVerification`). One record covers the
 * whole batch: its `id` is the stamp's time, `before` each row's earlier mark (null = none).
 */
export async function markVerified(
  repository: Repository<Transaction>,
  userId: string,
  ids: string[],
  label: string,
): Promise<ChangeRecord | null> {
  if (!ids.length) return null;
  const at = new Date().toISOString();
  const [rows] = (await repository.query(
    `WITH old AS (
       SELECT id, metadata->'statementVerification' AS mark FROM transactions
       WHERE id = ANY($1::uuid[]) AND user_id = $2 FOR UPDATE
     )
     UPDATE transactions t
     SET metadata = COALESCE(t.metadata, '{}'::jsonb) || $3::jsonb, updated_at = now()
     FROM old WHERE t.id = old.id
     RETURNING t.id, old.mark`,
    [ids, userId, JSON.stringify({ statementVerification: { at, label } })],
  )) as [{ id: string; mark: unknown }[], number];
  if (!rows.length) return null;
  return {
    entity: 'verification',
    id: at,
    action: 'update',
    before: Object.fromEntries(rows.map((r) => [r.id, r.mark ?? null])),
  };
}

/** Puts the earlier marks back; a row that a later statement has marked since is left alone. */
export async function restoreMarks(
  repository: Repository<Transaction>,
  userId: string,
  { id: at, before = {} }: Pick<ChangeRecord, 'id' | 'before'>,
): Promise<void> {
  await repository.query(
    `UPDATE transactions t
     SET metadata = CASE WHEN p.mark = 'null'::jsonb THEN t.metadata - 'statementVerification'
                         ELSE t.metadata || jsonb_build_object('statementVerification', p.mark) END,
         updated_at = now()
     FROM jsonb_each($1::jsonb) AS p(id, mark)
     WHERE t.id = p.id::uuid AND t.user_id = $2
       AND t.metadata->'statementVerification'->>'at' = $3`,
    [JSON.stringify(before), userId, at],
  );
}
