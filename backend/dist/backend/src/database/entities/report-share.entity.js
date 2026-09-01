"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportShare = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const report_entity_1 = require("./report.entity");
const user_entity_1 = require("./user.entity");
let ReportShare = class ReportShare extends base_entity_1.BaseEntity {
};
exports.ReportShare = ReportShare;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'report_id' }),
    __metadata("design:type", String)
], ReportShare.prototype, "reportId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => report_entity_1.Report, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'report_id' }),
    __metadata("design:type", report_entity_1.Report)
], ReportShare.prototype, "report", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'shared_with_user_id' }),
    __metadata("design:type", String)
], ReportShare.prototype, "sharedWithUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'shared_with_user_id' }),
    __metadata("design:type", user_entity_1.User)
], ReportShare.prototype, "sharedWithUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'can_edit' }),
    __metadata("design:type", Boolean)
], ReportShare.prototype, "canEdit", void 0);
exports.ReportShare = ReportShare = __decorate([
    (0, typeorm_1.Entity)({ name: 'report_shares' }),
    (0, typeorm_1.Index)(['reportId']),
    (0, typeorm_1.Unique)(['reportId', 'sharedWithUserId'])
], ReportShare);
//# sourceMappingURL=report-share.entity.js.map