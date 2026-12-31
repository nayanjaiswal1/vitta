import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';

export type ChangeEntity = 'transaction' | 'account' | 'verification';
export type ChangeAction = 'create' | 'update' | 'delete';

/** One row touched by a change set. `before` holds the fields an `update` overwrote. */
export interface ChangeRecord {
  entity: ChangeEntity;
  id: string;
  action: ChangeAction;
  before?: Record<string, unknown>;
}

/**
 * A versioned batch of data changes (a statement upload, a bulk edit, ...). Any feature can
 * record one through ChangeHistoryService; reverting it restores the state before it.
 */
@Entity({ name: 'change_sets' })
@Index(['userId', 'createdAt'])
export class ChangeSet extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  /** Which feature produced it, e.g. `statement_sync`. */
  @Column({ type: 'varchar', length: 40 })
  source!: string;

  @Column({ type: 'varchar', length: 255 })
  label!: string;

  @Column({ type: 'jsonb', default: () => "'{}'::jsonb" })
  summary!: Record<string, number>;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  changes!: ChangeRecord[];

  @Column({ type: 'timestamptz', nullable: true, name: 'reverted_at' })
  revertedAt!: Date | null;
}
