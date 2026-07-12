"use client"

import { useEffect, useMemo, useRef } from "react"
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Pause,
  Play,
  Rewind,
  Terminal,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { truncateNumber, type TestResult } from "@/lib/miller-rabin"

interface SimulationPanelProps {
  result: TestResult | null
  k: number
  onKChange: (k: number) => void
  onRun: () => void
  stepIndex: number
  onStepChange: (index: number) => void
  onAutoAdvance: (index: number) => void
  isPlaying: boolean
  onTogglePlay: () => void
}

const KIND_LABEL: Record<string, string> = {
  decompose: "Setup",
  base: "Witness",
  modexp: "Mod-exp",
  square: "Square",
  "round-pass": "Pass",
  verdict: "Verdict",
}

export function SimulationPanel({
  result,
  k,
  onKChange,
  onRun,
  stepIndex,
  onStepChange,
  onAutoAdvance,
  isPlaying,
  onTogglePlay,
}: SimulationPanelProps) {
  const logRef = useRef<HTMLDivElement>(null)
  const totalSteps = result?.steps.length ?? 0
  const currentStep = result?.steps[stepIndex]

  // Advance playback.
  useEffect(() => {
    if (!isPlaying || !result) return
    if (stepIndex >= totalSteps - 1) {
      onTogglePlay()
      return
    }
    const timer = setTimeout(() => onAutoAdvance(stepIndex + 1), 650)
    return () => clearTimeout(timer)
  }, [isPlaying, stepIndex, totalSteps, result, onAutoAdvance, onTogglePlay])

  // Keep the log scrolled to the newest visible entry.
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [stepIndex])

  const visibleSteps = useMemo(
    () => (result ? result.steps.slice(0, stepIndex + 1) : []),
    [result, stepIndex],
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Terminal className="size-4 text-muted-foreground" aria-hidden />
          Interactive Simulation
        </CardTitle>
        <CardDescription>
          Step through decomposition, witness selection, modular exponentiation and the
          squaring loop one state at a time.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {/* Rounds control */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-muted-foreground">
              Number of witnesses (k)
            </Label>
            <Badge variant="secondary" className="font-mono">
              k = {k}
            </Badge>
          </div>
          <Slider
            value={[k]}
            min={1}
            max={40}
            step={1}
            onValueChange={(v) => onKChange(Array.isArray(v) ? v[0] : v)}
            aria-label="Number of witness rounds"
          />
          <Button onClick={onRun} className="mt-1 w-full sm:w-auto">
            <Play className="size-4" aria-hidden />
            Run test
          </Button>
        </div>

        {result ? (
          <>
            {/* Decomposition summary */}
            <div className="grid gap-2 rounded-lg border bg-muted/40 p-3 font-mono text-xs sm:grid-cols-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-muted-foreground">n</span>
                <span className="break-all">{truncateNumber(result.n)}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-muted-foreground">n − 1 = 2ˢ · d</span>
                <span>s = {result.s}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-muted-foreground">d (odd)</span>
                <span className="break-all">{truncateNumber(result.d, 10, 6)}</span>
              </div>
            </div>

            {/* Playback controls */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <Label className="text-muted-foreground">
                  Execution step
                </Label>
                <Badge variant="outline" className="font-mono">
                  {stepIndex + 1} / {totalSteps}
                </Badge>
              </div>
              <Slider
                value={[stepIndex]}
                min={0}
                max={Math.max(totalSteps - 1, 0)}
                step={1}
                onValueChange={(v) =>
                  onStepChange(Array.isArray(v) ? v[0] : v)
                }
                aria-label="Execution step"
              />
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onStepChange(0)}
                  aria-label="Restart"
                >
                  <Rewind className="size-4" aria-hidden />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onStepChange(Math.max(stepIndex - 1, 0))}
                  aria-label="Previous step"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <Pause className="size-4" aria-hidden />
                  ) : (
                    <Play className="size-4" aria-hidden />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() =>
                    onStepChange(Math.min(stepIndex + 1, totalSteps - 1))
                  }
                  aria-label="Next step"
                >
                  <ChevronRight className="size-4" aria-hidden />
                </Button>
              </div>
            </div>

            {/* Current step highlight */}
            {currentStep && (
              <div
                className={`rounded-lg border p-3 ${
                  currentStep.status === "fail"
                    ? "border-destructive/40 bg-destructive/5"
                    : currentStep.status === "pass"
                      ? "border-foreground/30 bg-muted"
                      : "border-border bg-card"
                }`}
              >
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {KIND_LABEL[currentStep.kind] ?? currentStep.kind}
                  </Badge>
                  <span className="text-sm font-medium">{currentStep.title}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground text-pretty">
                  {currentStep.detail}
                </p>
              </div>
            )}

            {/* Log console */}
            <div className="flex flex-col gap-2">
              <Label className="text-muted-foreground">Live log console</Label>
              <div
                ref={logRef}
                className="h-56 overflow-y-auto rounded-lg border bg-foreground/[0.03] p-3 font-mono text-xs"
              >
                {visibleSteps.map((step) => (
                  <div
                    key={step.id}
                    className="flex items-start gap-2 border-b border-border/50 py-1.5 last:border-0"
                  >
                    <span className="mt-0.5 select-none text-muted-foreground/60">
                      {String(step.id + 1).padStart(2, "0")}
                    </span>
                    <span className="mt-0.5 shrink-0 text-muted-foreground/80">
                      [{step.round === 0 ? "setup" : `r${step.round}`}]
                    </span>
                    <span
                      className={
                        step.status === "fail"
                          ? "text-destructive"
                          : step.status === "pass"
                            ? "text-foreground"
                            : "text-muted-foreground"
                      }
                    >
                      {step.value ?? step.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Verdict */}
            {stepIndex >= totalSteps - 1 && (
              <div
                className={`flex items-center gap-3 rounded-lg border p-4 ${
                  result.isProbablePrime
                    ? "border-foreground/30 bg-muted"
                    : "border-destructive/40 bg-destructive/5"
                }`}
              >
                {result.isProbablePrime ? (
                  <CircleCheck className="size-6 shrink-0" aria-hidden />
                ) : (
                  <CircleX className="size-6 shrink-0 text-destructive" aria-hidden />
                )}
                <div>
                  <p className="text-sm font-semibold">
                    {result.isProbablePrime
                      ? "Probably prime"
                      : "Composite"}
                  </p>
                  <p className="text-xs text-muted-foreground text-pretty">
                    {result.isProbablePrime
                      ? `Passed all ${result.rounds} witness round(s). Error bound ≤ 4⁻${result.rounds}.`
                      : result.witnessBase !== undefined
                        ? `A witness (a = ${truncateNumber(result.witnessBase, 8, 6)}) proved compositeness.`
                        : "Failed a structural check."}
                  </p>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex h-40 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            Set k and press “Run test” to generate a trace.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
