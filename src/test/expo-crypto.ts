/** Stand-in for expo-crypto when the model code runs under Vitest in Node. */
export const randomUUID = (): string => globalThis.crypto.randomUUID();
