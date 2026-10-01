"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.numericTransformer = exports.hashedTokenTransformer = exports.encryptedTransformer = void 0;
exports.sha256Hex = sha256Hex;
const crypto_1 = require("crypto");
const KEY_ENV = 'ENCRYPTION_KEY';
let _cachedKey = null;
function getKey() {
    if (_cachedKey)
        return _cachedKey;
    const raw = process.env[KEY_ENV];
    if (!raw || raw.length < 32) {
        throw new Error(`${KEY_ENV} must be set to a string >= 32 characters before the application starts`);
    }
    _cachedKey = (0, crypto_1.createHash)('sha256').update(raw).digest();
    return _cachedKey;
}
const AAD = Buffer.from('fms-encrypted-column');
exports.encryptedTransformer = {
    to(value) {
        if (value === null || value === undefined)
            return null;
        const iv = (0, crypto_1.randomBytes)(12);
        const cipher = (0, crypto_1.createCipheriv)('aes-256-gcm', getKey(), iv);
        cipher.setAAD(AAD);
        const enc = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
        const tag = cipher.getAuthTag();
        return Buffer.concat([iv, tag, enc]).toString('base64');
    },
    from(value) {
        if (value === null || value === undefined)
            return null;
        const buf = Buffer.from(value, 'base64');
        if (buf.length < 12 + 16 + 1)
            return null;
        const iv = buf.subarray(0, 12);
        const tag = buf.subarray(12, 28);
        const enc = buf.subarray(28);
        const decipher = (0, crypto_1.createDecipheriv)('aes-256-gcm', getKey(), iv);
        decipher.setAAD(AAD);
        decipher.setAuthTag(tag);
        try {
            return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
        }
        catch {
            return null;
        }
    },
};
function sha256Hex(value) {
    return (0, crypto_1.createHash)('sha256').update(value, 'utf8').digest('hex');
}
exports.hashedTokenTransformer = {
    to(value) {
        if (value === null || value === undefined)
            return null;
        return sha256Hex(value);
    },
    from(value) {
        return value ?? null;
    },
};
exports.numericTransformer = {
    to(value) {
        if (value === null || value === undefined)
            return null;
        return typeof value === 'number' ? value.toString() : value;
    },
    from(value) {
        if (value === null || value === undefined)
            return null;
        return Number(value);
    },
};
