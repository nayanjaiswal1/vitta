"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CURRENCY_LENGTH = void 0;
exports.MoneyColumn = MoneyColumn;
exports.isValidCurrencyCode = isValidCurrencyCode;
exports.round2 = round2;
exports.toMinorUnits = toMinorUnits;
exports.fromMinorUnits = fromMinorUnits;
const typeorm_1 = require("typeorm");
const transformers_1 = require("./transformers");
const MONEY_PRECISION = 19;
const MONEY_SCALE = 4;
function MoneyColumn(opts = {}) {
    const options = {
        type: 'numeric',
        precision: MONEY_PRECISION,
        scale: MONEY_SCALE,
        transformer: transformers_1.numericTransformer,
        nullable: opts.nullable ?? false,
        comment: opts.comment,
        name: opts.name,
    };
    if (opts.default !== undefined) {
        options.default = opts.default;
    }
    return (0, typeorm_1.Column)(options);
}
const CURRENCY_PATTERN = /^[A-Z]{3}$/;
exports.CURRENCY_LENGTH = 3;
function isValidCurrencyCode(code) {
    return CURRENCY_PATTERN.test(code);
}
function round2(value) {
    return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}
function toMinorUnits(value) {
    return Math.round(Number(value) * 100);
}
function fromMinorUnits(value) {
    return round2(Number(value) / 100);
}
