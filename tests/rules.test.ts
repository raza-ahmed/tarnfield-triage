import { describe, expect, test } from "vitest";
import guide from "@/guide/v1.json";
import { assess } from "@/lib/rules/assess";
import type { Building, Facts } from "@/lib/rules/facts";
import { checkGuide } from "@/lib/rules/guide-checks";

const goodBuilding: Building = {
  address: "1 Test Street",
  city: "Dayton",
  state: "OH",
  use: "other",
  buildingType: "masonry",
  yearBuilt: 2005,
  wiringUpdated: false,
  roofUpdated: false,
  sprinklers: true,
  value: 5_000_000,
};

const goodFile: Facts = {
  insured: "Test Company",
  business: "printing",
  insuredValue: 5_000_000,
  claims: [],
  startDate: "2027-03-01",
  buildings: [goodBuilding],
};

const withBuilding = (changes: Partial<Building>): Facts => ({
  ...goodFile,
  buildings: [{ ...goodBuilding, ...changes }],
});

const outcome = (facts: Facts, ruleId: string) =>
  checkGuide(facts).find((rule) => rule.ruleId === ruleId)?.outcome;

test("the guide has rules R1 to R6, and a file inside it passes them all", () => {
  expect(guide.rules.map((rule) => rule.id)).toEqual(["R1", "R2", "R3", "R4", "R5", "R6"]);
  expect(checkGuide(goodFile).map((rule) => rule.outcome)).toEqual(Array(6).fill("pass"));
});

describe("R1: industry", () => {
  test.each(guide.accepted.industries)("%s passes", (business) => {
    expect(outcome({ ...goodFile, business }, "R1")).toBe("pass");
  });
  test("an industry that is not on the list is referred", () => {
    expect(outcome({ ...goodFile, business: "not on the list" }, "R1")).toBe("refer");
  });
  test("a missing industry cannot be checked", () => {
    expect(outcome({ ...goodFile, business: null }, "R1")).toBe("cannot_check");
  });
});

describe("R2: building type", () => {
  test.each(guide.accepted.buildingTypes)("%s passes", (buildingType) => {
    expect(outcome(withBuilding({ buildingType }), "R2")).toBe("pass");
  });
  test("wood frame is referred", () => {
    expect(outcome(withBuilding({ buildingType: "wood frame" }), "R2")).toBe("refer");
  });
  test("one unaccepted building among accepted ones is referred", () => {
    const facts = {
      ...goodFile,
      buildings: [goodBuilding, { ...goodBuilding, buildingType: "wood frame" }],
    };
    expect(outcome(facts, "R2")).toBe("refer");
  });
  test("a missing building type cannot be checked", () => {
    expect(outcome(withBuilding({ buildingType: null }), "R2")).toBe("cannot_check");
  });
});

describe("R3: state", () => {
  test.each(Object.keys(guide.accepted.states))("%s passes", (state) => {
    expect(outcome(withBuilding({ state }), "R3")).toBe("pass");
  });
  test("a location in Kentucky is referred", () => {
    expect(outcome(withBuilding({ state: "KY" }), "R3")).toBe("refer");
  });
  test("a missing state cannot be checked", () => {
    expect(outcome(withBuilding({ state: null }), "R3")).toBe("cannot_check");
  });
});

describe("R4: buildings over 40 years old", () => {
  // The start date is in 2027, so 1987 is exactly 40 years.
  const old = { yearBuilt: 1986, wiringUpdated: true, roofUpdated: true };

  test("exactly 40 years old with no updates passes", () => {
    expect(
      outcome(withBuilding({ yearBuilt: 1987, wiringUpdated: false, roofUpdated: false }), "R4"),
    ).toBe("pass");
  });
  test("41 years old with both updates passes", () => {
    expect(outcome(withBuilding(old), "R4")).toBe("pass");
  });
  test.each([
    ["wiring", { ...old, wiringUpdated: false }],
    ["roof", { ...old, roofUpdated: false }],
  ])("41 years old without a %s update is referred", (_name, building) => {
    expect(outcome(withBuilding(building), "R4")).toBe("refer");
  });
  test("a missing year cannot be checked", () => {
    expect(outcome(withBuilding({ yearBuilt: null }), "R4")).toBe("cannot_check");
  });
  test("a missing update matters only when the building is old", () => {
    expect(outcome(withBuilding({ ...old, roofUpdated: null }), "R4")).toBe("cannot_check");
    expect(outcome(withBuilding({ yearBuilt: 2005, roofUpdated: null }), "R4")).toBe("pass");
  });
});

describe("R5: warehouse sprinklers", () => {
  test("a warehouse with sprinklers passes", () => {
    expect(outcome(withBuilding({ use: "warehouse", sprinklers: true }), "R5")).toBe("pass");
  });
  test("a warehouse without sprinklers is referred", () => {
    expect(outcome(withBuilding({ use: "warehouse", sprinklers: false }), "R5")).toBe("refer");
  });
  test("another building without sprinklers passes", () => {
    expect(outcome(withBuilding({ use: "other", sprinklers: false }), "R5")).toBe("pass");
  });
  test("a warehouse with no sprinkler information cannot be checked", () => {
    expect(outcome(withBuilding({ use: "warehouse", sprinklers: null }), "R5")).toBe("cannot_check");
  });
});

describe("R6: claims", () => {
  test("2 claims in 5 years pass", () => {
    expect(outcome({ ...goodFile, claims: ["2023-01-01", "2025-01-01"] }, "R6")).toBe("pass");
  });
  test("3 claims in 5 years are referred", () => {
    expect(
      outcome({ ...goodFile, claims: ["2023-01-01", "2024-01-01", "2025-01-01"] }, "R6"),
    ).toBe("refer");
  });
  test("a claim counts from exactly 5 years before the start date", () => {
    const recent = ["2024-01-01", "2025-01-01"];
    expect(outcome({ ...goodFile, claims: ["2022-03-01", ...recent] }, "R6")).toBe("refer");
    expect(outcome({ ...goodFile, claims: ["2022-02-28", ...recent] }, "R6")).toBe("pass");
  });
  test("a missing claims history cannot be checked", () => {
    expect(outcome({ ...goodFile, claims: null }, "R6")).toBe("cannot_check");
  });
});

describe("results", () => {
  test("complete and inside the guide is ready to quote", () => {
    expect(assess(goodFile).results).toEqual(["ready_to_quote"]);
  });
  test("an exception must be referred", () => {
    expect(assess(withBuilding({ state: "KY" })).results).toEqual(["must_refer"]);
  });
  test.each<[string, Facts]>([
    ["insured", { ...goodFile, insured: null }],
    ["business", { ...goodFile, business: null }],
    ["insured value", { ...goodFile, insuredValue: null }],
    ["claims", { ...goodFile, claims: null }],
    ["start date", { ...goodFile, startDate: null }],
    ["year built", withBuilding({ yearBuilt: null })],
  ])("a missing required field needs information: %s", (_name, facts) => {
    expect(assess(facts).results).toEqual(["needs_information"]);
  });
  test("a file can be both, and an exception never hides what is missing", () => {
    const facts = {
      ...goodFile,
      buildings: [
        { ...goodBuilding, buildingType: "wood frame" },
        { ...goodBuilding, address: "2 Test Street", buildingType: null },
      ],
    };
    expect(assess(facts).results).toEqual(["must_refer", "needs_information"]);
    expect(assess(facts).gaps).toContain("Building type for 2 Test Street, Dayton");
  });
  test("the same facts always give the same result", () => {
    expect(assess(goodFile)).toEqual(assess(structuredClone(goodFile)));
  });
});
