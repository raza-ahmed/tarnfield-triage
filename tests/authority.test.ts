import { describe, expect, test } from "vitest";
import { getAuthority, roleForValue } from "@/lib/rules/authority";
import type { Building, Facts } from "@/lib/rules/facts";
import { compareInsuredValue } from "@/lib/rules/insured-value";

describe("who decides", () => {
  test.each([
    [10_000_000, "underwriter"],
    [10_000_001, "senior_underwriter"],
    [50_000_000, "senior_underwriter"],
    [50_000_001, "chief_underwriting_officer"],
  ])("$%i goes to the %s", (value, role) => {
    expect(roleForValue(value)).toBe(role);
  });
});

describe("what they can do", () => {
  const locked = (file: Parameters<typeof getAuthority>[0]) =>
    Object.keys(getAuthority(file).locked).sort();

  test("inside the guide, everything is allowed", () => {
    expect(locked({ insuredValue: 8_000_000, hasException: false })).toEqual([]);
  });

  test.each([
    [8_000_000, "underwriter", "senior_underwriter"],
    [30_000_000, "senior_underwriter", "chief_underwriting_officer"],
  ])("with an exception at $%i, the %s can only refer to the %s", (insuredValue, role, refersTo) => {
    const file = { insuredValue, hasException: true };
    expect(getAuthority(file)).toMatchObject({ role, refersTo });
    expect(locked(file)).toEqual(["decline", "quote"]);
  });

  test("the person receiving a referral can quote or decline, not refer again", () => {
    const file = {
      insuredValue: 8_000_000,
      hasException: true,
      referredTo: "senior_underwriter" as const,
    };
    expect(getAuthority(file).role).toBe("senior_underwriter");
    expect(locked(file)).toEqual(["refer"]);
  });

  test("the Chief Underwriting Officer decides over $50M, even with an exception", () => {
    const file = { insuredValue: 60_000_000, hasException: true };
    expect(getAuthority(file).role).toBe("chief_underwriting_officer");
    expect(locked(file)).toEqual(["refer"]);
  });

  test("if the value goes up after a referral, the higher role takes over", () => {
    expect(
      getAuthority({
        insuredValue: 60_000_000,
        hasException: true,
        referredTo: "senior_underwriter",
      }).role,
    ).toBe("chief_underwriting_officer");
  });
});

describe("insured value", () => {
  const file = (stated: number | null, values: (number | null)[]) =>
    ({
      insuredValue: stated,
      buildings: values.map((value) => ({ value }) as Building),
    }) as Facts;

  test("matching figures are not a conflict", () => {
    expect(compareInsuredValue(file(8_200_000, [4_300_000, 3_900_000]))).toEqual({
      stated: 8_200_000,
      scheduleTotal: 8_200_000,
      conflict: false,
      forAuthority: 8_200_000,
    });
  });
  test("one dollar of difference is a conflict, and the higher figure is used", () => {
    expect(compareInsuredValue(file(10_000_000, [10_000_001]))).toMatchObject({
      conflict: true,
      forAuthority: 10_000_001,
    });
    expect(compareInsuredValue(file(10_000_001, [10_000_000]))).toMatchObject({
      conflict: true,
      forAuthority: 10_000_001,
    });
  });
  test("once a person resolves it, their figure is used", () => {
    expect(compareInsuredValue(file(9_600_000, [10_400_000]), 9_600_000)).toMatchObject({
      conflict: false,
      forAuthority: 9_600_000,
    });
  });
  test("a location with no value gives no total, but the known ones still count", () => {
    expect(compareInsuredValue(file(9_000_000, [12_000_000, null]))).toMatchObject({
      scheduleTotal: null,
      conflict: false,
      forAuthority: 12_000_000,
    });
  });
});
