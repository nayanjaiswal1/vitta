export declare const COOKIE_EXPIRY: {
    readonly ACCESS_TOKEN: number;
    readonly REFRESH_TOKEN: number;
};
export declare const RATE_LIMITS: {
    readonly LOGIN: {
        readonly ttl: 900000;
        readonly limit: 3;
    };
    readonly REGISTER: {
        readonly ttl: 3600000;
        readonly limit: 3;
    };
    readonly DEMO_LOGIN: {
        readonly ttl: 60000;
        readonly limit: 5;
    };
    readonly PASSWORD_RESET: {
        readonly ttl: 3600000;
        readonly limit: 3;
    };
    readonly EMAIL_VERIFY: {
        readonly ttl: 3600000;
        readonly limit: 5;
    };
};
export declare const TOKEN_EXPIRY: {
    readonly EMAIL_VERIFICATION: number;
    readonly PASSWORD_RESET: 3600000;
    readonly OAUTH_STATE: number;
};
export declare const DEMO_SETTINGS: {
    readonly MAX_AGE_HOURS: 24;
    readonly INACTIVITY_TIMEOUT_HOURS: 2;
};
export declare const TRANSACTION_CONSTANTS: {
    readonly MAX_LIMIT: 1000;
    readonly DEFAULT_LIMIT: 50;
    readonly AUDIT_LOG_LIMIT: 25;
    readonly MERGE_TIME_LIMIT_DAYS: 30;
};
export declare const AI_CONSTANTS: {
    readonly DEFAULT_TEMPERATURE: 0.3;
    readonly RECEIPT_TEMPERATURE: 0.2;
    readonly INSIGHTS_TEMPERATURE: 0.7;
    readonly DEFAULT_MAX_TOKENS: 500;
    readonly DUPLICATE_THRESHOLD: 60;
    readonly DUPLICATE_TIME_WINDOW: 3;
};
