import { describe, expect, test } from "vitest";
import { decodeReplState, encodeReplState } from "./state.ts";

describe("REPL state encoding", () => {
  test("round-trips a state with a plain expression and no extra values", () => {
    const state = { expr: "x^2 + 1", variable: "x", values: {} };
    const decoded = decodeReplState(encodeReplState(state));
    expect(decoded).toEqual(state);
  });

  test("round-trips special characters (operators, unicode) that need URL-safe base64", () => {
    const state = { expr: "√(x) + π*x/2 — édge cases", variable: "θ", values: { θ: "3.14" } };
    const decoded = decodeReplState(encodeReplState(state));
    expect(decoded).toEqual(state);
  });

  test("the encoded fragment contains no '+', '/', or '=' (safe to drop straight into a URL hash)", () => {
    const encoded = encodeReplState({ expr: "a/b + c=d", variable: "x", values: {} });
    expect(encoded).not.toMatch(/[+/=]/);
  });

  test("decodeReplState returns null for garbage input rather than throwing", () => {
    expect(decodeReplState("not-valid-base64!!!")).toBeNull();
    expect(decodeReplState("")).toBeNull();
  });

  test("decodeReplState returns null for well-formed base64 that isn't the right JSON shape", () => {
    const wrongShape = btoa(JSON.stringify({ foo: "bar" }));
    expect(decodeReplState(wrongShape)).toBeNull();
  });
});
