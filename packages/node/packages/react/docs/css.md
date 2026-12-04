# AetherMailer CSS Design System

`@aether-mailer/react` ships its own design system: tokens, light/dark themes, a
compiled stylesheet, and scoped component styles. Components are built with
Tailwind CSS v4 internally, but **consuming applications do not need Tailwind**.

## Quick start (no Tailwind required)

```tsx
// app entry point (Next.js root layout, Vite main.tsx, etc.)
import "@aether-mailer/react/styles.css";
```

That single import contains:

- design tokens (`--color-aether-*`, `--text-color-aether-*`, spacing, radius,
  shadows, motion, z-index);
- light and dark themes driven by `data-aether-mode`;
- base, accessibility and animation layers;
- every utility class used by the compiled components;
- component styles for portals, skeletons, code blocks, date pickers and
  scrollable navigation.

No Tailwind installation, Tailwind config, `@source` directive, or CSS rebuild
is required.

## CSS architecture

```text
src/styles/
├── index.css                  # compiled entry → dist/styles/styles.css
├── tokens.css                 # public token-only entry
├── tailwind.css               # raw entry for apps that already use Tailwind
├── core/
│   ├── reset.css              # scoped reset (never global html/body)
│   ├── base.css               # color-scheme, .aether-root surface
│   ├── accessibility.css      # focus rings, cursor, sr-only, reduced motion
│   └── animations.css         # keyframes + animation utilities
├── tokens/
│   ├── colors.css             # palette primitives
│   ├── aliases.css            # background/surface/border/primary aliases
│   ├── typography.css         # families, sizes, weights, tracking
│   ├── spacing.css            # named spacing + control sizes
│   ├── radius.css
│   ├── shadows.css
│   ├── motion.css
│   └── z-index.css
├── themes/
│   ├── light.css              # explicit light-mode values (generated)
│   └── dark.css               # explicit dark-mode values (generated)
├── theme-aether.css            # base semantic tokens (generated)
├── theme-fedramp.css          # optional FedRAMP theme (generated)
├── theme-kumo.css             # deprecated legacy aliases (generated)
├── components/                # non-utility component styles
├── utilities/                 # internal `aether-` utilities
└── compat/kumo.css            # temporary `kumo-*` bridge
```

`scripts/theme-generator/config.ts` is the single source of truth for semantic
color tokens. Run `pnpm codegen:themes` after changing it.

## Public entry points

| Import                                       | Content                                       |
| -------------------------------------------- | --------------------------------------------- |
| `@aether-mailer/react/styles.css`               | Everything (recommended, no Tailwind needed)  |
| `@aether-mailer/react/tokens.css`               | Tokens only, no component styles or utilities |
| `@aether-mailer/react/themes/light.css`         | Light-mode token values                       |
| `@aether-mailer/react/themes/dark.css`          | Dark-mode token values                        |
| `@aether-mailer/react/styles/tailwind`          | Raw Tailwind v4 entry (no preflight)          |
| `@aether-mailer/react/styles/standalone`        | Deprecated alias of `styles.css`              |

All files are present in `dist/styles/` in the published package.

## Theming

### Light and dark mode

Set `data-aether-mode` on `<html>` (or any subtree):

```html
<html data-aether-mode="dark">
  <body>
    ...
  </body>
</html>
```

The legacy `data-mode="dark"` attribute is still supported.

### Applying the application surface

The library never resets `html` or `body`. To get the AetherMailer canvas,
foreground color and typography, opt in with the root class:

```tsx
<main className="aether-root">{children}</main>
```

or `data-aether-root` on an element.

### Optional themes

```html
<html data-aether-theme="fedramp" data-aether-mode="dark">
```

## Customizing tokens

Override any token after importing the stylesheet. No library file needs to be
edited:

```css
:root {
  --color-aether-brand: #0f62fe;
  --color-aether-brand-hover: #0043ce;
  --radius-aether-lg: 0.625rem;
  --font-aether-sans: "IBM Plex Sans", system-ui, sans-serif;
  --shadow-aether-md: 0 4px 12px -2px rgb(0 0 0 / 0.12);
}
```

