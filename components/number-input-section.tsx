"use client"

import { useMemo, useState } from "react"
import { Binary, Hash, TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { TEST_CASES, bitLength, type TestCase } from "@/lib/test-cases"

interface NumberInputSectionProps {
  rawInput: string
  onRawInputChange: (value: string) => void
  parsed: bigint | null
  error: string | null
  onSelectPreset: (testCase: TestCase) => void
  activePresetId: string | null
}

export function NumberInputSection({
  rawInput,
  onRawInputChange,
  parsed,
  error,
  onSelectPreset,
  activePresetId,
}: NumberInputSectionProps) {
  const [showAll, setShowAll] = useState(false)

  const stats = useMemo(() => {
    if (parsed === null || parsed < 0n) return null
    return {
      bits: bitLength(parsed),
      digits: parsed.toString().length,
    }
  }, [parsed])

  const visiblePresets = showAll ? TEST_CASES : TEST_CASES.slice(0, 4)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Hash className="size-4 text-muted-foreground" aria-hidden />
          Number Input
        </CardTitle>
        <CardDescription>
          Enter any integer or load an RSA-scale test case. All arithmetic uses native
          BigInt, so precision is exact at any size.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label htmlFor="n-input">Candidate integer (n)</Label>
          <Input
            id="n-input"
            inputMode="numeric"
            spellCheck={false}
            placeholder="e.g. 561 or a 300-digit number"
            value={rawInput}
            onChange={(e) => onRawInputChange(e.target.value)}
            className="font-mono text-sm"
            aria-invalid={Boolean(error)}
          />
          {stats && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Badge variant="secondary" className="font-mono">
                <Binary className="size-3" aria-hidden />
                {stats.bits.toLocaleString()} bits
              </Badge>
              <Badge variant="secondary" className="font-mono">
                {stats.digits.toLocaleString()} digits
              </Badge>
            </div>
          )}
        </div>

        {error && (
          <Alert variant="destructive">
            <TriangleAlert className="size-4" aria-hidden />
            <AlertTitle>Invalid input</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <Label className="text-muted-foreground">Pre-defined test cases</Label>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? "Show fewer" : "Show all"}
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {visiblePresets.map((tc) => {
              const active = tc.id === activePresetId
              return (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => onSelectPreset(tc)}
                  aria-pressed={active}
                  className={`group flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? "border-foreground/40 bg-muted"
                      : "border-border bg-card hover:bg-muted/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-pretty">{tc.label}</span>
                    <Badge
                      variant={tc.kind === "prime" ? "default" : "outline"}
                      className="shrink-0 text-[10px] uppercase tracking-wide"
                    >
                      {tc.kind}
                    </Badge>
                  </div>
                  <span className="text-xs leading-relaxed text-muted-foreground text-pretty">
                    {tc.description}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
