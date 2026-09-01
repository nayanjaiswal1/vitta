"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeatureAccessModule = void 0;
const common_1 = require("@nestjs/common");
const feature_access_service_1 = require("../services/feature-access.service");
const unified_feature_guard_1 = require("../guards/unified-feature.guard");
let FeatureAccessModule = class FeatureAccessModule {
};
exports.FeatureAccessModule = FeatureAccessModule;
exports.FeatureAccessModule = FeatureAccessModule = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({
        providers: [feature_access_service_1.FeatureAccessService, unified_feature_guard_1.UnifiedFeatureGuard],
        exports: [feature_access_service_1.FeatureAccessService, unified_feature_guard_1.UnifiedFeatureGuard],
    })
], FeatureAccessModule);
//# sourceMappingURL=feature-access.module.js.map