"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddCategoryRecalibrationJobKind1789951128556 = void 0;
class AddCategoryRecalibrationJobKind1789951128556 {
    constructor() {
        this.name = 'AddCategoryRecalibrationJobKind1789951128556';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TYPE "public"."job_kind" ADD VALUE IF NOT EXISTS 'category_recalibration'`);
    }
    async down() {
    }
}
exports.AddCategoryRecalibrationJobKind1789951128556 = AddCategoryRecalibrationJobKind1789951128556;
//# sourceMappingURL=1789951128556-AddCategoryRecalibrationJobKind.js.map