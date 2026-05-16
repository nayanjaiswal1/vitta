---
name: fms-migration
description: Use when working on TypeORM migrations or entity schema changes in the FMS backend. Triggers on mentions of "migration", "TypeORM migration", "schema change", changes to files in `backend/src/database/entities/` or `backend/src/database/migrations/`, or requests to add/alter/drop tables and columns.
---

# FMS Migration Workflow

This skill captures the FMS migration workflow. Follow it whenever the user is changing the database schema. Do NOT improvise the migration commands — use the ones below verbatim.

## Schema source of truth

- Entities live in `backend/src/database/entities/*.entity.ts`. They define the schema.
- Migrations live in `backend/src/database/migrations/`. They apply schema changes to a real database.
- TypeORM config: `backend/src/config/typeorm.config.ts`.
- **Never edit a previously-committed migration file.** If a migration was wrong, write a new migration that fixes it. Editing applied migrations breaks every other environment.

## Required workflow (do not skip steps)

When the user asks for a schema change:

1. **Edit the entity file(s)** under `backend/src/database/entities/`. Make sure column types, nullability, and relations are exactly what they want.
2. **Generate the migration** — from `backend/`:
   ```
   npm run migration:generate -- src/database/migrations/<DescriptiveName>
   ```
   The name should describe what changes (e.g. `AddTimezoneToAccount`, `DropExpenseTable`).
3. **Read the generated migration file** before doing anything else. TypeORM generation is not perfect:
   - Check that the `up()` SQL matches what you intended.
   - Check that `down()` actually reverses it (the user may want this for rollback safety).
   - If the migration drops or renames data-bearing columns/tables, surface that to the user *before* running it — that's destructive.
4. **Run it locally**:
   ```
   npm run migration:run
   ```
   Confirm it succeeds. If it fails, fix the entity or the migration and retry — do NOT just delete the migration file once it's been applied.
5. **Update related code** — repositories, DTOs, services, frontend types in `shared/`. Schema changes usually have a blast radius.
6. **Report to the user**:
   - Migration filename
   - One-line summary of the change
   - Whether `down()` is safe (reversible) or destructive
   - Any code outside `backend/src/database/` you also touched

## Things that should make you stop and ask

- **Adding a NOT NULL column to an existing table with rows.** TypeORM will reject this without a default or a separate backfill migration. Ask the user what default to use, or whether to split into add-nullable → backfill → set-not-null.
- **Dropping a column or table.** Confirm the user understands the data is gone. Per CLAUDE.md: "for schema changes, ship migrations and verify they run before opening a release PR" — but for *drops*, also confirm intent explicitly.
- **Renaming.** TypeORM often generates this as drop + add (data loss). Use a hand-written rename in the migration instead.
- **Index changes on large tables.** Mention to the user that creating an index on a big table locks writes; consider `CREATE INDEX CONCURRENTLY` (postgres-specific, requires raw SQL in the migration).

## Rolling back

If the user wants to undo the last migration:
```
npm run migration:revert
```
This runs the `down()` method of the last applied migration. Only revert during local dev — never in shared environments without explicit user say-so.

## Production runs

`migration:run:prod` exists in package.json and uses the compiled `dist/` output. The user typically runs this in CI/CD, not manually. Don't run it locally.
