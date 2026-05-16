import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { Category } from './category.entity';
import { User } from './user.entity';

@Entity({ name: 'user_category_preferences' })
@Index('uq_user_category_preferences__user_id_category_id', ['userId', 'categoryId'], {
  unique: true,
})
export class UserCategoryPreference extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'uuid', name: 'category_id' })
  categoryId!: string;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  category!: Category;

  @Column({ type: 'boolean', default: false, name: 'is_hidden' })
  isHidden!: boolean;

  @Column({ type: 'int', nullable: true, name: 'sort_order' })
  sortOrder!: number | null;
}
