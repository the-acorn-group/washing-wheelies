// App Router runs on React canary (vendored by Next), which exports
// <ViewTransition>. The stable @types/react entry point doesn't declare it —
// this reference pulls in the canary augmentations so `import
// { ViewTransition } from "react"` type-checks.
/// <reference types="react/canary" />
