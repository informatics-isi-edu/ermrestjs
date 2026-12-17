---
paths:
  - "test/**"
---

@../../docs/dev-docs/unit-test.md
@../../docs/dev-docs/unit-test-writing.md

## Notes for Claude

Unit tests require a running ERMrest backend (`ERMREST_URL`, `AUTH_COOKIE`, `RESTRICTED_AUTH_COOKIE` env vars) and import schemas into a real catalog. Do not run `make test`, `make test-single` or `npx vitest run` on a spec without explicit user approval: they make external HTTP calls and mutate catalog state. `npx vitest run --project setup` needs no server.

New test files are TypeScript. When changing a JS test case, convert it to TypeScript in the same change (see "JavaScript test cases" in the writing guide).
