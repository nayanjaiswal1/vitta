"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StripBudgetNameMonth1791020000000 = void 0;
class StripBudgetNameMonth1791020000000 {
    constructor() {
        this.name = 'StripBudgetNameMonth1791020000000';
    }
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "budgets" SET "name" = regexp_replace("name", ' - [A-Z][a-z]{2} [0-9]{4}$', '') WHERE "name" ~ ' - [A-Z][a-z]{2} [0-9]{4}$'`);
    }
    async down() {
    }
}
exports.StripBudgetNameMonth1791020000000 = StripBudgetNameMonth1791020000000;
