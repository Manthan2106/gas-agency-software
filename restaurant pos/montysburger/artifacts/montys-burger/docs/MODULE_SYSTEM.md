# Module system

`src/platform/feature-registry.ts` defines the known modules/features, defaults, dependency rules, and unavailable capabilities. The effective configuration is validated on the server and projected to clients. `src/platform/capabilities.tsx` provides UI gates; server routes independently check Super Admin, Owner, Manager, Kitchen, and feature authorization where applicable.

Restaurant profiles select their initial module and feature defaults. The Super Admin can change a deployment's persisted settings without changing source. A module being hidden is not a substitute for endpoint authorization.

The registry is a gradual migration boundary, not a plugin loader. Existing modules are not all independently packaged yet.
