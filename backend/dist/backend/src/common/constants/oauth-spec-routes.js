"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OAUTH_SPEC_PATHS = void 0;
exports.isOAuthSpecPath = isOAuthSpecPath;
exports.OAUTH_SPEC_PATHS = [
    '/.well-known/oauth-authorization-server',
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
    '/oauth/register',
    '/register',
    '/oauth/token',
    '/oauth/revoke',
];
function isOAuthSpecPath(path) {
    const bare = path.split('?')[0];
    return exports.OAUTH_SPEC_PATHS.includes(bare);
}
//# sourceMappingURL=oauth-spec-routes.js.map