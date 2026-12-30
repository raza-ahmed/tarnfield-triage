import { type Authority, getAuthority } from "./authority";
import { buildingName, dollars, type Facts } from "./facts";
import { checkGuide, type RuleResult } from "./guide-checks";
import { compareInsuredValue, type InsuredValue } from "./insured-value";

export type Result = "ready_to_quote" | "must_refer" | "needs_information";

export type Assessment = {
  /** One result, or both "must_refer" and "needs_information". */
  results: Result[];
  rules: RuleResult[];
  /** Everything missing or in conflict, in plain words. */
  gaps: string[];
  insuredValue: InsuredValue;
  /** Empty when no insured value is known at all. */
  authority: Authority | null;
};

/** Turns the facts of one file into its results. No AI is involved. */
export function assess(
  facts: Facts,
  resolvedValue: number | null = null,
): Assessment {
  const rules = checkGuide(facts);
  const insuredValue = compareInsuredValue(facts, resolvedValue);
  const hasException = rules.some((rule) => rule.outcome === "refer");

  const gaps = [
    ...new Set([
      ...missingRequiredFields(facts),
      ...rules.flatMap((rule) => rule.missing),
    ]),
  ];
  if (insuredValue.conflict) {
    gaps.push(
      `Insured value: the broker states ${dollars(insuredValue.stated!)}, but the locations add up to ${dollars(insuredValue.scheduleTotal!)}`,
    );
  }

  const results: Result[] = [];
  if (hasException) results.push("must_refer");
  if (gaps.length > 0) results.push("needs_information");
  if (results.length === 0) results.push("ready_to_quote");

  return {
    results,
    rules,
    gaps,
    insuredValue,
    authority:
      insuredValue.forAuthority === null
        ? null
        : getAuthority({ insuredValue: insuredValue.forAuthority, hasException }),
  };
}

/** The six fields the policy system needs (PLAN.md section 6). */
function missingRequiredFields(facts: Facts) {
  const missing: string[] = [];
  if (facts.insured === null) missing.push("Insured name");
  if (facts.business === null) missing.push("Business");
  if (facts.insuredValue === null) missing.push("Insured value");
  if (facts.claims === null) missing.push("Claims history");
  if (facts.startDate === null) missing.push("Start date");
  if (facts.buildings.length === 0) missing.push("Locations");
  facts.buildings.forEach((building, i) => {
    const name = buildingName(facts, i);
    if (building.yearBuilt === null) missing.push(`Year built for ${name}`);
    if (building.value === null) missing.push(`Insured value for ${name}`);
  });
  return missing;
}
