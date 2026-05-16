import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { SoftDeletableEntity } from '../common/base.entity';
import { User } from './user.entity';

@Entity({ name: 'tags' })
@Unique('uq_tags__user_id_name', ['userId', 'name'])
@Index(['userId'])
export class Tag extends SoftDeletableEntity {
  @Column({ type: 'varchar', length: 64 })
  name!: string;

  @Column({ type: 'varchar', length: 16, nullable: true })
  color!: string | null;

  @Column({ type: 'boolean', default: false, name: 'is_default' })
  isDefault!: boolean;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;
}
