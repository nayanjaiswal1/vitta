import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from 'typeorm';

export class AddSubscriptionAndPromoCodeEntities1735689600000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create subscription_plans table
    await queryRunner.createTable(
      new Table({
        name: 'subscription_plans',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'tier',
            type: 'varchar',
            isUnique: true,
          },
          {
            name: 'name',
            type: 'varchar',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'monthlyPrice',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'yearlyPrice',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'currency',
            type: 'varchar',
            default: "'USD'",
          },
          {
            name: 'features',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
          },
          {
            name: 'isPopular',
            type: 'boolean',
            default: false,
          },
          {
            name: 'sortOrder',
            type: 'int',
            default: 0,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create addon_catalog table
    await queryRunner.createTable(
      new Table({
        name: 'addon_catalog',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'slug',
            type: 'varchar',
            isUnique: true,
          },
          {
            name: 'name',
            type: 'varchar',
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'type',
            type: 'varchar',
          },
          {
            name: 'price',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'currency',
            type: 'varchar',
            default: "'USD'",
          },
          {
            name: 'quantity',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'unit',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'isRecurring',
            type: 'boolean',
            default: true,
          },
          {
            name: 'billingCycle',
            type: 'varchar',
            isNullable: true,
          },
          {
            name: 'validityDays',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'isActive',
            type: 'boolean',
            default: true,
          },
          {
            name: 'sortOrder',
            type: 'int',
            default: 0,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create promo_codes table
    await queryRunner.createTable(
      new Table({
        name: 'promo_codes',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'code',
            type: 'varchar',
            isUnique: true,
          },
          {
            name: 'type',
            type: 'varchar',
          },
          {
            name: 'discountValue',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: true,
          },
          {
            name: 'freeTrialDays',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'description',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'maxUses',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'currentUses',
            type: 'int',
            default: 0,
          },
          {
            name: 'maxUsesPerUser',
            type: 'int',
            isNullable: true,
          },
          {
            name: 'validFrom',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'validUntil',
            type: 'timestamp',
            isNullable: true,
          },
          {
            name: 'minimumPurchaseAmount',
            type: 'decimal',
            precision: 10,
            scale: 2,
            isNullable: true,
          },
          {
            name: 'applicableTiers',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'status',
            type: 'varchar',
            default: "'active'",
          },
          {
            name: 'createdBy',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create promo_code_usages table
    await queryRunner.createTable(
      new Table({
        name: 'promo_code_usages',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'promoCodeId',
            type: 'uuid',
          },
          {
            name: 'userId',
            type: 'uuid',
          },
          {
            name: 'discountApplied',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'originalAmount',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'finalAmount',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'metadata',
            type: 'jsonb',
            isNullable: true,
          },
          {
            name: 'usedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'promo_codes',
      new TableForeignKey({
        columnNames: ['createdBy'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createForeignKey(
      'promo_code_usages',
      new TableForeignKey({
        columnNames: ['promoCodeId'],
        referencedTableName: 'promo_codes',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    await queryRunner.createForeignKey(
      'promo_code_usages',
      new TableForeignKey({
        columnNames: ['userId'],
        referencedTableName: 'users',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );

    // Create indexes
    await queryRunner.createIndex(
      'promo_code_usages',
      new TableIndex({
        name: 'IDX_promo_code_user',
        columnNames: ['promoCodeId', 'userId'],
      }),
    );

    await queryRunner.createIndex(
      'promo_codes',
      new TableIndex({
        name: 'IDX_promo_code_status',
        columnNames: ['status'],
      }),
    );

    await queryRunner.createIndex(
      'subscription_plans',
      new TableIndex({
        name: 'IDX_plan_active',
        columnNames: ['isActive'],
      }),
    );

    await queryRunner.createIndex(
      'addon_catalog',
      new TableIndex({
        name: 'IDX_addon_active',
        columnNames: ['isActive'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.dropIndex('addon_catalog', 'IDX_addon_active');
    await queryRunner.dropIndex('subscription_plans', 'IDX_plan_active');
    await queryRunner.dropIndex('promo_codes', 'IDX_promo_code_status');
    await queryRunner.dropIndex('promo_code_usages', 'IDX_promo_code_user');

    // Drop foreign keys
    const promoCodeUsagesTable = await queryRunner.getTable('promo_code_usages');
    const promoCodeUserFk = promoCodeUsagesTable.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('userId') !== -1,
    );
    const promoCodeFk = promoCodeUsagesTable.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('promoCodeId') !== -1,
    );
    await queryRunner.dropForeignKey('promo_code_usages', promoCodeUserFk);
    await queryRunner.dropForeignKey('promo_code_usages', promoCodeFk);

    const promoCodesTable = await queryRunner.getTable('promo_codes');
    const createdByFk = promoCodesTable.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('createdBy') !== -1,
    );
    await queryRunner.dropForeignKey('promo_codes', createdByFk);

    // Drop tables
    await queryRunner.dropTable('promo_code_usages');
    await queryRunner.dropTable('promo_codes');
    await queryRunner.dropTable('addon_catalog');
    await queryRunner.dropTable('subscription_plans');
  }
}
