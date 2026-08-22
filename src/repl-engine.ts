/**
 * Pure wiring over @johnhenry/math's Symbolic API -- parse once, then derive
 * every panel (LaTeX render, simplified form, derivative, numeric
 * evaluation, solve) from that one Expr, so a parse error surfaces once
 * instead of five separate try/catches each re-parsing the same string.
 * Kept free of any DOM/UI concern so it's directly testable.
 */
import { Symbolic } from "@johnhenry/math";

export interface AnalysisResult {
  ok: boolean;
  error: string | null;
  parsed: string | null;
  latex: string | null;
  simplified: string | null;
  simplifiedLatex: string | null;
  freeVariables: string[];
  derivative: string | null;
  derivativeLatex: string | null;
  evaluated: number | null;
  /** Free variables (besides ones already provided in `values`) still needed before evaluation can run. */
  evaluatedMissing: string[];
  solved: string[] | null;
  solveError: string | null;
}

function emptyResult(): AnalysisResult {
  return {
    ok: false,
    error: null,
    parsed: null,
    latex: null,
    simplified: null,
    simplifiedLatex: null,
    freeVariables: [],
    derivative: null,
    derivativeLatex: null,
    evaluated: null,
    evaluatedMissing: [],
    solved: null,
    solveError: null,
  };
}

export function analyzeExpression(exprText: string, variable: string, values: Record<string, string>): AnalysisResult {
  const result = emptyResult();
  const trimmed = exprText.trim();
  if (!trimmed) {
    result.error = "Enter an expression.";
    return result;
  }

  let expr: ReturnType<typeof Symbolic.parse>;
  try {
    expr = Symbolic.parse(trimmed);
  } catch (e) {
    result.error = e instanceof Error ? e.message : String(e);
    return result;
  }

  result.ok = true;
  result.parsed = Symbolic.toString(expr);
  result.latex = Symbolic.toLatex(expr);
  result.freeVariables = Symbolic.freeVariables(expr);

  try {
    const simplified = Symbolic.simplify(expr);
    result.simplified = Symbolic.toString(simplified);
    result.simplifiedLatex = Symbolic.toLatex(simplified);
  } catch {
    // Best-effort -- a simplification failure doesn't invalidate the rest of the analysis.
  }

  const varName = variable.trim() || "x";
  try {
    const derivative = Symbolic.differentiate(expr, varName);
    result.derivative = Symbolic.toString(derivative);
    result.derivativeLatex = Symbolic.toLatex(derivative);
  } catch {
    // Not differentiable w.r.t. this variable (or at all) -- leave null, not a hard error.
  }

  const env: Record<string, number> = {};
  const missing: string[] = [];
  for (const name of result.freeVariables) {
    const raw = values[name];
    const n = raw === undefined || raw.trim() === "" ? Number.NaN : Number(raw);
    if (Number.isNaN(n)) missing.push(name);
    else env[name] = n;
  }
  result.evaluatedMissing = missing;
  if (missing.length === 0) {
    try {
      result.evaluated = Symbolic.evaluate(expr, env);
    } catch {
      // Leave null (e.g. division by zero at this specific point).
    }
  }

  if (result.freeVariables.includes(varName)) {
    try {
      result.solved = Symbolic.solve(expr, varName).map((e) => Symbolic.toString(e));
    } catch (e) {
      result.solveError = e instanceof Error ? e.message : String(e);
    }
  }

  return result;
}
