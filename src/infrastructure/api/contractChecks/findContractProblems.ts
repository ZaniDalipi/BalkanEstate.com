/**
 * Walks a response and lists every value that breaks a contract rule. Pure: no
 * console, no network, so it is unit-tested on its own.
 */
import { CONTRACT_RULES, type FieldRule, type RecordRule } from './contractRules';

export interface ContractProblem {
  /** "listing", "article", … */
  kind: string;
  /** The field as the rule names it ("status", "images[].tag"). */
  field: string;
  value: string;
  /** The contract list or pattern the value should come from. */
  expected: string;
}

/** A big response is checked up to this many objects, so a page never stalls in development. */
export const MAX_OBJECTS = 5000;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The values at a rule's path: `a.b` goes into an object, `a[]` into each item of an array. */
function valuesAt(record: unknown, path: string): unknown[] {
  let current: unknown[] = [record];
  for (const part of path.split('.')) {
    const each = part.endsWith('[]');
    const key = each ? part.slice(0, -2) : part;
    const next: unknown[] = [];
    for (const item of current) {
      if (!isObject(item)) continue;
      const value = item[key];
      if (each && Array.isArray(value)) next.push(...value);
      else if (!each) next.push(value);
    }
    current = next;
  }
  // Absent and null fields are allowed (the contracts make them optional).
  return current.filter((value) => value !== undefined && value !== null && value !== '');
}

const breaks = (rule: FieldRule, value: unknown): boolean =>
  typeof value !== 'string' || ('oneOf' in rule ? !rule.oneOf.includes(value) : !rule.matches.test(value));

function checkRecord(record: Record<string, unknown>, rule: RecordRule, out: ContractProblem[]) {
  for (const field of rule.fields) {
    for (const value of valuesAt(record, field.path)) {
      if (breaks(field, value)) out.push({ kind: rule.kind, field: field.path, value: String(value), expected: field.list });
    }
  }
}

export function findContractProblems(data: unknown, rules: RecordRule[] = CONTRACT_RULES): ContractProblem[] {
  const problems: ContractProblem[] = [];
  const stack: unknown[] = [data];
  let seen = 0;
  while (stack.length > 0 && seen < MAX_OBJECTS) {
    const node = stack.pop();
    if (Array.isArray(node)) {
      for (let i = node.length - 1; i >= 0; i -= 1) stack.push(node[i]);
      continue;
    }
    if (!isObject(node)) continue;
    seen += 1;
    // The first rule that recognises the object decides what it is.
    const rule = rules.find((r) => r.is(node));
    if (rule) checkRecord(node, rule, problems);
    for (const value of Object.values(node)) if (typeof value === 'object' && value !== null) stack.push(value);
  }
  return problems;
}
