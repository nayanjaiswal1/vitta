import { MigrationInterface, QueryRunner } from 'typeorm';
export declare class AddCategoryRecalibrationJobKind1789951128556 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(): Promise<void>;
}
