# Pods web UI

This directory contains the React and TypeScript web interface served by the
Pods HTTP server at `/ui/`. It provides pod browsing and editing, project and
category management, search, and server settings.

## Development

Install dependencies and start the Vite development server:

```bash
pnpm install
pnpm dev
```

Build the production UI assets:

```bash
pnpm build
```

The HTTP server serves the generated assets from `ui/dist`. Rebuild after
changing the UI before testing it through the Python server.

## Checks

```bash
pnpm typecheck
pnpm lint
```
