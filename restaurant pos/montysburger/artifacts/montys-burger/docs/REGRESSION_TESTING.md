# Regression testing

Run from the workspace root:

```sh
pnpm --filter @workspace/montys-burger run typecheck
pnpm --filter @workspace/montys-burger run test
pnpm --filter @workspace/montys-burger run test:server
pnpm --filter @workspace/montys-burger run build
```

Frontend tests cover the existing app and platform/configuration behavior. Server tests cover protected owner/admin endpoints, role boundaries, and selected catalog seeds. The separate browser pipeline exercise remains a browser-local demo; passing it does not establish cross-device production synchronization.
