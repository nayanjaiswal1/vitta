import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSuspensionFieldsToUser1738096800000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'user',
      new TableColumn({
        name: 'isSuspended',
        type: 'boolean',
        default: false,
      }),
    );

    await queryRunner.addColumn(
      'user',
      new TableColumn({
        name: 'suspensionReason',
        type: 'varchar',
        isNullable: true,
      }),
    );

    await queryRunner.addColumn(
      'user',
      new TableColumn({
        name: 'suspendedAt',
        type: 'timestamp',
        isNullable: true,
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('user', 'suspendedAt');
    await queryRunner.dropColumn('user', 'suspensionReason');
    await queryRunner.dropColumn('user', 'isSuspended');
  }
}
