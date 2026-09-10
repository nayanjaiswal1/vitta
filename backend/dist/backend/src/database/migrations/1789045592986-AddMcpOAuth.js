"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddMcpOAuth1789045592986 = void 0;
class AddMcpOAuth1789045592986 {
    constructor() {
        this.name = 'AddMcpOAuth1789045592986';
    }
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "mcp_oauth_clients" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "client_id" character varying(64) NOT NULL, "client_name" character varying(200) NOT NULL, "redirect_uris" text array NOT NULL, "scopes" text array NOT NULL DEFAULT '{}'::text[], CONSTRAINT "uq_mcp_oauth_clients__client_id" UNIQUE ("client_id"), CONSTRAINT "pk_mcp_oauth_clients__id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "mcp_auth_codes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "code_hash" character varying(64) NOT NULL, "client_id" character varying(64) NOT NULL, "user_id" uuid NOT NULL, "redirect_uri" text NOT NULL, "code_challenge" character varying(128) NOT NULL, "scopes" text array NOT NULL DEFAULT '{}'::text[], "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "uq_mcp_auth_codes__code_hash" UNIQUE ("code_hash"), CONSTRAINT "pk_mcp_auth_codes__id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "ix_mcp_auth_codes__expires_at" ON "mcp_auth_codes" ("expires_at")`);
        await queryRunner.query(`ALTER TABLE "mcp_auth_codes" ADD CONSTRAINT "fk_mcp_auth_codes__user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "mcp_auth_codes" DROP CONSTRAINT "fk_mcp_auth_codes__user_id"`);
        await queryRunner.query(`DROP INDEX "public"."ix_mcp_auth_codes__expires_at"`);
        await queryRunner.query(`DROP TABLE "mcp_auth_codes"`);
        await queryRunner.query(`DROP TABLE "mcp_oauth_clients"`);
    }
}
exports.AddMcpOAuth1789045592986 = AddMcpOAuth1789045592986;
//# sourceMappingURL=1789045592986-AddMcpOAuth.js.map