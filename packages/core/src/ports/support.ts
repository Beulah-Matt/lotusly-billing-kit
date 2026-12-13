/** Time, randomness, encryption and telemetry enter the core only through these ports. */

export interface Clock {
  now(): Date;
}

export interface Crypto {
  randomId(): string;
  encrypt(plaintext: string): Promise<string>;
  decrypt(ciphertext: string): Promise<string>;
  timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean;
}

export interface Telemetry {
  event(
    name: string,
    attributes?: Readonly<Record<string, string | number | boolean>>,
  ): void;
  error(
    error: unknown,
    attributes?: Readonly<Record<string, string | number | boolean>>,
  ): void;
}
