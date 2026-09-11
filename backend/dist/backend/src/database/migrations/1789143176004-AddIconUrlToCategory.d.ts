import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class AddIconUrlToCategory1789143176004 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
