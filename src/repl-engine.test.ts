import { describe, expect, test } from "vitest";
import { analyzeExpression } from "./repl-engine.ts";

describe("analyzeExpression", () => {
  test("empty input reports a friendly error, not a parser exception", () => {
    const result = analyzeExpression("", "x", {});
    expect(result.ok).toBe(false);
    expect(result.error).toBe("Enter an expression.");
  });

  test("a malformed expression surfaces the parser's own error message and nothing else", () => {
    const result = analyzeExpression("2 +* 3", "x", {});
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
    expect(result.parsed).toBeNull();
    expect(result.freeVariables).toEqual([]);
  });

  test("a trig Pythagorean identity simplifies, differentiates to 0, and has no real roots", () => {
    const result = analyzeExpression("sin(x)^2 + cos(x)^2", "x", {});
    expect(result.ok).toBe(true);
    expect(result.freeVariables).toEqual(["x"]);
    expect(result.derivative).toBe("0");
    expect(result.solved).toEqual([]); // never zero -- no real roots, not an error
  });

  test("a quadratic solves to its two known roots and its derivative is the expected linear form", () => {
    const result = analyzeExpression("x^2 - 5*x + 6", "x", {});
    expect(result.ok).toBe(true);
    expect(result.derivative).toBe("2*x - 5");
    expect([...result.solved!].sort()).toEqual(["2", "3"]);
  });

  test("providing a value for every free variable enables numeric evaluation", () => {
    const missing = analyzeExpression("x^2", "x", {});
    expect(missing.evaluated).toBeNull();
    expect(missing.evaluatedMissing).toEqual(["x"]);

    const provided = analyzeExpression("x^2", "x", { x: "2" });
    expect(provided.evaluated).toBe(4);
    expect(provided.evaluatedMissing).toEqual([]);
  });

  test("an expression with no free variables evaluates immediately with no values needed", () => {
    const result = analyzeExpression("sqrt(2)", "x", {});
    expect(result.freeVariables).toEqual([]);
    expect(result.evaluatedMissing).toEqual([]);
    expect(result.evaluated).toBeCloseTo(Math.SQRT2, 10);
  });

  test("solve is only attempted when the target variable is actually free in the expression", () => {
    const result = analyzeExpression("sqrt(2)", "x", {});
    expect(result.solved).toBeNull();
    expect(result.solveError).toBeNull();
  });

  test("blank/whitespace values for a free variable count as missing, not as 0", () => {
    const result = analyzeExpression("x^2", "x", { x: "   " });
    expect(result.evaluatedMissing).toEqual(["x"]);
    expect(result.evaluated).toBeNull();
  });

  test("a blank variable name falls back to 'x' for derivative/solve", () => {
    const result = analyzeExpression("x^2", "  ", {});
    expect(result.derivative).toBe("2*x");
  });
});
