import katex from "katex";
import "katex/dist/katex.min.css";
import { analyzeExpression, type AnalysisResult } from "./repl-engine.ts";
import { DEFAULT_STATE, decodeReplState, encodeReplState, type ReplState } from "./state.ts";

interface Preset {
  label: string;
  expr: string;
  variable: string;
}

const PRESETS: Preset[] = [
  { label: "Power rule", expr: "x^3", variable: "x" },
  { label: "Trig identity", expr: "sin(x)^2 + cos(x)^2", variable: "x" },
  { label: "Simplify (a*b + b*a)", expr: "a*b + b*a", variable: "a" },
  { label: "Solve a quadratic", expr: "x^2 - 5*x + 6", variable: "x" },
  { label: "Piecewise derivative", expr: "piecewise(x<0, x^2, x^3)", variable: "x" },
  { label: "Euler's identity building block", expr: "sqrt(2)", variable: "x" },
];

const exprInput = document.getElementById("expr-input") as HTMLInputElement;
const variableInput = document.getElementById("variable-input") as HTMLInputElement;
const presetsEl = document.getElementById("presets") as HTMLElement;
const errorEl = document.getElementById("error") as HTMLElement;
const resultsEl = document.getElementById("results") as HTMLElement;
const shareButton = document.getElementById("share-button") as HTMLButtonElement;
const shareStatus = document.getElementById("share-status") as HTMLElement;

let values: Record<string, string> = {};

function renderPresets(): void {
  for (const preset of PRESETS) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = preset.label;
    button.addEventListener("click", () => {
      exprInput.value = preset.expr;
      variableInput.value = preset.variable;
      values = {};
      update();
    });
    presetsEl.appendChild(button);
  }
}

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, { throwOnError: false, displayMode: true });
  } catch {
    return "";
  }
}

function panel(title: string, bodyHtml: string): string {
  return `<div class="panel"><h2>${title}</h2>${bodyHtml}</div>`;
}

function renderValuesRow(freeVariables: string[], missing: string[]): void {
  if (freeVariables.length === 0) return;
  const row = document.createElement("div");
  row.className = "values-row";
  for (const name of freeVariables) {
    const label = document.createElement("label");
    label.textContent = `${name} =`;
    const input = document.createElement("input");
    input.type = "text";
    input.value = values[name] ?? "";
    input.placeholder = missing.includes(name) ? "?" : "";
    input.addEventListener("input", () => {
      values[name] = input.value;
      update();
    });
    label.appendChild(input);
    row.appendChild(label);
  }
  resultsEl.appendChild(row);
}

function renderResults(result: AnalysisResult): void {
  resultsEl.innerHTML = "";
  if (!result.ok) return;

  resultsEl.insertAdjacentHTML(
    "beforeend",
    panel("Parsed", `<p class="plain">${escapeHtml(result.parsed!)}</p>${renderLatex(result.latex!)}`),
  );

  if (result.simplified && result.simplified !== result.parsed) {
    resultsEl.insertAdjacentHTML(
      "beforeend",
      panel("Simplified", `<p class="plain">${escapeHtml(result.simplified)}</p>${renderLatex(result.simplifiedLatex!)}`),
    );
  }

  if (result.derivative !== null) {
    const wrt = variableInput.value.trim() || "x";
    resultsEl.insertAdjacentHTML(
      "beforeend",
      panel(`d/d${escapeHtml(wrt)}`, `<p class="plain">${escapeHtml(result.derivative)}</p>${renderLatex(result.derivativeLatex!)}`),
    );
  }

  if (result.freeVariables.length === 0) {
    if (result.evaluated !== null) {
      resultsEl.insertAdjacentHTML("beforeend", panel("Evaluates to", `<p class="plain">${result.evaluated}</p>`));
    }
  } else {
    const body =
      result.evaluated !== null
        ? `<p class="plain">${result.evaluated}</p>`
        : `<p class="note">Provide a value for every variable to evaluate.</p>`;
    resultsEl.insertAdjacentHTML("beforeend", panel("Evaluate", body));
    renderValuesRow(result.freeVariables, result.evaluatedMissing);
  }

  const wrt = variableInput.value.trim() || "x";
  if (result.solved !== null) {
    const body =
      result.solved.length > 0
        ? `<p class="plain">${wrt} = ${result.solved.map(escapeHtml).join(", ")}</p>`
        : `<p class="note">No real solutions found.</p>`;
    resultsEl.insertAdjacentHTML("beforeend", panel(`Solve for ${escapeHtml(wrt)}`, body));
  } else if (result.solveError) {
    resultsEl.insertAdjacentHTML("beforeend", panel(`Solve for ${escapeHtml(wrt)}`, `<p class="note">${escapeHtml(result.solveError)}</p>`));
  }
}

function escapeHtml(s: string): string {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function currentState(): ReplState {
  return { expr: exprInput.value, variable: variableInput.value, values };
}

function update(): void {
  const result = analyzeExpression(exprInput.value, variableInput.value, values);
  if (!result.ok) {
    errorEl.textContent = result.error;
    errorEl.hidden = false;
    resultsEl.innerHTML = "";
  } else {
    errorEl.hidden = true;
    // Drop stale values for variables that are no longer free in the expression.
    const stillFree = new Set(result.freeVariables);
    for (const key of Object.keys(values)) if (!stillFree.has(key)) delete values[key];
    renderResults(result);
  }
  window.history.replaceState(null, "", `#${encodeReplState(currentState())}`);
}

function init(): void {
  const decoded = window.location.hash ? decodeReplState(window.location.hash.slice(1)) : null;
  const initial = decoded ?? DEFAULT_STATE;
  exprInput.value = initial.expr;
  variableInput.value = initial.variable;
  values = { ...initial.values };

  renderPresets();
  exprInput.addEventListener("input", update);
  variableInput.addEventListener("input", update);
  shareButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      shareStatus.textContent = "Copied!";
    } catch {
      shareStatus.textContent = window.location.href;
    }
    setTimeout(() => {
      shareStatus.textContent = "";
    }, 2500);
  });

  update();
}

init();
