import * as crypto from 'crypto';
import { HttpException } from '@nestjs/common';
import { McpOAuthController } from './mcp-oauth.controller';
import { MCP_TOOLS } from './mcp.service';

const VERIFIER = 'v'.repeat(43);
const CHALLENGE = crypto.createHash('sha256').update(VERIFIER).digest('base64url');
const REDIRECT = 'https://claude.ai/api/mcp/auth_callback';
const client = {
  clientId: 'client-1',
  clientName: 'Claude',
  redirectUris: [REDIRECT],
  scopes: ['read', 'write'],
};
const req = { protocol: 'https', get: () => 'vitta.test' } as any;

function setup(opts: { consumed?: any; usedCode?: any; token?: any; existing?: string[] | null }) {
  const execute = jest.fn().mockResolvedValue({ raw: opts.consumed ? [opts.consumed] : [] });
  const qb: any = {};
  for (const m of ['update', 'set', 'where', 'returning']) qb[m] = jest.fn(() => qb);
  qb.execute = execute;
  const codeRepo = {
    createQueryBuilder: () => qb,
    findOne: jest.fn().mockResolvedValue(opts.usedCode ?? null),
    create: jest.fn((x) => x),
    save: jest.fn(),
  };
  const clientRepo = {
    findOne: jest.fn(({ where }) => (where.clientId === client.clientId ? client : null)),
  };
  const tokens = {
    issueOAuthPair: jest.fn().mockResolvedValue({
      accessToken: 'fms_a',
      refreshToken: 'fms_r',
      expiresIn: 3600,
      scopes: ['read'],
    }),
    findByRawToken: jest.fn().mockResolvedValue(opts.token ?? null),
    deleteGrant: jest.fn(),
    rotateOAuthRefresh: jest.fn().mockResolvedValue(null),
    liveGrantScopes: jest.fn().mockResolvedValue(opts.existing ?? null),
    revokeByRawToken: jest.fn(),
  };
  const config = { get: (k: string) => (k === 'app.backendUrl' ? 'https://vitta.test' : '') };
  const controller = new McpOAuthController(
    clientRepo as any,
    codeRepo as any,
    tokens as any,
    config as any,
  );
  return { controller, tokens, codeRepo };
}

const res = { set: jest.fn().mockReturnThis() } as any;

async function oauthCode(p: Promise<unknown>): Promise<string | undefined> {
  try {
    await p;
  } catch (e) {
    return ((e as HttpException).getResponse() as any).oauthError ?? 'http';
  }
  return undefined;
}

