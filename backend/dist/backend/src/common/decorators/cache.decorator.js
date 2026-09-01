"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvalidateCache = exports.INVALIDATE_CACHE_METADATA = exports.Cache = exports.CACHE_USER_SPECIFIC = exports.CACHE_TTL_METADATA = exports.CACHE_KEY_METADATA = void 0;
const common_1 = require("@nestjs/common");
exports.CACHE_KEY_METADATA = 'cache:key';
exports.CACHE_TTL_METADATA = 'cache:ttl';
exports.CACHE_USER_SPECIFIC = 'cache:user-specific';
const Cache = (config) => {
    return (target, propertyKey, descriptor) => {
        (0, common_1.SetMetadata)(exports.CACHE_KEY_METADATA, config.key)(target, propertyKey, descriptor);
        (0, common_1.SetMetadata)(exports.CACHE_TTL_METADATA, config.ttl)(target, propertyKey, descriptor);
        (0, common_1.SetMetadata)(exports.CACHE_USER_SPECIFIC, config.userSpecific ?? true)(target, propertyKey, descriptor);
        return descriptor;
    };
};
exports.Cache = Cache;
exports.INVALIDATE_CACHE_METADATA = 'cache:invalidate';
const InvalidateCache = (keys) => {
    return (0, common_1.SetMetadata)(exports.INVALIDATE_CACHE_METADATA, keys);
};
exports.InvalidateCache = InvalidateCache;
//# sourceMappingURL=cache.decorator.js.map