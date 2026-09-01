export declare const AUTH_CONSTANTS: {
    readonly PASSWORD_SALT_ROUNDS: 10;
    readonly TOKEN_EXPIRY: {
        readonly EMAIL_VERIFICATION_MS: number;
        readonly REFRESH_TOKEN_MS: number;
        readonly PASSWORD_RESET_MS: number;
        readonly ACCESS_TOKEN_MS: number;
    };
    readonly RATE_LIMITS: {
        readonly LOGIN_ATTEMPTS: 5;
        readonly LOGIN_WINDOW_MS: number;
        readonly REGISTER_ATTEMPTS: 3;
        readonly REGISTER_WINDOW_MS: number;
        readonly PASSWORD_RESET_ATTEMPTS: 3;
        readonly PASSWORD_RESET_WINDOW_MS: number;
    };
    readonly DEMO: {
        readonly CLEANUP_HOURS: 2;
        readonly EMAIL_DOMAIN: "fms.app";
        readonly MAX_CREATE_ATTEMPTS: 5;
    };
    readonly BACKUP_CODES: {
        readonly COUNT: 10;
        readonly LENGTH_BYTES: 4;
        readonly SALT_ROUNDS: 10;
    };
    readonly VERIFICATION_TOKEN_BYTES: 32;
    readonly OAUTH: {
        readonly STATE_MAX_AGE_MS: number;
    };
};
export declare const TRANSACTION_CONSTANTS: {
    readonly MAX_LIMIT: 1000;
    readonly DEFAULT_LIMIT: 50;
    readonly AUDIT_LOG_LIMIT: 10;
};
export declare const AI_CONSTANTS: {
    readonly MAX_TRANSACTIONS_FOR_INSIGHTS: 1000;
    readonly DEFAULT_TIME_WINDOW_DAYS: 90;
};
export declare const FILE_CONSTANTS: {
    readonly MAX_SIZE_BYTES: number;
    readonly MAX_SIZE_MB: 10;
    readonly PREVIEW_COUNT: 10;
    readonly TRANSACTION_FETCH_LIMIT: 100;
};
export declare const IMPORT_CONSTANTS: {
    readonly MAX_FAILURE_RATE: 0.5;
    readonly ALLOWED_FILE_TYPES: readonly ["csv", "excel", "pdf"];
};
