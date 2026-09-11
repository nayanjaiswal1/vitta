import { MigrationInterface, QueryRunner } from "typeorm";
export declare class AddSplitLineItemsAndAiNaming1789063850874 implements MigrationInterface {
    name: string;
    up(queryRunner: QueryRunner): Promise<void>;
    down(queryRunner: QueryRunner): Promise<void>;
}
