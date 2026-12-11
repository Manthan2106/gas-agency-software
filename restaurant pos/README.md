# Restaurant POS

The Montysburger project is in [`montysburger/`](montysburger/). Its pnpm workspace, application code, assets, and project documentation are kept together.

## Setup

Use Node.js 24 and pnpm. Run commands from the Montysburger workspace:

```powershell
cd "restaurant pos/montysburger"
pnpm install --frozen-lockfile
$env:PORT = "19357"
$env:BASE_PATH = "/"
$env:NODE_ENV = "production"
pnpm run build
```

The main app is `artifacts/montys-burger/`. See its `package.json` for development scripts and `LIVE_CONTENT_SETUP.md` for configuration.

The supplied Manager Desk and Kitchen views are demos; see `PROJECT_CONTEXT.md` for their limits.

## Import

The original `montysburger/` folder at the repository root is retained locally and ignored by Git. The import excludes its nested Git repository, private agent metadata, local configuration, archives, temporary recordings, and log files. Source files and finished assets are preserved.

The 23 MB generated `video-showcase/output/montys-burger-product-showcase.mp4` is retained locally and excluded from Git after repeated upload timeouts. Other showcase assets are included.
