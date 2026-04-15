---
name: shadcn v4 uses base-ui not Radix
description: shadcn v4 components use @base-ui/react instead of Radix UI -- render prop replaces asChild, and component APIs differ from Radix patterns
type: feedback
---

shadcn v4 components in this project use `@base-ui/react` primitives, NOT Radix UI. The key difference is the composition pattern: use `render` prop (accepts a ReactElement) instead of `asChild`.

**Why:** The Sidebar initially used `asChild` on `TooltipTrigger` which would have caused a TypeScript error since `@base-ui/react` does not support `asChild`. The correct pattern is `render={<Link href={...} />}`.

**How to apply:** When composing shadcn v4 components with custom elements (e.g., wrapping a Link inside a trigger), always use the `render` prop pattern: `<TooltipTrigger render={<Link href="..." className="..." />}>`. Never use `asChild`.
