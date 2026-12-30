// The facts the rules work on. null always means "not found in the documents".

export type Building = {
  address: string | null;
  city: string | null;
  /** Two-letter code, such as OH. */
  state: string | null;
  use: "warehouse" | "other" | null;
  buildingType: string | null;
  yearBuilt: number | null;
  wiringUpdated: boolean | null;
  roofUpdated: boolean | null;
  sprinklers: boolean | null;
  /** Insured value in whole US dollars. */
  value: number | null;
};

export type Facts = {
  insured: string | null;
  /** An industry from the guide, or "not on the list". */
  business: string | null;
  /** The total the broker states, in whole US dollars. */
  insuredValue: number | null;
  /** The date of each claim (YYYY-MM-DD). An empty list means no claims. */
  claims: string[] | null;
  /** YYYY-MM-DD */
  startDate: string | null;
  buildings: Building[];
};

export function buildingName(facts: Facts, index: number) {
  const { address, city } = facts.buildings[index];
  return [address, city].filter(Boolean).join(", ") || `building ${index + 1}`;
}

export function dollars(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

export type FactValue = {
  field: string;
  /** 1 for the first building. Empty for facts about the whole file. */
  building?: number | null;
  value: unknown;
};

/** Turns a list of single values into the facts the rules use. */
export function toFacts(values: FactValue[]): Facts {
  const facts: Facts = {
    insured: null,
    business: null,
    insuredValue: null,
    claims: null,
    startDate: null,
    buildings: [],
  };
  for (const { field, building, value } of values) {
    if (building) {
      facts.buildings[building - 1] ??= emptyBuilding();
      Object.assign(facts.buildings[building - 1], { [field]: value });
    } else {
      Object.assign(facts, { [field]: value });
    }
  }
  return facts;
}

function emptyBuilding(): Building {
  return {
    address: null,
    city: null,
    state: null,
    use: null,
    buildingType: null,
    yearBuilt: null,
    wiringUpdated: null,
    roofUpdated: null,
    sprinklers: null,
    value: null,
  };
}
