"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchMerchant = void 0;
exports.canonicalMerchantName = canonicalMerchantName;
const merchant_list_json_1 = __importDefault(require("./merchant-list.json"));
const match_1 = require("./match");
exports.matchMerchant = (0, match_1.createBrandMatcher)(merchant_list_json_1.default);
function canonicalMerchantName(name) {
    const trimmed = name?.trim();
    if (!trimmed)
        return null;
    return (0, exports.matchMerchant)(trimmed)?.name ?? trimmed;
}
