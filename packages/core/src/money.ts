declare const minorUnits: unique symbol;

/** An integer count of the currency's smallest unit (cents, KES cents). Build it with `money()`. */
export type MinorUnits = number & { readonly [minorUnits]: true };

export interface Money {
  readonly amount: MinorUnits;
  readonly currency: string;
}

/** The only way to build a Money from a plain number. Rejects floats at runtime. */
export function money(amount: number, currency: string): Money {
  if (!Number.isSafeInteger(amount)) {
    throw new RangeError(
      `Money amount must be an integer in minor units, got ${amount}`,
    );
  }
  if (currency === "") throw new RangeError("Money currency is required");
  return { amount: amount as MinorUnits, currency };
}
