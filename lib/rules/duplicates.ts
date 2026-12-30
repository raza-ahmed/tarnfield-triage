export type Identity = { insured: string | null; addresses: string[] };

const companyEndings = /\b(llc|inc|incorporated|co|company|corp|corporation|ltd|limited)\b/g;

const streetWords: Record<string, string> = {
  street: "st",
  avenue: "ave",
  road: "rd",
  lane: "ln",
  drive: "dr",
  boulevard: "blvd",
  court: "ct",
  parkway: "pkwy",
  highway: "hwy",
};

/**
 * A possible duplicate has the same insured name and shares an address.
 * "Delmar Print Works LLC" matches "Delmar Print Works", and "Ave." matches
 * "Avenue".
 */
export function isPossibleDuplicate(a: Identity, b: Identity) {
  if (!a.insured || !b.insured) return false;
  if (cleanName(a.insured) !== cleanName(b.insured)) return false;
  const addresses = new Set(b.addresses.map(cleanAddress));
  return a.addresses.some((address) => addresses.has(cleanAddress(address)));
}

function cleanName(name: string) {
  return squash(words(name).replace(companyEndings, " "));
}

function cleanAddress(address: string) {
  return words(address)
    .split(" ")
    .map((word) => streetWords[word] ?? word)
    .join(" ");
}

function words(text: string) {
  return squash(text.toLowerCase().replace(/[^a-z0-9]+/g, " "));
}

function squash(text: string) {
  return text.replace(/\s+/g, " ").trim();
}
