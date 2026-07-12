"use client"

import { useCallback, useMemo, useState } from "react"
import { Sigma } from "lucide-react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { NumberInputSection } from "@/components/number-input-section"
import { SimulationPanel } from "@/components/simulation-panel"
import { AnalyticsCharts } from "@/components/analytics-charts"
import { EducationPanel } from "@/components/education-panel"
import { runMillerRabin, type TestResult } from "@/lib/miller-rabin"
import type { TestCase } from "@/lib/test-cases"

function parseInput(raw: string): { value: bigint | null; error: string | null } {
  const cleaned = raw.replace(/[\s,_]/g, "")
  if (cleaned === "") return { value: null, error: null }
  if (!/^\d+$/.test(cleaned)) {
    return { value: null, error: "Enter a non-negative integer (digits only)." }
  }
  try {
    return { value: BigInt(cleaned), error: null }
  } catch {
    return { value: null, error: "Could not parse the number." }
  }
}

export default function Page() {
  const [rawInput, setRawInput] = useState("561")
  const [activePresetId, setActivePresetId] = useState<string | null>("carmichael")
  const [k, setK] = useState(10)
  const [result, setResult] = useState<TestResult | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const { value: parsed, error } = useMemo(() => parseInput(rawInput), [rawInput])

  const currentRound = useMemo(() => {
    if (!result || stepIndex < 0) return 0
    return result.steps[stepIndex]?.round ?? 0
  }, [result, stepIndex])

  const handleRawInputChange = useCallback((value: string) => {
    setRawInput(value)
    setActivePresetId(null)
  }, [])

  const handleSelectPreset = useCallback((tc: TestCase) => {
    setRawInput(tc.value.toString())
    setActivePresetId(tc.id)
  }, [])

  const handleRun = useCallback(() => {
    if (parsed === null) return
    const res = runMillerRabin(parsed, k)
    setResult(res)
    setStepIndex(0)
    setIsPlaying(res.steps.length > 1)
  }, [parsed, k])

  // Manual scrubbing (buttons/slider) pauses playback so you can inspect.
  const handleStepChange = useCallback((index: number) => {
    setStepIndex(index)
    setIsPlaying(false)
  }, [])

  // Auto-play advances without touching the playing state.
  const handleAutoAdvance = useCallback((index: number) => {
    setStepIndex(index)
  }, [])

  const handleTogglePlay = useCallback(() => setIsPlaying((p) => !p), [])

  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:py-12">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg border bg-card">
            <Sigma className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">
              Miller-Rabin Primality Test Visualizer
            </h1>
            <p className="text-sm text-muted-foreground text-pretty">
              Step through the probabilistic primality test used in RSA key generation —
              with exact BigInt arithmetic.
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <NumberInputSection
          rawInput={rawInput}
          onRawInputChange={handleRawInputChange}
          parsed={parsed}
          error={error}
          onSelectPreset={handleSelectPreset}
          activePresetId={activePresetId}
        />
        <SimulationPanel
          result={result}
          k={k}
          onKChange={setK}
          onRun={handleRun}
          stepIndex={stepIndex}
          onStepChange={handleStepChange}
          onAutoAdvance={handleAutoAdvance}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
        />
      </div>

      <Tabs defaultValue="analytics" className="w-full">
        <TabsList>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
        </TabsList>
        <TabsContent value="analytics" className="mt-4">
          <AnalyticsCharts
            currentK={k}
            visibleRounds={currentRound}
            roundTimes={result?.roundTimes ?? []}
            hasResult={result !== null}
          />
        </TabsContent>
        <TabsContent value="overview" className="mt-4">
          <EducationPanel />
        </TabsContent>
      </Tabs>

      <footer className="pt-2 text-center text-xs text-muted-foreground">
        Probabilistic error bound ≤ 4⁻ᵏ · Native BigInt · No precision loss
      </footer>
    </main>
  )
}