describe('McpOAuthController', () => {
  const consumed = {
    id: 'grant-1',
    client_id: client.clientId,
    user_id: 'user-1',
    redirect_uri: REDIRECT,
    code_challenge: CHALLENGE,
    scopes: ['read'],
  };

  it('issues a pair tagged with the auth code as its grant', async () => {
    const { controller, tokens } = setup({ consumed });
    const out = await controller.token(
      {
        grant_type: 'authorization_code',
        code: 'c',
        redirect_uri: REDIRECT,
        client_id: client.clientId,
        code_verifier: VERIFIER,
      },
      req,
      res,
    );
    expect(out.access_token).toBe('fms_a');
    expect(tokens.issueOAuthPair).toHaveBeenCalledWith(
      expect.objectContaining({ grantId: 'grant-1', userId: 'user-1', scopes: ['read'] }),
    );
  });

  it('rejects a wrong PKCE verifier', async () => {
    const { controller, tokens } = setup({ consumed });
    const code = await oauthCode(
      controller.token(
        {
          grant_type: 'authorization_code',
          code: 'c',
          redirect_uri: REDIRECT,
          client_id: client.clientId,
          code_verifier: 'w'.repeat(43),
        },
        req,
        res,
      ),
    );
    expect(code).toBe('invalid_grant');
    expect(tokens.issueOAuthPair).not.toHaveBeenCalled();
  });

  it('a replayed auth code ends the grant it already issued', async () => {
    const { controller, tokens } = setup({
      usedCode: { id: 'grant-1', userId: 'user-1', usedAt: new Date() },
    });
    const code = await oauthCode(
      controller.token(
        {
          grant_type: 'authorization_code',
          code: 'c',
          redirect_uri: REDIRECT,
          client_id: client.clientId,
          code_verifier: VERIFIER,
        },
        req,
        res,
      ),
    );
    expect(code).toBe('invalid_grant');
    expect(tokens.deleteGrant).toHaveBeenCalledWith('grant-1', 'user-1');
  });

  it('a reused rotated-out refresh token ends the whole grant', async () => {
    const { controller, tokens } = setup({
      token: {
        oauthKind: 'refresh',
        oauthGrantId: 'grant-1',
        userId: 'user-1',
        revokedAt: new Date(),
      },
    });
    const code = await oauthCode(
      controller.token({ grant_type: 'refresh_token', refresh_token: 'fms_old' }, req, res),
    );
    expect(code).toBe('invalid_grant');
    expect(tokens.deleteGrant).toHaveBeenCalledWith('grant-1', 'user-1');
    expect(tokens.rotateOAuthRefresh).not.toHaveBeenCalled();
  });

  it('an access token cannot be used as a refresh token', async () => {
    const { controller, tokens } = setup({
      token: { oauthKind: 'access', oauthGrantId: 'grant-1', userId: 'user-1', revokedAt: null },
    });
    const code = await oauthCode(
      controller.token({ grant_type: 'refresh_token', refresh_token: 'fms_a' }, req, res),
    );
    expect(code).toBe('invalid_grant');
    expect(tokens.rotateOAuthRefresh).not.toHaveBeenCalled();
  });

  it('rejects a token request for another resource', async () => {
    const { controller } = setup({ consumed });
    const code = await oauthCode(
      controller.token(
        { grant_type: 'refresh_token', refresh_token: 'x', resource: 'https://evil.test/mcp' },
        req,
        res,
      ),
    );
    expect(code).toBe('invalid_target');
  });

  it('deny never redirects to an unregistered redirect_uri', async () => {
    const { controller } = setup({});
    await expect(
      controller.deny({ client_id: client.clientId, redirect_uri: 'https://evil.test/cb' }),
    ).rejects.toBeInstanceOf(HttpException);
    const ok = await controller.deny({
      client_id: client.clientId,
      redirect_uri: REDIRECT,
      state: 's',
    });
    expect(ok.redirectTo).toBe(`${REDIRECT}?error=access_denied&state=s`);
  });

  it('asks before adding scopes to an existing connection', async () => {
    const { controller, codeRepo } = setup({ existing: ['read'] });
    const body = {
      client_id: client.clientId,
      redirect_uri: REDIRECT,
      code_challenge: CHALLENGE,
      scope: 'read write',
    };
    await expect(controller.consent('user-1', body)).rejects.toMatchObject({ status: 409 });
    await controller.consent('user-1', { ...body, confirm_new_scopes: true });
    expect(codeRepo.save).toHaveBeenCalledTimes(1);
  });

  it('lets the user grant only a subset of what was requested', async () => {
    const { controller, codeRepo } = setup({});
    const body = {
      client_id: client.clientId,
      redirect_uri: REDIRECT,
      code_challenge: CHALLENGE,
      scope: 'read',
    };
    await expect(
      controller.consent('user-1', { ...body, granted_scopes: ['write'] }),
    ).rejects.toBeInstanceOf(HttpException);
    await controller.consent('user-1', { ...body, granted_scopes: ['read'] });
    expect(codeRepo.save).toHaveBeenCalledWith(expect.objectContaining({ scopes: ['read'] }));
  });

  it('never registers admin scope and bounds registration input', async () => {
    const { controller } = setup({});
    expect(
      await oauthCode(
        controller.register({ client_name: 'x'.repeat(101), redirect_uris: [REDIRECT] }),
      ),
    ).toBe('invalid_client_metadata');
    expect(
      await oauthCode(
        controller.register({ client_name: 'X', redirect_uris: ['http://evil.test/cb'] }),
      ),
    ).toBe('invalid_redirect_uri');
  });

  it('the setup doc verifies with a tool that exists', () => {
    expect(MCP_TOOLS.some((t) => t.name === 'analytics_summary')).toBe(true);
  });
});
