"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AI_CONSTANTS = exports.TRANSACTION_CONSTANTS = exports.DEMO_SETTINGS = exports.TOKEN_EXPIRY = exports.RATE_LIMITS = exports.COOKIE_EXPIRY = void 0;
exports.COOKIE_EXPIRY = {
    ACCESS_TOKEN: 7 * 24 * 60 * 60 * 1000,
    REFRESH_TOKEN: 30 * 24 * 60 * 60 * 1000,
};
exports.RATE_LIMITS = {
    LOGIN: { ttl: 900000, limit: 3 },
    REGISTER: { ttl: 3600000, limit: 3 },
    DEMO_LOGIN: { ttl: 60000, limit: 5 },
    PASSWORD_RESET: { ttl: 3600000, limit: 3 },
    EMAIL_VERIFY: { ttl: 3600000, limit: 5 },
};
exports.TOKEN_EXPIRY = {
    EMAIL_VERIFICATION: 24 * 60 * 60 * 1000,
    PASSWORD_RESET: 3600000,
    OAUTH_STATE: 10 * 60 * 1000,
};
exports.DEMO_SETTINGS = {
    MAX_AGE_HOURS: 24,
    INACTIVITY_TIMEOUT_HOURS: 2,
};
exports.TRANSACTION_CONSTANTS = {
    MAX_LIMIT: 1000,
    DEFAULT_LIMIT: 50,
    AUDIT_LOG_LIMIT: 25,
    MERGE_TIME_LIMIT_DAYS: 30,
};
exports.AI_CONSTANTS = {
    DEFAULT_TEMPERATURE: 0.3,
    RECEIPT_TEMPERATURE: 0.2,
    INSIGHTS_TEMPERATURE: 0.7,
    DEFAULT_MAX_TOKENS: 500,
    DUPLICATE_THRESHOLD: 60,
    DUPLICATE_TIME_WINDOW: 3,
};
//# sourceMappingURL=app.constants.js.map