Because components consume semantic tokens only, the override propagates to
buttons, focus rings, links, badges, and every other component.

### Token reference

Color (`--color-aether-*`):

`background`, `canvas`, `surface`, `surface-elevated`, `surface-muted`,
`base`, `elevated`, `recessed`, `tint`, `contrast`, `overlay`, `control`,
`interact`, `fill`, `fill-hover`, `border`, `border-subtle`, `line`,
`hairline`, `focus`, `brand`, `brand-hover`, `primary`, `secondary`, `info`,
`info-tint`, `success`, `success-tint`, `warning`, `warning-tint`, `danger`,
`danger-tint`, `disabled`, `shadow-edge`, `shadow-drop`, `arrow-edge`,
`arrow-stroke`.

Text (`--text-color-aether-*`):

`foreground`, `default`, `strong`, `subtle`, `muted`, `inactive`,
`placeholder`, `disabled`, `inverse`, `brand`, `link`, `info`, `success`,
`warning`, `danger`.

Sizing and motion:

- `--spacing-aether-{none,3xs,2xs,xs,sm,md,lg,xl,2xl,3xl}`
- `--spacing-aether-control-{xs,sm,md,lg}`
- `--radius-aether-{none,xs,sm,md,lg,xl,2xl,pill}`
- `--shadow-aether-{none,xs,sm,md,lg,overlay}`
- `--motion-aether-duration-*` and `--motion-aether-ease-*`
- `--z-index-aether-*`

## Next.js (App Router)

```tsx
// app/layout.tsx
import "@aether-mailer/react/styles.css";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-aether-mode="light">
      <body className="aether-root">{children}</body>
    </html>
  );
}
```

Portals (dialogs, popovers, tooltips, toasts) render into `document.body` and
are styled by the same stylesheet, including dark mode.

## Vite

```tsx
// src/main.tsx
import "@aether-mailer/react/styles.css";
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
```

## Using the optional Tailwind pipeline

If the host app already uses Tailwind CSS v4 and wants the library's `@theme`
tokens (to reuse `bg-aether-*` utilities in app code), import the raw entry
before `tailwindcss`:

```css
@source "../node_modules/@aether-mailer/react/dist/**/*.{js,jsx,ts,tsx}";
@import "@aether-mailer/react/styles/tailwind";
@import "tailwindcss";
```

This is optional. `styles.css` is enough for every component.

## Migration from `kumo-*`

| Before                          | After                              |
| ------------------------------- | ---------------------------------- |
| `--color-kumo-base`             | `--color-aether-base`               |
| `--text-color-kumo-default`     | `--text-color-aether-default`       |
| `bg-kumo-base`                  | `bg-aether-base`                    |
| `text-kumo-subtle`              | `text-aether-subtle`                |
| `[data-kumo-component]`         | `[data-aether-component]`           |
| `data-mode="dark"`              | `data-aether-mode="dark"` (supported) |
| `@aether-mailer/kumo/styles`       | `@aether-mailer/react/styles.css`     |
| `@aether-mailer/kumo/styles/standalone` | `@aether-mailer/react/styles.css` |

Compatibility is intentional and temporary:

- `kumo-*` variables alias `aether-*` tokens (`theme-kumo.css` and
  `compat/kumo.css`);
- `[data-kumo-component]` / `[data-kumo-part]` still receive focus and cursor
  affordances;
- legacy CSS entry points (`/styles`, `/styles/tailwind`,
  `/styles/standalone`) still resolve.

Exported React identifiers (`KUMO_*` variant maps, `Kumo*` types) are kept
unchanged for API stability.

## Accessibility guarantees

- keyboard focus rings use `--color-aether-focus` and stay visible even when the
  host app resets outlines;
- cursor affordances are scoped to library attributes;
- `prefers-reduced-motion` shortens or disables animations;
- `forced-colors` mode keeps focus visible;
- `.aether-sr-only` provides a scoped screen-reader-only utility.

## Verifying a build

```bash
pnpm build      # compiles JS + CSS and validates CSS artifacts
pnpm test:unit  # includes tests/styles/css-system.test.ts
```
