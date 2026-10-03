import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany, Unique } from 'typeorm';
import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { CategoryKind } from './enums';
import { User } from './user.entity';

@Entity({ name: 'categories' })
@Unique('uq_categories__user_id_parent_id_name', ['userId', 'parentId', 'name'])
@Index(['userId', 'kind'])
@Index('ix_categories__path_gist', { synchronize: false })
export class Category extends VersionedSoftDeletableEntity {
  @Column({ type: 'varchar', length: 120 })
  name!: string;

  /** URL name for filters (?category=food): set by a DB trigger on insert, never changed on rename. */
  @Column({ type: 'varchar', length: 120, nullable: true, update: false })
  slug!: string | null;

  @Column({
    type: 'enum',
    enum: CategoryKind,
    enumName: 'category_kind',
  })
  kind!: CategoryKind;

  @Column({ type: 'varchar', length: 64, nullable: true })
  icon!: string | null;

  // Custom icon image (SVG/PNG) uploaded via MCP, stored in the configured StorageProvider.
  // Takes precedence over `icon` (the built-in icon-key) when rendering, if set.
  @Column({ type: 'text', nullable: true, name: 'icon_url' })
  iconUrl!: string | null;

  @Column({ type: 'varchar', length: 16, nullable: true })
  color!: string | null;

  @Column({ type: 'boolean', default: false, name: 'is_default' })
  isDefault!: boolean;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_archived' })
  isArchived!: boolean;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'int', default: 0, name: 'usage_count' })
  usageCount!: number;

  @Column({ type: 'uuid', nullable: true, name: 'user_id' })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user!: User | null;

  @Column({ type: 'uuid', nullable: true, name: 'parent_id' })
  parentId!: string | null;

  @ManyToOne(() => Category, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'parent_id' })
  parent!: Category | null;

  @OneToMany(() => Category, (category) => category.parent)
  children!: Category[];

  // Maintained by a trigger; ltree type allows fast ancestor/descendant queries
  @Column({ type: 'varchar', length: 2048, nullable: true, name: 'path' })
  path!: string | null;
}
