import { of } from 'rxjs';
import { HttpException, HttpStatus } from '@nestjs/common';
import { isOAuthSpecPath, OAUTH_SPEC_PATHS } from './oauth-spec-routes';
import { TransformInterceptor } from '../interceptors/transform.interceptor';
import { AllExceptionsFilter } from '../filters/http-exception.filter';

/**
 * Regression guard: an MCP client parses these bodies straight against the RFC shape.
 * Wrapping them in the app's {success,data,...} envelope silently breaks connector setup
 * (the client finds no `issuer` / `client_id` and aborts discovery).
 */
const host = (path: string) =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ path, url: path, method: 'POST' }),
      getResponse: () => ({ status: () => ({ json: (b: unknown) => b }) }),
    }),
  }) as any;

describe('OAuth spec routes stay unwrapped', () => {
  it.each(OAUTH_SPEC_PATHS)('%s is recognised, with or without a query string', (path) => {
    expect(isOAuthSpecPath(path)).toBe(true);
    expect(isOAuthSpecPath(`${path}?client_id=x`)).toBe(true);
  });

  it('does not treat ordinary API routes as spec routes', () => {
    expect(isOAuthSpecPath('/api/accounts')).toBe(false);
    expect(isOAuthSpecPath('/oauth/consent')).toBe(false);
  });

  it('returns metadata verbatim instead of enveloping it', (done) => {
    const metadata = { issuer: 'https://example.com', authorization_endpoint: 'https://e/a' };
    new TransformInterceptor()
      .intercept(host('/.well-known/oauth-authorization-server'), { handle: () => of(metadata) })
      .subscribe((body) => {
        expect(body).toEqual(metadata);
        done();
      });
  });

  it('still envelopes ordinary routes', (done) => {
    new TransformInterceptor()
      .intercept(host('/api/accounts'), { handle: () => of({ id: 1 }) })
      .subscribe((body: any) => {
        expect(body.success).toBe(true);
        expect(body.data).toEqual({ id: 1 });
        done();
      });
  });

  it('reports OAuth errors as {error, error_description}', () => {
    let sent: any;
    const res = { status: () => ({ json: (b: unknown) => (sent = b) }) };
    const ctx = {
      switchToHttp: () => ({
        getRequest: () => ({ path: '/oauth/token', url: '/oauth/token', method: 'POST' }),
        getResponse: () => res,
      }),
    } as any;

    new AllExceptionsFilter().catch(
      new HttpException('Invalid refresh token', HttpStatus.BAD_REQUEST),
      ctx,
    );

    expect(sent).toEqual({ error: 'invalid_request', error_description: 'Invalid refresh token' });
    expect(sent.success).toBeUndefined();
  });
});
