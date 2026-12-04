/**
 * Kumo Theme Configuration
 *
 * Single source of truth for all semantic color tokens and typography.
 * This config is used to generate:
 * - theme-kumo.css (base theme)
 * - theme-fedramp.css (fedramp overrides)
 * - Any future theme files
 *
 * Token naming:
 * - Key = current token name used in codebase
 * - newName = future name (empty string = no migration planned)
 */

import type { ThemeConfig } from "./types.js";

export const THEME_CONFIG: ThemeConfig = {
  /**
   * Text color tokens
   * Used with: text-{token}
   * CSS variable: --text-color-{token}
   */
  text: {
    "aether-default": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-900, oklch(21% 0.006 285.885))",
          dark: "var(--color-aether-neutral-100, oklch(97% 0 0))",
        },
      },
    },
    "aether-inverse": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-100, oklch(97% 0 0))",
          dark: "var(--color-aether-neutral-900, oklch(20.5% 0 0))",
        },
      },
    },
    "aether-strong": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-950, oklch(14.5% 0 0))", // darker than default
          dark: "var(--color-aether-neutral-50, oklch(98.5% 0 0))", // lighter than default
        },
      },
    },
    "aether-subtle": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-600, #5a616d)", // AA on the light canvas
          dark: "var(--color-aether-neutral-400, #9aa1ac)", // darker than default
        },
      },
    },
    "aether-inactive": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-300, oklch(87% 0 0))", // lighter than subtle
          dark: "var(--color-aether-neutral-600, oklch(43.9% 0 0))", // darker than subtle
        },
      },
    },
    "aether-placeholder": {
      // in between subtle and inactive
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-400, oklch(70.8% 0 0))",
          dark: "var(--color-aether-neutral-500, oklch(55.6% 0 0))",
        },
      },
    },
    "aether-brand": {
      newName: "",
      description:
        "AetherMailer brand text color (blue #1769E0, lightened in dark mode)",
      theme: {
        aether: {
          light: "var(--color-aether-blue-500, #1769e0)",
          dark: "var(--color-aether-blue-400, #4b91f0)",
        },
      },
    },
    "aether-link": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-blue-800, #0b3d91)",
          dark: "var(--color-aether-blue-400, #4b91f0)",
        },
      },
    },
    "aether-info": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-blue-800, #0b3d91)",
          dark: "var(--color-aether-blue-400, #4b91f0)",
        },
      },
    },
    "aether-success": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-emerald-800, oklch(43.2% 0.095 166.913))",
          dark: "var(--color-aether-emerald-200, oklch(90.5% 0.093 164.15))",
        },
      },
    },
    "aether-danger": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-red-700, oklch(50.5% 0.213 27.518))",
          dark: "var(--color-aether-red-400, oklch(70.4% 0.191 22.216))",
        },
      },
    },
    "aether-warning": {
      newName: "",
      theme: {
        aether: {
          light: "oklch(59.7% 0.144 57.5)",
          dark: "var(--color-aether-orange-400, oklch(75% 0.183 55.934))",
        },
      },
    },

    /*
     * Badge text color tokens
     * Subtle variants need colored text; inverted needs flipping text
     */
    "aether-badge-orange-subtle": {
      newName: "",
      description: "Text color for subtle orange badge",
      theme: {
        aether: {
          light: "var(--color-aether-orange-800, oklch(47% 0.157 37.304))",
          dark: "var(--color-aether-orange-200, oklch(90.1% 0.076 70.697))",
        },
      },
    },
    "aether-badge-teal-subtle": {
      newName: "",
      description: "Text color for subtle teal badge",
      theme: {
        aether: {
          light: "var(--color-aether-teal-800, oklch(43.7% 0.078 188.216))",
          dark: "var(--color-aether-teal-200, oklch(91% 0.096 180.426))",
        },
      },
    },
    "aether-badge-neutral-subtle": {
      newName: "",
      description: "Text color for subtle neutral badge",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-800, oklch(26.9% 0 0))",
          dark: "var(--color-aether-neutral-200, oklch(92.2% 0 0))",
        },
      },
    },
    "aether-badge-inverted": {
      newName: "",
      description:
        "Text color for inverted badge (white in light, black in dark)",
      theme: {
        aether: {
          light: "var(--color-white, #fff)",
          dark: "var(--color-black, #000)",
        },
      },
    },
  },

  /**
   * Color tokens
   * Used with: bg-{token}, border-{token}, ring-{token}, etc.
   * CSS variable: --color-{token}
   */
  color: {
    "aether-canvas": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-25, #f7f8fa)",
          dark: "var(--color-aether-neutral-1000, #0b0d10)",
        },
        fedramp: {
          light: "#5b697c",
          dark: "#5b697c",
        },
      },
    },
    "aether-elevated": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-white, #ffffff)",
          dark: "var(--color-aether-graphite-900, #1b1e25)",
        },
      },
    },
    "aether-recessed": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-125, #f2f4f7)",
          dark: "var(--color-aether-graphite-950, #111318)",
        },
      },
    },
    "aether-base": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-white, #ffffff)",
          dark: "var(--color-aether-graphite-950, #111318)",
        },
        fedramp: {
          light: "#5b697c",
          dark: "#5b697c",
        },
      },
    },
    "aether-tint": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-25, #f7f8fa)",
          dark: "var(--color-aether-graphite-900, #1b1e25)",
        },
      },
    },
    "aether-contrast": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-graphite-950, #111318)",
          dark: "var(--color-aether-neutral-25, #f7f8fa)",
        },
      },
    },
    "aether-overlay": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-25, #f7f8fa)",
          dark: "var(--color-aether-graphite-900, #1b1e25)",
        },
      },
    },
    "aether-control": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-white, #ffffff)",
          dark: "var(--color-aether-graphite-900, #1b1e25)",
        },
      },
    },
    "aether-interact": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-150, #e9ebef)",
          dark: "var(--color-aether-graphite-700, #343a46)",
        },
      },
    },
    "aether-fill": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-150, #e9ebef)",
          dark: "var(--color-aether-graphite-900, #1b1e25)",
        },
      },
    },
    "aether-fill-hover": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-25, #f7f8fa)",
          dark: "var(--color-aether-graphite-700, #343a46)",
        },
      },
    },
    "aether-brand": {
      newName: "",
      description: "AetherMailer brand surface (blue #1769E0)",
      theme: {
        aether: {
          light: "var(--color-aether-blue-500, #1769e0)",
          dark: "var(--color-aether-blue-500, #1769e0)",
        },
      },
    },
    "aether-brand-hover": {
      newName: "",
      description: "Brand hover state (deep blue #0B3D91)",
      theme: {
        aether: {
          light: "var(--color-aether-blue-800, #0b3d91)",
          dark: "var(--color-aether-blue-800, #0b3d91)",
        },
      },
    },
    "aether-line": {
      newName: "",
      theme: {
        aether: {
          light: "#e1e4ea",
          dark: "var(--color-aether-neutral-750, #2a2f39)",
        },
      },
    },
    "aether-hairline": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-150, #e9ebef)",
          dark: "var(--color-aether-graphite-900, #1b1e25)",
        },
        fedramp: {
          light: "#c8d4e5",
          dark: "#c8d4e5",
        },
      },
    },
    "aether-focus": {
      newName: "",
      description: "Primary focus ring/border color (brand blue)",
      theme: {
        aether: {
          light: "var(--color-aether-blue-500, #1769e0)",
          dark: "var(--color-aether-blue-400, #4b91f0)",
        },
      },
    },
    "aether-shadow-edge": {
      newName: "",
      description: "Tight spread shadow color for control thumbs/knobs",
      theme: {
        aether: {
          light: "oklch(0% 0 0 / 0.12)",
          dark: "oklch(100% 0 0 / 0.1)",
        },
      },
    },
    "aether-shadow-drop": {
      newName: "",
      description: "Drop shadow color for control thumbs/knobs",
      theme: {
        aether: {
          light: "oklch(0% 0 0 / 0.08)",
          dark: "oklch(0% 0 0 / 0.3)",
        },
      },
    },
    "aether-arrow-edge": {
      newName: "",
      description:
        "Arrow border edge fill for popover/tooltip arrows (visible in light mode). Matches kumo-line so the arrow border aligns with the popup outline.",
      theme: {
        aether: {
          light: "oklch(14.5% 0 0 / 0.1)",
          dark: "transparent",
        },
      },
    },
    "aether-arrow-stroke": {
      newName: "",
      description:
        "Arrow border stroke fill for popover/tooltip arrows (visible in dark mode). Matches kumo-line so the arrow border aligns with the popup outline.",
      theme: {
        aether: {
          light: "transparent",
          dark: "var(--color-aether-neutral-750, oklch(32% 0 0))",
        },
      },
    },
    "aether-info-tint": {
      newName: "",
      theme: {
        aether: {
          light: "#1769e01f",
          dark: "#4b91f02e",
        },
      },
    },
    "aether-info": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-blue-500, #1769e0)",
          dark: "var(--color-aether-blue-400, #4b91f0)",
        },
      },
    },
    "aether-warning-tint": {
      newName: "",
      theme: {
        aether: {
          light: "oklch(93.1% 0.107 94.6 / 0.20)",
          dark: "oklch(35.3% 0.079 65.0 / 0.37)",
        },
      },
    },
    "aether-warning": {
      newName: "",
      theme: {
        aether: {
          light: "oklch(73.9% 0.177 58.2)",
          dark: "oklch(64.5% 0.168 50.0)",
        },
      },
    },
    "aether-danger-tint": {
      newName: "",
      theme: {
        aether: {
          light: "oklch(93.6% 0.032 17.7 / 0.42)",
          dark: "oklch(42.9% 0.176 28.7 / 0.17)",
        },
      },
    },
    "aether-danger": {
      newName: "",
      // Aligned with fill.kumo-danger so `bg-kumo-danger` matches `fill-kumo-danger`.
      theme: {
        aether: {
          light: "var(--color-aether-red-500, oklch(63.7% 0.237 25.331))",
          dark: "var(--color-aether-red-600, oklch(57.7% 0.245 27.325))",
        },
      },
    },
    "aether-success-tint": {
      newName: "",
      theme: {
        aether: {
          light: "oklch(96.2% 0.043 156.7 / 0.57)",
          dark: "oklch(39.3% 0.096 152.3 / 0.20)",
        },
      },
    },
    "aether-success": {
      newName: "",
      theme: {
        aether: {
          light: "var(--color-aether-emerald-600, oklch(59.6% 0.145 163.225))",
          dark: "var(--color-aether-emerald-400, oklch(76.5% 0.177 163.223))",
        },
      },
    },

    /*
     * Banner background tokens
     * Pre-baked opacity per mode so banners don't need dark: overrides.
     * Mirrors the *-tint hues but tuned for the Banner component's surface contrast.
     */
    "aether-banner-info": {
      newName: "",
      description: "Info banner background (informational/default variant)",
      theme: {
        aether: {
          light: "oklch(93.2% 0.032 255.585 / 0.7)",
          dark: "oklch(37.9% 0.146 265.522 / 0.5)",
        },
      },
    },
    "aether-banner-warning": {
      newName: "",
      description: "Warning banner background (alert variant)",
      theme: {
        aether: {
          light: "var(--color-aether-yellow-100, oklch(97.3% 0.071 103.193))",
          dark: "oklch(55.4% 0.135 66.442 / 0.5)",
        },
      },
    },

    /*
     * Badge color tokens
     * Solid variants: vivid background, white text
     * Subtle variants: tinted background, darker text (flips in dark mode)
     */

    // Red
    "aether-badge-red": {
      newName: "",
      description: "Red badge background",
      theme: {
        aether: {
          light: "var(--color-aether-red-600, oklch(57.7% 0.245 27.325))",
          dark: "var(--color-aether-red-700, oklch(50.5% 0.213 27.518))",
        },
      },
    },

    // Green
    "aether-badge-green": {
      newName: "",
      description: "Green badge background",
      theme: {
        aether: {
          light: "var(--color-aether-emerald-600, oklch(59.6% 0.145 163.225))",
          dark: "var(--color-aether-emerald-700, oklch(50.8% 0.118 165.612))",
        },
      },
    },

    // Orange
    "aether-badge-orange": {
      newName: "",
      description: "Orange badge background",
      theme: {
        aether: {
          light: "var(--color-aether-orange-650, oklch(81.5% 0.197 76))",
          dark: "var(--color-aether-orange-650, oklch(81.5% 0.197 76))",
        },
      },
    },

    // Purple
    "aether-badge-purple": {
      newName: "",
      description: "Purple badge background",
      theme: {
        aether: {
          light: "var(--color-aether-purple-600, oklch(55.8% 0.288 302.321))",
          dark: "var(--color-aether-purple-700, oklch(49.6% 0.265 301.924))",
        },
      },
    },

    // Teal
    "aether-badge-teal": {
      newName: "",
      description: "Teal badge background",
      theme: {
        aether: {
          light: "var(--color-aether-teal-650, oklch(54.9% 0.096 184.565))",
          dark: "var(--color-aether-teal-700, oklch(51.1% 0.096 186.391))",
        },
      },
    },

    // Blue
    "aether-badge-blue": {
      newName: "",
      description: "Blue badge background",
      theme: {
        aether: {
          light: "var(--color-aether-blue-500, #1769e0)",
          dark: "var(--color-aether-blue-500, #1769e0)",
        },
      },
    },

    // Neutral
    "aether-badge-neutral": {
      newName: "",
      description: "Neutral badge background",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-500, #747b87)",
          dark: "var(--color-aether-neutral-600, #5a616d)",
        },
      },
    },
    // NOTE: kumo-badge-neutral-subtle omitted — same pair as kumo-fill.
    // Badge uses bg-kumo-fill instead.

    // Inverted
    "aether-badge-inverted": {
      newName: "",
      description:
        "Inverted badge background (near-black in light, white in dark)",
      theme: {
        aether: {
          light: "var(--color-aether-neutral-950, oklch(14.5% 0 0))",
          dark: "var(--color-white, #fff)",
        },
      },
    },
  },

  /**
   * Typography tokens
   * Used with: text-{size} utilities
   * CSS variables: --text-{size}, --text-{size}--line-height
   *
   * Note: Typography is NOT theme-dependent (no light/dark mode).
   * Values are the same across color modes but may differ per theme.
   */
  typography: {
    xs: {
      newName: "",
      theme: {
        aether: "12px",
      },
    },
    "xs--line-height": {
      newName: "",
      theme: {
        aether: "calc(1 / 0.75)",
      },
    },
    sm: {
      newName: "",
      theme: {
        aether: "13px",
      },
    },
    "sm--line-height": {
      newName: "",
      theme: {
        aether: "calc(1 / 0.85)",
      },
    },
    base: {
      newName: "",
      theme: {
        aether: "14px",
      },
    },
    "base--line-height": {
      newName: "",
      theme: {
        aether: "1.5",
      },
    },
    lg: {
      newName: "",
      theme: {
        aether: "16px",
      },
    },
    "lg--line-height": {
      newName: "",
      theme: {
        aether: "1.5",
      },
    },
  },
};

/** List of all available themes */
export const AVAILABLE_THEMES = ["aether", "fedramp"] as const;
export type AvailableTheme = (typeof AVAILABLE_THEMES)[number];
