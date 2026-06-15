import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../common/base.entity';
import { encryptedTransformer } from '../common/transformers';
import { AIProvider } from './enums';
import { User } from './user.entity';

@Entity({ name: 'ai_configs' })
@Index(['userId'])
@Unique(['userId', 'provider'])
export class AiConfig extends BaseEntity {
  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ type: 'enum', enum: AIProvider, enumName: 'ai_provider' })
  provider!: AIProvider;

  @Column({
    type: 'text',
    name: 'api_key_encrypted',
    transformer: encryptedTransformer,
  })
  apiKey!: string;

  @Column({ type: 'varchar', length: 120, nullable: true, name: 'model_override' })
  modelOverride!: string | null;

  @Column({ type: 'varchar', length: 512, nullable: true, name: 'api_endpoint' })
  apiEndpoint!: string | null;

  @Column({ type: 'int', nullable: true })
  timeout!: number | null;

  @Column({ type: 'jsonb', nullable: true, name: 'model_parameters' })
  modelParameters!: Record<string, unknown> | null;

  @Column({
    type: 'text',
    array: true,
    default: () => "'{}'::text[]",
    name: 'features',
  })
  features!: string[];

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive!: boolean;

  @Column({ type: 'text', nullable: true, name: 'error_message' })
  errorMessage!: string | null;

  @Column({ type: 'timestamptz', nullable: true, name: 'last_used_at' })
  lastUsedAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true, name: 'extra_config' })
  extraConfig!: Record<string, unknown> | null;
}
