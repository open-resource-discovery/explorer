import type { Plugin } from "vite";

/**
 * Package-relative CSS files that a dependency pulls in through a JS
 * side-effect import (e.g. `import "@open-resource-discovery/ui-components/styles"`).
 * Vite emits such CSS unlayered, and unlayered CSS outranks every `@layer`.
 */
export const VENDOR_CSS_TO_LAYER = [
  "@open-resource-discovery/metadata-renderer/dist/index.css",
  "@open-resource-discovery/ui-components/dist/ui-components.css",
];

/** Strips a `?query` suffix and normalizes Windows path separators. */
export function normalizeModuleId(id: string): string {
  const queryIndex = id.indexOf("?");
  const path = queryIndex === -1 ? id : id.slice(0, queryIndex);
  return path.replace(/\\/g, "/");
}

/** True when `id` resolves to one of the listed package CSS files. */
export function matchesVendorCss(id: string, cssPaths: string[]): boolean {
  const path = normalizeModuleId(id);
  return cssPaths.some((cssPath) => path.endsWith(`/${cssPath}`));
}

/** Wraps a stylesheet in a named cascade layer. */
export function wrapInLayer(code: string, layer: string): string {
  return `@layer ${layer} {\n${code}\n}`;
}

/**
 * Wraps the listed vendor stylesheets in `@layer <layer>` before Vite's CSS
 * pipeline sees them, so JS-side imports land in a layer just like the
 * `@import ... layer()` statements in `src/lib/styles.css`.
 */
export function layerVendorCssPlugin(
  cssPaths: string[] = VENDOR_CSS_TO_LAYER,
  layer = "components",
): Plugin {
  return {
    name: "layer-vendor-css",
    enforce: "pre",
    transform(code, id) {
      if (!matchesVendorCss(id, cssPaths)) return null;
      return { code: wrapInLayer(code, layer), map: null };
    },
  };
}
