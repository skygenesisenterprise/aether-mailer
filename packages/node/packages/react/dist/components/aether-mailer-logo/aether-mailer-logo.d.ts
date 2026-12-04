export declare const KUMO_AETHER_MAILER_LOGO_VARIANTS: {
    readonly variant: {
        readonly glyph: {
            readonly description: "Cloud glyph only (logomark)";
        };
        readonly full: {
            readonly description: "Full logo with cloud glyph and wordmark stacked";
        };
    };
    readonly color: {
        readonly color: {
            readonly description: "Brand colors (orange/yellow gradient cloud, dark gray text)";
        };
        readonly black: {
            readonly description: "Solid black logo";
        };
        readonly white: {
            readonly description: "Solid white logo (for dark backgrounds)";
        };
    };
};
export declare const KUMO_AETHER_MAILER_LOGO_DEFAULT_VARIANTS: {
    readonly variant: "full";
    readonly color: "color";
};
export type AetherMailerLogoVariant = keyof typeof KUMO_AETHER_MAILER_LOGO_VARIANTS.variant;
export type AetherMailerLogoColor = keyof typeof KUMO_AETHER_MAILER_LOGO_VARIANTS.color;
export interface AetherMailerLogoProps extends React.SVGAttributes<SVGSVGElement> {
    /**
     * Logo variant
     * - `glyph`: Cloud icon only
     * - `full`: Cloud icon with "AETHER_MAILER" wordmark below
     * @default "full"
     */
    variant?: AetherMailerLogoVariant;
    /**
     * Color scheme
     * - `color`: Brand colors (orange/yellow cloud, dark gray wordmark)
     * - `black`: Solid black
     * - `white`: Solid white (for dark backgrounds)
     * @default "color"
     */
    color?: AetherMailerLogoColor;
}
/**
 * AetherMailer logo component.
 *
 * @example Glyph only (cloud icon)
 * ```tsx
 * <AetherMailerLogo variant="glyph" className="w-12" />
 * ```
 *
 * @example Full logo with wordmark
 * ```tsx
 * <AetherMailerLogo variant="full" className="w-40" />
 * ```
 *
 * @example White logo for dark backgrounds
 * ```tsx
 * <AetherMailerLogo color="white" className="w-32" />
 * ```
 *
 * @example Black logo
 * ```tsx
 * <AetherMailerLogo color="black" className="w-32" />
 * ```
 */
export declare const AetherMailerLogo: import("react").ForwardRefExoticComponent<AetherMailerLogoProps & import("react").RefAttributes<SVGSVGElement>>;
export interface PoweredByAetherMailerProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
    /**
     * Color scheme for the logo and text
     * @default "color"
     */
    color?: AetherMailerLogoColor;
}
/**
 * "Powered by AetherMailer" badge component.
 *
 * Renders a link to aether-mailer.com with the AetherMailer glyph and "Powered by AetherMailer" text.
 *
 * @example Basic usage
 * ```tsx
 * <PoweredByAetherMailer />
 * ```
 *
 * @example White variant for dark backgrounds
 * ```tsx
 * <PoweredByAetherMailer color="white" />
 * ```
 *
 * @example Custom link
 * ```tsx
 * <PoweredByAetherMailer href="https://github.com/skygenesisenterprise/aether-mailer" />
 * ```
 */
export declare const PoweredByAetherMailer: import("react").ForwardRefExoticComponent<PoweredByAetherMailerProps & import("react").RefAttributes<HTMLAnchorElement>>;
export type AetherMailerLogoSvgVariant = "glyph" | "full";
export type AetherMailerLogoSvgColor = "color" | "black" | "white";
export interface GenerateAetherMailerLogoSvgOptions {
    /**
     * Logo variant
     * - `glyph`: Cloud icon only
     * - `full`: Cloud icon with "AETHER_MAILER" wordmark
     * @default "full"
     */
    variant?: AetherMailerLogoSvgVariant;
    /**
     * Color scheme
     * - `color`: Brand colors (orange/yellow cloud, dark gray wordmark)
     * - `black`: Solid black
     * - `white`: Solid white
     * @default "color"
     */
    color?: AetherMailerLogoSvgColor;
}
/**
 * Generates SVG markup string for the AetherMailer logo.
 *
 * Useful for copying to clipboard or embedding in non-React contexts.
 *
 * @example Copy glyph SVG to clipboard
 * ```tsx
 * const svg = generateAetherMailerLogoSvg({ variant: "glyph" });
 * await navigator.clipboard.writeText(svg);
 * ```
 *
 * @example Generate full logo in black
 * ```tsx
 * const svg = generateAetherMailerLogoSvg({ variant: "full", color: "black" });
 * ```
 */
export declare function generateAetherMailerLogoSvg(options?: GenerateAetherMailerLogoSvgOptions): string;
