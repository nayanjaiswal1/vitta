"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OwnerField = exports.OwnerParam = exports.Ownership = exports.OWNERSHIP_KEY = void 0;
const common_1 = require("@nestjs/common");
exports.OWNERSHIP_KEY = 'ownership';
const Ownership = (entity, idParam = 'id', ownerField = 'userId') => (0, common_1.SetMetadata)(exports.OWNERSHIP_KEY, { entity, idParam, ownerField });
exports.Ownership = Ownership;
const OwnerParam = (paramName) => (0, common_1.SetMetadata)(exports.OWNERSHIP_KEY + ':param', paramName);
exports.OwnerParam = OwnerParam;
const OwnerField = (fieldName) => (0, common_1.SetMetadata)(exports.OWNERSHIP_KEY + ':field', fieldName);
exports.OwnerField = OwnerField;
//# sourceMappingURL=ownership.decorator.js.map