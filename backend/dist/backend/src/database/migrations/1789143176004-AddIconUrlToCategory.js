"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddIconUrlToCategory1789143176004 = void 0;
class AddIconUrlToCategory1789143176004 {
    constructor() {
        this.name = 'AddIconUrlToCategory1789143176004';
    }
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "categories" ADD "icon_url" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "icon_url"`);
    }
}
exports.AddIconUrlToCategory1789143176004 = AddIconUrlToCategory1789143176004;
//# sourceMappingURL=1789143176004-AddIconUrlToCategory.js.map