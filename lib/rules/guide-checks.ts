import guide from "@/guide/v1.json";
import { type Building, buildingName, type Facts } from "./facts";

export type RuleResult = {
  ruleId: string;
  wording: string;
  outcome: "pass" | "refer" | "cannot_check";
  reason: string;
  /** Facts this rule needed and did not have. */
  missing: string[];
};

type Finding = { problem?: string; missing?: string[] };

/** One check for each rule in the guide. */
const checks: Record<string, (facts: Facts) => Finding[]> = {
  R1: ({ business }) => {
    if (business === null) return [{ missing: ["Business"] }];
    if (guide.accepted.industries.includes(business)) return [];
    return [{ problem: "The business is not on the accepted industry list" }];
  },

  R2: (facts) =>
    eachBuilding(facts, ({ buildingType }, name) => {
      if (buildingType === null) return { missing: [`Building type for ${name}`] };
      if (guide.accepted.buildingTypes.includes(buildingType)) return {};
      return { problem: `${name} is ${buildingType}, which is not accepted` };
    }),

  R3: (facts) =>
    eachBuilding(facts, ({ state }, name) => {
      if (state === null) return { missing: [`State for ${name}`] };
      if (state in guide.accepted.states) return {};
      return { problem: `${name} is in ${state}, outside the accepted states` };
    }),

  R4: (facts) =>
    eachBuilding(facts, (building, name) => {
      const { yearBuilt, wiringUpdated, roofUpdated } = building;
      if (yearBuilt === null) return { missing: [`Year built for ${name}`] };
      if (facts.startDate === null) return { missing: ["Start date"] };

      const age = Number(facts.startDate.slice(0, 4)) - yearBuilt;
      if (age <= guide.limits.buildingAgeYears) return {};

      const notUpdated = [
        wiringUpdated === false && "wiring",
        roofUpdated === false && "roof",
      ].filter(Boolean);
      if (notUpdated.length > 0) {
        return {
          problem: `${name} is ${age} years old and has no update to its ${notUpdated.join(" or ")}`,
        };
      }

      const missing = [];
      if (wiringUpdated === null) missing.push(`Wiring update for ${name}`);
      if (roofUpdated === null) missing.push(`Roof update for ${name}`);
      return { missing };
    }),

  R5: (facts) =>
    eachBuilding(facts, ({ use, sprinklers }, name) => {
      if (use === "other" || sprinklers === true) return {};
      if (use === null) return { missing: [`Use of ${name}`] };
      if (sprinklers === null) return { missing: [`Sprinklers for ${name}`] };
      return { problem: `${name} is a warehouse with no sprinklers` };
    }),

  R6: ({ claims, startDate }) => {
    if (claims === null) return [{ missing: ["Claims history"] }];
    if (startDate === null) return [{ missing: ["Start date"] }];

    const { claimsCount, claimsYears } = guide.limits;
    const from = `${Number(startDate.slice(0, 4)) - claimsYears}${startDate.slice(4)}`;
    const recent = claims.filter((date) => date >= from);
    if (recent.length < claimsCount) return [];
    return [
      { problem: `${recent.length} claims in the ${claimsYears} years before the start date` },
    ];
  },
};

function eachBuilding(
  facts: Facts,
  check: (building: Building, name: string) => Finding,
): Finding[] {
  if (facts.buildings.length === 0) return [{ missing: ["Locations"] }];
  return facts.buildings.map((building, i) =>
    check(building, buildingName(facts, i)),
  );
}

/** Runs every rule in the guide. The same facts always give the same results. */
export function checkGuide(facts: Facts): RuleResult[] {
  return guide.rules.map(({ id, wording }) => {
    const findings = checks[id](facts);
    const problems = findings.flatMap((f) => f.problem ?? []);
    const missing = [...new Set(findings.flatMap((f) => f.missing ?? []))];

    if (problems.length > 0) {
      return { ruleId: id, wording, outcome: "refer", reason: problems.join(". "), missing };
    }
    if (missing.length > 0) {
      return { ruleId: id, wording, outcome: "cannot_check", reason: `Missing: ${missing.join(", ")}`, missing };
    }
    return { ruleId: id, wording, outcome: "pass", reason: "Inside the guide", missing };
  });
}
