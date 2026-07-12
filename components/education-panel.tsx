"use client"

import { BookOpen, KeyRound, ShieldCheck, Zap } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const SECTIONS = [
  {
    icon: KeyRound,
    title: "Why RSA needs huge primes",
    body: "RSA key generation multiplies two large secret primes p and q to form the modulus n = p·q. Security rests on the difficulty of factoring n, so each prime is typically 1024 or 2048 bits. Before a candidate can become p or q, it must first pass a primality test.",
  },
  {
    icon: Zap,
    title: "Probabilistic beats deterministic at scale",
    body: "Deterministic tests like AKS are polynomial but slow, and trial division is hopeless for 300-digit numbers. Miller-Rabin runs in O(k·log³ n): a handful of modular exponentiations. For key generation we test thousands of candidates, so speed is essential.",
  },
  {
    icon: ShieldCheck,
    title: "The accuracy guarantee",
    body: "A single round wrongly labels a composite as prime with probability at most 1/4. Rounds are independent, so k rounds bound the error at 4⁻ᵏ. With k = 40 the false-positive chance is below 2⁻⁸⁰ — far less likely than a hardware fault.",
  },
  {
    icon: BookOpen,
    title: "How the test works",
    body: "Write n − 1 = 2ˢ·d with d odd. For a random base a, a prime forces aᵈ ≡ 1 or one of the a^(2ʳ·d) ≡ −1 (mod n). If neither holds, a is a witness proving n composite. Otherwise a is a (possible) liar and we try another base.",
  },
]

export function EducationPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="size-4 text-muted-foreground" aria-hidden />
          Why Miller-Rabin Matters
        </CardTitle>
        <CardDescription>
          The mathematical role of probabilistic primality testing in modern
          public-key cryptography.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((section) => (
          <div
            key={section.title}
            className="flex flex-col gap-2 rounded-lg border bg-muted/30 p-4"
          >
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-md border bg-card">
                <section.icon className="size-4 text-muted-foreground" aria-hidden />
              </span>
              <h3 className="text-sm font-semibold text-pretty">{section.title}</h3>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground text-pretty">
              {section.body}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
