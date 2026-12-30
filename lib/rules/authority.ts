// Authority limits confirmed by the client (PLAN.md section 3).
export const UNDERWRITER_LIMIT = 10_000_000;
export const SENIOR_UNDERWRITER_LIMIT = 50_000_000;

const ladder = [
  "underwriter",
  "senior_underwriter",
  "chief_underwriting_officer",
] as const;

export type DecidingRole = (typeof ladder)[number];
export type Action = "quote" | "decline" | "refer";

export const roleNames: Record<DecidingRole, string> = {
  underwriter: "underwriter",
  senior_underwriter: "senior underwriter",
  chief_underwriting_officer: "Chief Underwriting Officer",
};

export type Authority = {
  /** The only role that can act on the file now. */
  role: DecidingRole;
  /** Who receives the file if it is referred. */
  refersTo: DecidingRole | null;
  /** Why an action is locked. An action that is not here is allowed. */
  locked: Partial<Record<Action, string>>;
};

export function roleForValue(insuredValue: number): DecidingRole {
  if (insuredValue <= UNDERWRITER_LIMIT) return "underwriter";
  if (insuredValue <= SENIOR_UNDERWRITER_LIMIT) return "senior_underwriter";
  return "chief_underwriting_officer";
}

/** Who can act on a file, and what they can do (PLAN.md section 5). */
export function getAuthority(file: {
  insuredValue: number;
  hasException: boolean;
  /** The role the file was referred to, if someone has referred it. */
  referredTo?: DecidingRole | null;
}): Authority {
  const roleByValue = roleForValue(file.insuredValue);

  if (file.referredTo) {
    // If the value has gone up since the referral, the higher role takes over.
    const role = higher(file.referredTo, roleByValue);
    return {
      role,
      refersTo: null,
      locked: { refer: "This file has already been referred. Quote or decline it." },
    };
  }

  const refersTo = ladder[ladder.indexOf(roleByValue) + 1] ?? null;

  if (refersTo === null) {
    return {
      role: roleByValue,
      refersTo,
      locked: { refer: `Nobody is above the ${roleNames[roleByValue]}.` },
    };
  }
  if (file.hasException) {
    const reason = `This file has a guide exception, so it must be referred to the ${roleNames[refersTo]}.`;
    return {
      role: roleByValue,
      refersTo,
      locked: { quote: reason, decline: reason },
    };
  }
  return { role: roleByValue, refersTo, locked: {} };
}

function higher(a: DecidingRole, b: DecidingRole) {
  return ladder.indexOf(a) >= ladder.indexOf(b) ? a : b;
}
