"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_LIMIT = exports.DEFAULT_LIMIT = void 0;
exports.clampLimit = clampLimit;
exports.applyOffsetPagination = applyOffsetPagination;
exports.applyPagePagination = applyPagePagination;
exports.buildPageMeta = buildPageMeta;
const auth_constants_1 = require("../../shared/constants/auth.constants");
exports.DEFAULT_LIMIT = auth_constants_1.TRANSACTION_CONSTANTS.DEFAULT_LIMIT, exports.MAX_LIMIT = auth_constants_1.TRANSACTION_CONSTANTS.MAX_LIMIT;
function clampLimit(requested) {
    requested = Number(requested);
    if (!requested || !Number.isFinite(requested) || requested <= 0) {
        return exports.DEFAULT_LIMIT;
    }
    return Math.min(Math.floor(requested), exports.MAX_LIMIT);
}
function applyOffsetPagination(qb, options) {
    qb.take(clampLimit(options?.limit));
    const offset = Number(options?.offset);
    qb.skip(Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0);
    return qb;
}
function applyPagePagination(qb, options) {
    const page = Math.max(1, Math.floor(options?.page ?? 1));
    const limit = clampLimit(options?.limit);
    const skip = (page - 1) * limit;
    qb.take(limit).skip(skip);
    return { qb, page, limit, skip };
}
function buildPageMeta(page, limit, total) {
    const totalPages = Math.max(1, Math.ceil(total / limit));
    return { page, limit, total, totalPages, hasNextPage: page < totalPages };
}
