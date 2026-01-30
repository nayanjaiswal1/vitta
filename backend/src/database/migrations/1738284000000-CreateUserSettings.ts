import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateUserSettings1738284000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create user_settings table
    await queryRunner.createTable(
      new Table({
        name: 'user_settings',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'userId',
            type: 'uuid',
            isUnique: true,
          },
          {
            name: 'gmailIntegrationEnabled',
            type: 'boolean',
            default: false,
          },
          {
            name: 'emailStartDate',
            type: 'date',
            isNullable: true,
          },
          {
            name: 'emailEndDate',
            type: 'date',
            isNullable: true,
          },
          {
            name: 'trackedSenderEmails',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'autoCreateTransactions',
            type: 'boolean',
            default: true,
          },
          {
            name: 'notifyOnNewTransactions',
            type: 'boolean',
            default: true,
          },
          {
            name: 'parsingPreferences',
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
          },
        ],
      }),
      true,
    );

    // Create foreign key to users table
    await queryRunner.createForeignKey(
      'user_settings',
      new TableForeignKey({
        columnNames: ['userId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'users',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the foreign key first
    const table = await queryRunner.getTable('user_settings');
    const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.indexOf('userId') !== -1);
    if (foreignKey) {
      await queryRunner.dropForeignKey('user_settings', foreignKey);
    }

    // Drop the table
    await queryRunner.dropTable('user_settings');
  }
}
