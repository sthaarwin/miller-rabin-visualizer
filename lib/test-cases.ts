// Pre-defined test cases. Large values are built from Mersenne primes
// (guaranteed prime) and their products (guaranteed composite) so the
// visualizer always produces a correct, illustrative result — even at
// RSA-scale bit lengths where a deterministic check is infeasible in a browser.

export interface TestCase {
  id: string
  label: string
  description: string
  value: bigint
  kind: "prime" | "composite"
}

const M = (p: bigint) => 2n ** p - 1n

export const TEST_CASES: TestCase[] = [
  {
    id: "small-prime",
    label: "Small prime · 97",
    description: "A tiny prime — easy to verify by hand.",
    value: 97n,
    kind: "prime",
  },
  {
    id: "carmichael",
    label: "Carmichael · 561",
    description:
      "Composite (3·11·17) that fools naive Fermat tests. Great for watching a witness appear.",
    value: 561n,
    kind: "composite",
  },
  {
    id: "mersenne-127",
    label: "Mersenne M127 · 127-bit",
    description: "2¹²⁷ − 1, a classic Mersenne prime.",
    value: M(127n),
    kind: "prime",
  },
  {
    id: "mersenne-521",
    label: "Mersenne M521 · 521-bit",
    description: "2⁵²¹ − 1. Comparable in size to an RSA prime factor.",
    value: M(521n),
    kind: "prime",
  },
  {
    id: "rsa-1024",
    label: "RSA-scale modulus · ~1024-bit",
    description:
      "Product of two large primes (M521 · M607). Represents an RSA modulus — always composite.",
    value: M(521n) * M(607n),
    kind: "composite",
  },
  {
    id: "mersenne-2203",
    label: "Mersenne M2203 · ~2048-bit",
    description: "2²²⁰³ − 1, a very large prime near RSA-2048 scale.",
    value: M(2203n),
    kind: "prime",
  },
]

export function bitLength(value: bigint): number {
  if (value <= 0n) return 0
  return value.toString(2).length
}
