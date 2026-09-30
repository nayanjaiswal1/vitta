"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertGroupNotSplitwiseSynced = assertGroupNotSplitwiseSynced;
const common_1 = require("@nestjs/common");
function assertGroupNotSplitwiseSynced(group) {
    if (group.splitwiseId) {
        throw new common_1.ForbiddenException('This group is synced from Splitwise and is read-only. Make changes in Splitwise instead.');
    }
}
//# sourceMappingURL=assert-group-not-splitwise-synced.util.js.map