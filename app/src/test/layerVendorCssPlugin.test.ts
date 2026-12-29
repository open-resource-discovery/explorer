import { describe, expect, it } from "vitest";
import {
  layerVendorCssPlugin,
  matchesVendorCss,
  normalizeModuleId,
  VENDOR_CSS_TO_LAYER,
  wrapInLayer,
} from "../../vite-plugins/layerVendorCssPlugin";

const CSS = ".ord-ui :where(button) { background-color: transparent; }";
const POSIX_ID =
  "/repo/node_modules/@open-resource-discovery/ui-components/dist/ui-components.css";
const WINDOWS_ID =
  "C:\\repo\\node_modules\\@open-resource-discovery\\ui-components\\dist\\ui-components.css";

type TransformFn = (
  code: string,
  id: string,
) => { code: string; map: null } | null;

function runTransform(id: string, plugin = layerVendorCssPlugin()) {
  return (plugin.transform as TransformFn)(CSS, id);
}

describe("normalizeModuleId", () => {
  it("strips the query suffix", () => {
    expect(normalizeModuleId(`${POSIX_ID}?direct`)).toBe(POSIX_ID);
  });

  it("converts Windows separators", () => {
    expect(normalizeModuleId(WINDOWS_ID)).toBe(
      "C:/repo/node_modules/@open-resource-discovery/ui-components/dist/ui-components.css",
    );
  });
});

describe("matchesVendorCss", () => {
  it("matches a listed stylesheet", () => {
    expect(matchesVendorCss(POSIX_ID, VENDOR_CSS_TO_LAYER)).toBe(true);
  });

  it("rejects a file that only shares a suffix with a listed path", () => {
    expect(
      matchesVendorCss(
        "/repo/node_modules/@evil/open-resource-discovery/ui-components/dist/ui-components.css.map",
        VENDOR_CSS_TO_LAYER,
      ),
    ).toBe(false);
  });

  it("rejects other stylesheets", () => {
    expect(
      matchesVendorCss("/repo/app/src/lib/styles.css", VENDOR_CSS_TO_LAYER),
    ).toBe(false);
  });
});

describe("wrapInLayer", () => {
  it("wraps code in the named layer", () => {
    expect(wrapInLayer("a{}", "components")).toBe(
      "@layer components {\na{}\n}",
    );
  });
});

describe("layerVendorCssPlugin", () => {
  it("runs before core plugins", () => {
    const plugin = layerVendorCssPlugin();
    expect(plugin.name).toBe("layer-vendor-css");
    expect(plugin.enforce).toBe("pre");
  });

  it("wraps the ui-components stylesheet in @layer components", () => {
    expect(runTransform(POSIX_ID)).toEqual({
      code: `@layer components {\n${CSS}\n}`,
      map: null,
    });
  });

  it("layers CSS pulled in through the metadata renderer", () => {
    const id =
      "/repo/node_modules/@open-resource-discovery/metadata-renderer/dist/index.css";
    expect(runTransform(id)).toEqual({
      code: wrapInLayer(CSS, "components"),
      map: null,
    });
  });

  it("wraps a query-suffixed id", () => {
    expect(runTransform(`${POSIX_ID}?inline`)?.code).toBe(
      `@layer components {\n${CSS}\n}`,
    );
  });

  it("wraps a Windows-style id", () => {
    expect(runTransform(WINDOWS_ID)?.code).toBe(
      `@layer components {\n${CSS}\n}`,
    );
  });

  it("leaves non-matching ids untouched", () => {
    expect(runTransform("/repo/app/src/lib/styles.css")).toBeNull();
    expect(runTransform("/repo/node_modules/foo/index.js")).toBeNull();
  });

  it("honors a custom path list and layer name", () => {
    const plugin = layerVendorCssPlugin(["pkg/dist/a.css"], "vendor");
    expect(runTransform("/x/node_modules/pkg/dist/a.css", plugin)?.code).toBe(
      `@layer vendor {\n${CSS}\n}`,
    );
  });
});
