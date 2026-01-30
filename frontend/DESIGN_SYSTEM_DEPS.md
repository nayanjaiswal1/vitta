# Design System Dependencies

## Required NPM Packages

Add these to your `package.json`:

```bash
npm install class-variance-authority clsx tailwind-merge
```

### Package Descriptions

- **class-variance-authority (cva)**: Type-safe variant API for components
- **clsx**: Utility for constructing className strings
- **tailwind-merge**: Intelligently merges Tailwind classes (resolves conflicts)

## Existing Dependencies (Already Installed)

- **tailwindcss**: Core styling framework
- **tailwindcss-animate**: Animation utilities (already in project)

## Installation Command

```bash
npm install --save class-variance-authority clsx tailwind-merge
```

## Verification

After installation, verify in `package.json`:

```json
{
  "dependencies": {
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0"
  }
}
```

## TypeScript Support

All packages include TypeScript definitions. No `@types/*` packages needed.
