import { expect, test } from "vitest";
import { isPossibleDuplicate } from "@/lib/rules/duplicates";

const delmar = {
  insured: "Delmar Print Works",
  addresses: ["418 Hollis Avenue", "77 Quarry Lane"],
};

test("company endings and street abbreviations are ignored", () => {
  expect(
    isPossibleDuplicate(delmar, {
      insured: "DELMAR PRINT WORKS, LLC",
      addresses: ["418 Hollis Ave."],
    }),
  ).toBe(true);
});

test("the same name at a different address is not a duplicate", () => {
  expect(
    isPossibleDuplicate(delmar, { insured: "Delmar Print Works", addresses: ["9 Other Road"] }),
  ).toBe(false);
});

test("a different name at the same address is not a duplicate", () => {
  expect(
    isPossibleDuplicate(delmar, { insured: "Hollis Cafe", addresses: ["418 Hollis Avenue"] }),
  ).toBe(false);
});

test("a missing name is never a match", () => {
  expect(isPossibleDuplicate({ insured: null, addresses: [] }, delmar)).toBe(false);
});
