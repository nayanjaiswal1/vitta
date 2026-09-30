import { MigrationInterface, QueryRunner } from "typeorm";
export declare class InitialSchema1790765092314 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
