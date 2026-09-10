"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const rxjs_1 = require("rxjs");
const common_1 = require("@nestjs/common");
const oauth_spec_routes_1 = require("./oauth-spec-routes");
const transform_interceptor_1 = require("../interceptors/transform.interceptor");
const http_exception_filter_1 = require("../filters/http-exception.filter");
const host = (path) => ({
    switchToHttp: () => ({
        getRequest: () => ({ path, url: path, method: 'POST' }),
        getResponse: () => ({ status: () => ({ json: (b) => b }) }),
    }),
});
describe('OAuth spec routes stay unwrapped', () => {
    it.each(oauth_spec_routes_1.OAUTH_SPEC_PATHS)('%s is recognised, with or without a query string', (path) => {
        expect((0, oauth_spec_routes_1.isOAuthSpecPath)(path)).toBe(true);
        expect((0, oauth_spec_routes_1.isOAuthSpecPath)(`${path}?client_id=x`)).toBe(true);
    });
    it('does not treat ordinary API routes as spec routes', () => {
        expect((0, oauth_spec_routes_1.isOAuthSpecPath)('/api/accounts')).toBe(false);
        expect((0, oauth_spec_routes_1.isOAuthSpecPath)('/oauth/consent')).toBe(false);
    });
    it('returns metadata verbatim instead of enveloping it', (done) => {
        const metadata = { issuer: 'https://example.com', authorization_endpoint: 'https://e/a' };
        new transform_interceptor_1.TransformInterceptor()
            .intercept(host('/.well-known/oauth-authorization-server'), { handle: () => (0, rxjs_1.of)(metadata) })
            .subscribe((body) => {
            expect(body).toEqual(metadata);
            done();
        });
    });
    it('still envelopes ordinary routes', (done) => {
        new transform_interceptor_1.TransformInterceptor()
            .intercept(host('/api/accounts'), { handle: () => (0, rxjs_1.of)({ id: 1 }) })
            .subscribe((body) => {
            expect(body.success).toBe(true);
            expect(body.data).toEqual({ id: 1 });
            done();
        });
    });
    it('reports OAuth errors as {error, error_description}', () => {
        let sent;
        const res = { status: () => ({ json: (b) => (sent = b) }) };
        const ctx = {
            switchToHttp: () => ({
                getRequest: () => ({ path: '/oauth/token', url: '/oauth/token', method: 'POST' }),
                getResponse: () => res,
            }),
        };
        new http_exception_filter_1.AllExceptionsFilter().catch(new common_1.HttpException('Invalid refresh token', common_1.HttpStatus.BAD_REQUEST), ctx);
        expect(sent).toEqual({ error: 'invalid_request', error_description: 'Invalid refresh token' });
        expect(sent.success).toBeUndefined();
    });
});
//# sourceMappingURL=oauth-spec-routes.spec.js.map