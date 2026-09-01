"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSearchModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const user_search_controller_1 = require("./user-search.controller");
const user_search_service_1 = require("./user-search.service");
const user_connection_service_1 = require("./user-connection.service");
const entities_1 = require("../../database/entities");
const invitations_module_1 = require("../invitations/invitations.module");
let UserSearchModule = class UserSearchModule {
};
exports.UserSearchModule = UserSearchModule;
exports.UserSearchModule = UserSearchModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.User, entities_1.UserConnection, entities_1.LedgerEntry, entities_1.Notification]),
            (0, common_1.forwardRef)(() => invitations_module_1.InvitationsModule),
        ],
        controllers: [user_search_controller_1.UserSearchController],
        providers: [user_search_service_1.UserSearchService, user_connection_service_1.UserConnectionService],
        exports: [user_search_service_1.UserSearchService, user_connection_service_1.UserConnectionService],
    })
], UserSearchModule);
//# sourceMappingURL=user-search.module.js.map