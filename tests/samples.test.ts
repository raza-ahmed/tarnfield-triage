import { readdirSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { readDocument } from "@/lib/documents/read";
import { assess } from "@/lib/rules/assess";
import { isPossibleDuplicate } from "@/lib/rules/duplicates";
import { toFacts } from "@/lib/rules/facts";
import expected from "@/samples/expected.json";

// Checks expected.json against the real files, and the rules against
// expected.json. The agents are scored against the same file in Stage 3.

type Value = {
  field: string;
  building?: number;
  value: unknown;
  document?: string;
  page?: number;
  cell?: string;
  snippet?: string;
};

const oneLine = (text: string) => text.replace(/\s+/g, " ");

test("there is an expected result for every sample", () => {
  const folders = readdirSync("samples", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  expect(expected.map((sample) => sample.folder)).toEqual(folders.sort());
});

describe.each(expected)("$folder", ({ folder, expected: want, values }) => {
  const facts = toFacts(values);

  test("every value is in the document, at the place given", async () => {
    for (const { field, value, document, page, cell, snippet } of values as Value[]) {
      if (value === null) {
        expect(document, `${field} is missing, so it has no source`).toBeUndefined();
        continue;
      }
      const sources = await readDocument(`samples/${folder}/${document}`);
      const source = sources.find((s) =>
        "page" in s ? s.page === page : s.cell === cell,
      );
      expect(source, `${field}: ${document} ${page ?? cell}`).toBeDefined();
      if (cell) expect(source!.text).toBe(snippet);
      else expect(oneLine(source!.text)).toContain(snippet);
    }
  });

  test("every name, amount and date matches its own snippet", () => {
    for (const { field, value, snippet = "" } of values as Value[]) {
      if (typeof value === "number") {
        expect(snippet.replace(/\D/g, "")).toBe(String(value));
      } else if (field === "startDate") {
        expect(toIsoDate(snippet)).toBe(value);
      } else if (Array.isArray(value) && value.length > 0) {
        expect([toIsoDate(snippet)]).toEqual(value);
      } else if (["insured", "address", "city"].includes(field) && value) {
        expect(snippet).toContain(value);
      }
    }
  });

  test("the rules give the expected result", () => {
    const got = assess(facts);
    const mustRefer = got.results.includes("must_refer");
    expect({
      results: got.results,
      rulesReferred: got.rules.filter((r) => r.outcome === "refer").map((r) => r.ruleId),
      gaps: got.gaps,
      insuredValueForAuthority: got.insuredValue.forAuthority,
      role: got.authority?.role,
      mustReferTo: mustRefer ? got.authority?.refersTo : null,
      possibleDuplicateOf: earlierDuplicate(folder),
    }).toEqual(want);
  });
});

/** Looks for a match among the samples that arrived before this one. */
function earlierDuplicate(folder: string) {
  const identities = expected.map((sample) => {
    const facts = toFacts(sample.values);
    return {
      folder: sample.folder,
      insured: facts.insured,
      addresses: facts.buildings.flatMap((b) => b.address ?? []),
    };
  });
  const index = identities.findIndex((identity) => identity.folder === folder);
  return (
    identities
      .slice(0, index)
      .find((earlier) => isPossibleDuplicate(earlier, identities[index]))?.folder ?? null
  );
}

function toIsoDate(text: string) {
  if (/^\d{4}-/.test(text)) return text;
  return new Date(`${text} UTC`).toISOString().slice(0, 10);
}
