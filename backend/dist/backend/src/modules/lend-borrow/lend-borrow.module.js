"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LendBorrowModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const lend_borrow_service_1 = require("./lend-borrow.service");
const lend_borrow_controller_1 = require("./lend-borrow.controller");
const entities_1 = require("../../database/entities");
const groups_module_1 = require("../groups/groups.module");
const invitations_module_1 = require("../invitations/invitations.module");
let LendBorrowModule = class LendBorrowModule {
};
exports.LendBorrowModule = LendBorrowModule;
exports.LendBorrowModule = LendBorrowModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.LedgerEntry, entities_1.User, entities_1.Notification]),
            (0, common_1.forwardRef)(() => groups_module_1.GroupsModule),
            (0, common_1.forwardRef)(() => invitations_module_1.InvitationsModule),
        ],
        controllers: [lend_borrow_controller_1.LendBorrowController],
        providers: [lend_borrow_service_1.LendBorrowService],
        exports: [lend_borrow_service_1.LendBorrowService],
    })
], LendBorrowModule);
//# sourceMappingURL=lend-borrow.module.js.map