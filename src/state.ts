/** Link-shareable state: `{expr, variable, vars}` encoded into the URL hash, so a repro link fully reconstructs a session with no server round-trip. */
export interface ReplState {
  expr: string;
  variable: string;
  /** Values for any OTHER free variables the expression has, keyed by name -- lets a shared link also carry a specific numeric evaluation. */
  values: Record<string, string>;
}

export const DEFAULT_STATE: ReplState = {
  expr: "sin(x)^2 + cos(x)^2",
  variable: "x",
  values: {},
};

function base64UrlEncode(json: string): string {
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(encoded: string): string {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(encoded.length / 4) * 4, "=");
  return decodeURIComponent(escape(atob(padded)));
}

export function encodeReplState(state: ReplState): string {
  return base64UrlEncode(JSON.stringify(state));
}

/** Returns null for garbage/wrong-shape input rather than throwing -- an old/corrupted link should fall back to the default state, not crash the page. */
export function decodeReplState(fragment: string): ReplState | null {
  if (!fragment) return null;
  try {
    const parsed: unknown = JSON.parse(base64UrlDecode(fragment));
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as ReplState).expr !== "string" ||
      typeof (parsed as ReplState).variable !== "string" ||
      typeof (parsed as ReplState).values !== "object"
    ) {
      return null;
    }
    return parsed as ReplState;
  } catch {
    return null;
  }
}
