"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createBrandMatcher = createBrandMatcher;
const normalize = (text) => ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `;
function createBrandMatcher(entries) {
    const phrases = entries
        .flatMap((entry) => [entry.name, ...entry.aliases].map((phrase) => ({ phrase: normalize(phrase), entry })))
        .sort((a, b) => b.phrase.length - a.phrase.length);
    const cache = new Map();
    return (text) => {
        if (!text?.trim())
            return null;
        const key = normalize(text);
        if (!cache.has(key)) {
            cache.set(key, phrases.find(({ phrase }) => key.includes(phrase))?.entry ?? null);
        }
        return cache.get(key);
    };
}
