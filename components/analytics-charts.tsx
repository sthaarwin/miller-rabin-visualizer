"use client"

import { useEffect, useMemo, useState } from "react"
import { CartesianGrid, Line, LineChart, ReferenceDot, XAxis, YAxis } from "recharts"
import { Activity, Gauge } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { modPow, randomBase } from "@/lib/miller-rabin"

function genTicks(maxK: number): number[] {
  if (maxK <= 10) return Array.from({ length: maxK }, (_, i) => i + 1)
  const step = maxK <= 20 ? 2 : maxK <= 50 ? 5 : maxK <= 100 ? 10 : 20
  const ticks: number[] = [1]
  for (let v = step; v < maxK; v += step) ticks.push(v)
  ticks.push(maxK)
  return ticks
}

const timeConfig = {
  time: { label: "Time (ms)", color: "var(--chart-4)" },
} satisfies ChartConfig

const accuracyConfig = {
  accuracy: { label: "Confidence (%)", color: "var(--chart-4)" },
} satisfies ChartConfig

/** Benchmark one Miller-Rabin round for n, returning avg milliseconds. */
function benchmarkPerRound(n: bigint): number {
  if (n < 5n) return 0.01
  const d = n - 1n
  const samples = 6
  const start = performance.now()
  for (let i = 0; i < samples; i++) {
    const a = randomBase(n)
    modPow(a, d, n)
  }
  const elapsed = performance.now() - start
  return Math.max(elapsed / samples, 0.001)
}

interface AnalyticsChartsProps {
  n: bigint | null
  currentK: number
  visibleRounds: number
}

export function AnalyticsCharts({ n, currentK, visibleRounds }: AnalyticsChartsProps) {
  const [perRound, setPerRound] = useState<number | null>(null)

  // Re-benchmark whenever the candidate changes. Sampling a few rounds and
  // scaling linearly keeps the UI fluid even for 2048-bit inputs.
  useEffect(() => {
    if (n === null || n < 2n) {
      setPerRound(null)
      return
    }
    let cancelled = false
    const id = requestAnimationFrame(() => {
      const ms = benchmarkPerRound(n)
      if (!cancelled) setPerRound(ms)
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(id)
    }
  }, [n])

  const plotRounds = Math.min(Math.max(visibleRounds, 1), currentK)

  const timeData = useMemo(() => {
    if (perRound === null) return []
    return Array.from({ length: plotRounds }, (_, i) => {
      const k = i + 1
      return { k, time: Number((k * perRound).toFixed(3)) }
    })
  }, [perRound, plotRounds])

  const accuracyData = useMemo(
    () =>
      Array.from({ length: plotRounds }, (_, i) => {
        const k = i + 1
        const falsePositive = Math.pow(4, -k)
        return {
          k,
          accuracy: Number(((1 - falsePositive) * 100).toFixed(10)),
          falsePositive,
        }
      }),
    [plotRounds],
  )

  const currentFP = Math.pow(4, -currentK)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-4 text-muted-foreground" aria-hidden />
            Time Complexity
          </CardTitle>
          <CardDescription>
            Runtime scales linearly with the number of witnesses (k). Each round is a
            modular exponentiation, so cost is k · O(log³ n).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {timeData.length > 0 ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2">
                <Badge variant="secondary" className="font-mono">
                  ~{perRound?.toFixed(3)} ms / round
                </Badge>
                <Badge variant="outline" className="font-mono">
                  k = {currentK} → ~{(currentK * (perRound ?? 0)).toFixed(2)} ms
                </Badge>
              </div>
              <ChartContainer config={timeConfig} className="h-[240px] w-full">
                <LineChart data={timeData} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="k"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    ticks={genTicks(plotRounds)}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    width={52}
                    unit="ms"
                  />
                  <ChartTooltip
                    content={<ChartTooltipContent labelKey="k" />}
                  />
                  <Line
                    dataKey="time"
                    type="linear"
                    stroke="var(--color-time)"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ChartContainer>
            </>
          ) : (
            <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
              Enter a candidate to benchmark.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="size-4 text-muted-foreground" aria-hidden />
            Accuracy vs. Iterations
          </CardTitle>
          <CardDescription>
            Confidence 1 − 4⁻ᵏ races toward 100%. Each extra witness quarters the
            worst-case false-positive probability.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-3 flex flex-wrap gap-2">
            <Badge variant="secondary" className="font-mono">
              k = {currentK}
            </Badge>
            <Badge variant="outline" className="font-mono">
              false-positive ≤ {currentFP < 1e-6 ? currentFP.toExponential(2) : currentFP.toFixed(6)}
            </Badge>
          </div>
          <ChartContainer config={accuracyConfig} className="h-[240px] w-full">
            <LineChart data={accuracyData} margin={{ left: 4, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="k"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    ticks={genTicks(plotRounds)}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    width={44}
                    domain={[70, 100]}
                    unit="%"
                  />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelKey="k"
                    formatter={(value) => [`${Number(value).toFixed(6)}%`, " confidence"]}
                  />
                }
              />
              <Line
                dataKey="accuracy"
                type="monotone"
                stroke="var(--color-accuracy)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
