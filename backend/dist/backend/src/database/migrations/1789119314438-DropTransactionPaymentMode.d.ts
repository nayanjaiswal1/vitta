import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class DropTransactionPaymentMode1789119314438 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
