import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { encryptedTransformer } from '../common/transformers';

@Entity({ name: 'deleted_users' })
@Index(['originalUserId'], { unique: true })
export class DeletedUser extends BaseEntity {
  @Column({ type: 'uuid', name: 'original_user_id' })
  originalUserId!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  reason!: string | null;

  @Column({
    type: 'text',
    nullable: true,
    name: 'encrypted_metadata',
    transformer: encryptedTransformer,
  })
  encryptedMetadata!: string | null;

  @Column({ type: 'timestamptz', name: 'deleted_at' })
  deletedAt!: Date;
}
