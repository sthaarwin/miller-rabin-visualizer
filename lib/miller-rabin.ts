// Core Miller-Rabin primality test implemented with native BigInt so we never
// lose precision on very large (RSA-sized) integers.

export type StepKind =
  | "decompose"
  | "base"
  | "modexp"
  | "square"
  | "round-pass"
  | "verdict"

export interface TraceStep {
  id: number
  round: number // 0 for setup steps
  kind: StepKind
  title: string
  detail: string
  value?: string
  status: "info" | "pass" | "fail"
}

export interface TestResult {
  n: bigint
  isProbablePrime: boolean
  s: number
  d: bigint
  rounds: number
  steps: TraceStep[]
  roundTimes: number[] // wall-clock ms per executed round
  witnessBase?: bigint
  trivial?: boolean
}

/** Modular exponentiation: base^exp mod m using fast squaring. */
export function modPow(base: bigint, exp: bigint, m: bigint): bigint {
  if (m === 1n) return 0n
  let result = 1n
  base %= m
  while (exp > 0n) {
    if (exp & 1n) result = (result * base) % m
    exp >>= 1n
    base = (base * base) % m
  }
  return result
}

/** Write value as 2^s * d with d odd. */
export function decompose(value: bigint): { s: number; d: bigint } {
  let d = value
  let s = 0
  while (d > 0n && (d & 1n) === 0n) {
    d >>= 1n
    s++
  }
  return { s, d }
}

function randomBits(bits: number): bigint {
  const bytes = Math.ceil(bits / 8)
  const arr = new Uint8Array(bytes)
  crypto.getRandomValues(arr)
  let r = 0n
  for (const b of arr) r = (r << 8n) | BigInt(b)
  const excess = BigInt(bytes * 8 - bits)
  return r >> excess
}

/** Uniform random base in the inclusive range [2, n - 2]. */
export function randomBase(n: bigint): bigint {
  const range = n - 3n // maps to 0..n-4, then shifted by +2 -> 2..n-2
  if (range <= 0n) return 2n
  const bits = range.toString(2).length
  let r: bigint
  do {
    r = randomBits(bits)
  } while (r > range)
  return r + 2n
}

/** Abbreviate huge numbers for display without losing the head/tail digits. */
export function truncateNumber(value: bigint, head = 12, tail = 8): string {
  const s = value.toString()
  if (s.length <= head + tail + 3) return s
  return `${s.slice(0, head)}…${s.slice(-tail)} (${s.length} digits)`
}

/**
 * Run the Miller-Rabin test for `rounds` witnesses and record a full trace so
 * the UI can step through every state transition.
 */
export function runMillerRabin(n: bigint, rounds: number): TestResult {
  const steps: TraceStep[] = []
  let id = 0
  const push = (step: Omit<TraceStep, "id">) => {
    steps.push({ id: id++, ...step })
  }

  // Trivial / edge cases handled up front.
  if (n < 2n) {
    push({
      round: 0,
      kind: "verdict",
      title: "Out of range",
      detail: `${n} is less than 2, so it is not prime by definition.`,
      status: "fail",
    })
    return { n, isProbablePrime: false, s: 0, d: 0n, rounds: 0, steps, roundTimes: [], trivial: true }
  }
  if (n === 2n || n === 3n) {
    push({
      round: 0,
      kind: "verdict",
      title: "Small prime",
      detail: `${n} is a known small prime — no witnesses required.`,
      status: "pass",
    })
    return { n, isProbablePrime: true, s: 0, d: 0n, rounds: 0, steps, roundTimes: [], trivial: true }
  }
  if ((n & 1n) === 0n) {
    push({
      round: 0,
      kind: "verdict",
      title: "Even number",
      detail: `${n} is even and greater than 2, so it is composite.`,
      status: "fail",
    })
    return { n, isProbablePrime: false, s: 0, d: 0n, rounds: 0, steps, roundTimes: [], trivial: true }
  }

  // Step 1: factor n - 1 = 2^s * d.
  const { s, d } = decompose(n - 1n)
  push({
    round: 0,
    kind: "decompose",
    title: "Factor n − 1 = 2ˢ · d",
    detail: `Repeatedly divide n − 1 by 2 until the quotient is odd. Found s = ${s}, d = ${truncateNumber(
      d,
    )}.`,
    value: `s = ${s}`,
    status: "info",
  })

  let composite = false
  let witnessBase: bigint | undefined

  const roundTimes: number[] = []

  // Warm-up several full rounds to prime JIT and CPU caches so
  // per-round times are stable from the first measured round.
  for (let w = 0; w < 10; w++) {
    const wa = randomBase(n)
    let wx = modPow(wa, d, n)
    for (let r = 1; r < s; r++) wx = (wx * wx) % n
  }

  for (let round = 1; round <= rounds && !composite; round++) {
    const roundStart = performance.now()
    const a = randomBase(n)
    push({
      round,
      kind: "base",
      title: `Round ${round}: pick base a`,
      detail: `Choose a random witness a in [2, n − 2]. a = ${truncateNumber(a)}.`,
      value: `a = ${truncateNumber(a, 8, 6)}`,
      status: "info",
    })

    let x = modPow(a, d, n)
    push({
      round,
      kind: "modexp",
      title: `Round ${round}: compute x = aᵈ mod n`,
      detail: `Modular exponentiation gives x = ${truncateNumber(x)}.`,
      value: `x = ${truncateNumber(x, 8, 6)}`,
      status: "info",
    })

    if (x === 1n || x === n - 1n) {
      roundTimes.push(performance.now() - roundStart)
      push({
        round,
        kind: "round-pass",
        title: `Round ${round}: passes`,
        detail: `x ≡ 1 or x ≡ n − 1 (mod n), so a is not a witness for compositeness. Continue.`,
        status: "pass",
      })
      continue
    }

    let foundMinusOne = false
    for (let r = 1; r < s; r++) {
      x = (x * x) % n
      const isMinusOne = x === n - 1n
      push({
        round,
        kind: "square",
        title: `Round ${round}: square (r = ${r})`,
        detail: `x ← x² mod n = ${truncateNumber(x)}.${
          isMinusOne ? " Reached n − 1 → round passes." : ""
        }`,
        value: `x = ${truncateNumber(x, 8, 6)}`,
        status: isMinusOne ? "pass" : "info",
      })
      if (isMinusOne) {
        foundMinusOne = true
        break
      }
    }

    if (!foundMinusOne) {
      composite = true
      witnessBase = a
      push({
        round,
        kind: "verdict",
        title: `Round ${round}: witness found`,
        detail: `a = ${truncateNumber(
          a,
        )} is a witness proving n is composite. The test stops immediately.`,
        status: "fail",
      })
    }

    roundTimes.push(performance.now() - roundStart)
  }

  if (!composite) {
    push({
      round: rounds,
      kind: "verdict",
      title: "Probably prime",
      detail: `All ${rounds} witnesses passed. n is prime with probability of error at most 4⁻${rounds}.`,
      status: "pass",
    })
  }

  return {
    n,
    isProbablePrime: !composite,
    s,
    d,
    rounds,
    steps,
    roundTimes,
    witnessBase,
    trivial: false,
  }
}

/** Deterministic sanity check for smaller numbers (used to label examples). */
export function isPrimeDeterministic(n: bigint): boolean {
  if (n < 2n) return false
  if (n < 4n) return true
  if ((n & 1n) === 0n) return false
  for (let i = 3n; i * i <= n; i += 2n) {
    if (n % i === 0n) return false
  }
  return true
}
