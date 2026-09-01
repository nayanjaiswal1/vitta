"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IMPORT_CONSTANTS = exports.FILE_CONSTANTS = exports.AI_CONSTANTS = exports.TRANSACTION_CONSTANTS = exports.AUTH_CONSTANTS = void 0;
exports.AUTH_CONSTANTS = {
    PASSWORD_SALT_ROUNDS: 10,
    TOKEN_EXPIRY: {
        EMAIL_VERIFICATION_MS: 24 * 60 * 60 * 1000,
        REFRESH_TOKEN_MS: 30 * 24 * 60 * 60 * 1000,
        PASSWORD_RESET_MS: 60 * 60 * 1000,
        ACCESS_TOKEN_MS: 15 * 60 * 1000,
    },
    RATE_LIMITS: {
        LOGIN_ATTEMPTS: 5,
        LOGIN_WINDOW_MS: 60 * 1000,
        REGISTER_ATTEMPTS: 3,
        REGISTER_WINDOW_MS: 60 * 60 * 1000,
        PASSWORD_RESET_ATTEMPTS: 3,
        PASSWORD_RESET_WINDOW_MS: 60 * 60 * 1000,
    },
    DEMO: {
        CLEANUP_HOURS: 2,
        EMAIL_DOMAIN: 'fms.app',
        MAX_CREATE_ATTEMPTS: 5,
    },
    BACKUP_CODES: {
        COUNT: 10,
        LENGTH_BYTES: 4,
        SALT_ROUNDS: 10,
    },
    VERIFICATION_TOKEN_BYTES: 32,
    OAUTH: {
        STATE_MAX_AGE_MS: 10 * 60 * 1000,
    },
};
exports.TRANSACTION_CONSTANTS = {
    MAX_LIMIT: 1000,
    DEFAULT_LIMIT: 50,
    AUDIT_LOG_LIMIT: 10,
};
exports.AI_CONSTANTS = {
    MAX_TRANSACTIONS_FOR_INSIGHTS: 1000,
    DEFAULT_TIME_WINDOW_DAYS: 90,
};
exports.FILE_CONSTANTS = {
    MAX_SIZE_BYTES: 10 * 1024 * 1024,
    MAX_SIZE_MB: 10,
    PREVIEW_COUNT: 10,
    TRANSACTION_FETCH_LIMIT: 100,
};
exports.IMPORT_CONSTANTS = {
    MAX_FAILURE_RATE: 0.5,
    ALLOWED_FILE_TYPES: ['csv', 'excel', 'pdf'],
};
//# sourceMappingURL=auth.constants.js.map