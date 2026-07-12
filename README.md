# Miller-Rabin Primality Test Visualizer

An interactive, step-by-step visualizer for the Miller-Rabin probabilistic primality test — built with **Next.js 16**, **React 19**, and **Recharts**.

## Features

- **Interactive simulation** — choose a number `n` and `k` witness rounds, then step through every state transition: decomposition of `n−1`, base selection, modular exponentiation, and the squaring loop
- **Live analytics** — time complexity and accuracy-confidence charts that plot incrementally as each round executes
- **BigInt precision** — native JavaScript `BigInt` arithmetic handles RSA-scale (2048+ bit) inputs without precision loss
- **Live log console** — scrubbable execution trace with auto-play
- **Pre-built test cases** — primes, composites, Carmichael numbers, and RSA-scale examples

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| UI | React 19, shadcn/ui, Tailwind CSS v4 |
| Charts | Recharts 3.8 |
| Icons | Lucide React |
| Package Manager | pnpm |

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Build

```bash
pnpm build
pnpm start
```

## How Miller-Rabin Works

1. Write `n − 1 = 2ˢ · d` with `d` odd
2. Pick a random base `a` in `[2, n − 2]`
3. Compute `x = aᵈ mod n`
4. If `x ≡ 1` or `x ≡ n − 1` (mod n), the round passes
5. Otherwise square `x` repeatedly (up to `s − 1` times):
   - If we ever reach `x ≡ n − 1` (mod n), pass
   - If we finish without reaching `n − 1`, `a` is a witness → **composite**
6. Repeat for `k` rounds. If no witness is found, **probably prime** with error bound ≤ 4⁻ᵏ

## Project Structure

```
├── app/                  # Next.js App Router pages
│   ├── page.tsx          # Main page (state management, orchestration)
│   └── globals.css       # Tailwind v4 + shadcn theme tokens
├── components/           # React components
│   ├── analytics-charts.tsx    # Time complexity + accuracy charts
│   ├── simulation-panel.tsx    # K-slider, step scrubber, log console
│   ├── number-input-section.tsx # Number input + preset test cases
│   ├── education-panel.tsx     # Educational content cards
│   └── ui/               # shadcn/ui primitives
├── lib/                  # Core logic
│   ├── miller-rabin.ts   # Miller-Rabin algorithm + modular exponentiation
│   ├── test-cases.ts     # Pre-defined test case definitions
│   └── utils.ts          # cn() helper
└── public/               # Static assets
```

## License

MIT
