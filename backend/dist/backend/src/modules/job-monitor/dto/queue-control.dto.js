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
exports.QueueControlDto = exports.QueueAction = void 0;
const class_validator_1 = require("class-validator");
var QueueAction;
(function (QueueAction) {
    QueueAction["PAUSE"] = "pause";
    QueueAction["RESUME"] = "resume";
    QueueAction["CLEAN"] = "clean";
    QueueAction["DRAIN"] = "drain";
})(QueueAction || (exports.QueueAction = QueueAction = {}));
class QueueControlDto {
}
exports.QueueControlDto = QueueControlDto;
__decorate([
    (0, class_validator_1.IsEnum)(QueueAction),
    __metadata("design:type", String)
], QueueControlDto.prototype, "action", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], QueueControlDto.prototype, "grace", void 0);
//# sourceMappingURL=queue-control.dto.js.map