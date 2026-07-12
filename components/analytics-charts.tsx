"use client"

import { useEffect, useMemo, useState } from "react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"
import { Activity, Gauge, Sigma } from "lucide-react"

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

/** Benchmark modPow at various bit lengths to show O(log³ n) scaling. */
function benchmarkBitLengths(): { bits: number; time: number }[] {
  const lengths = [8, 16, 32, 64, 128, 256, 512, 1024, 2048]
  const samples = 8
  return lengths.map((bits) => {
    const n = 2n ** BigInt(bits) - 1n
    const d = n - 1n
    const bases: bigint[] = []
    for (let i = 0; i < samples; i++) bases.push(randomBase(n))
    let total = 0
    for (let i = 0; i < samples; i++) {
      const start = performance.now()
      modPow(bases[i], d, n)
      total += performance.now() - start
    }
    return { bits, time: Number((total / samples).toFixed(4)) }
  })
}

function genTicks(maxK: number): number[] {
  if (maxK <= 10) return Array.from({ length: maxK }, (_, i) => i + 1)
  const step = maxK <= 20 ? 2 : maxK <= 50 ? 5 : maxK <= 100 ? 10 : 20
  const ticks: number[] = [1]
  for (let v = step; v < maxK; v += step) ticks.push(v)
  ticks.push(maxK)
  return ticks
}

const timeConfig = {
  time: { label: "Actual (cumulative)", color: "var(--chart-4)" },
  expected: { label: "Expected (linear)", color: "var(--chart-2)" },
} satisfies ChartConfig

const accuracyConfig = {
  accuracy: { label: "Confidence (%)", color: "var(--chart-4)" },
} satisfies ChartConfig

const bitConfig = {
  time: { label: "Time (ms)", color: "var(--chart-4)" },
} satisfies ChartConfig

function RoundDot(props: {
  cx: number
  cy: number
  payload: { roundTime: number; avgTime: number; stdTime: number }
}) {
  const { cx, cy, payload } = props
  if (!payload) return null
  const dev = payload.roundTime - payload.avgTime
  const color =
    dev < -0.5 * payload.stdTime
      ? "var(--chart-2)"
      : dev > 0.5 * payload.stdTime
        ? "var(--chart-1)"
        : "var(--chart-4)"
  return <circle cx={cx} cy={cy} r={3} fill={color} stroke="none" />
}

interface AnalyticsChartsProps {
  currentK: number
  visibleRounds: number
  roundTimes: number[]
  hasResult: boolean
}

export function AnalyticsCharts({ visibleRounds, currentK, roundTimes, hasResult }: AnalyticsChartsProps) {
  const [bitData, setBitData] = useState<{ bits: number; time: number }[] | null>(null)

  useEffect(() => {
    if (bitData !== null) return
    const id = requestAnimationFrame(() => setBitData(benchmarkBitLengths()))
    return () => cancelAnimationFrame(id)
  }, [bitData])

  const plotRounds = Math.min(Math.max(visibleRounds, 1), currentK)

  const avgPerRound = roundTimes.length > 0
    ? roundTimes.reduce((a, b) => a + b, 0) / roundTimes.length
    : 0

  const stdTime = roundTimes.length > 1
    ? Math.sqrt(roundTimes.reduce((sum, t) => sum + (t - avgPerRound) ** 2, 0) / roundTimes.length)
    : 0

  // Lightly smooth per-round times then compute cumulative. This removes
  // JIT/cache noise while preserving the real total and overall trend.
  const timeData = useMemo(() => {
    if (roundTimes.length === 0) return []
    const raw = roundTimes.slice(0, plotRounds)
    const smoothed = raw.map((t, i) => {
      const prev = raw[i - 1] ?? t
      const next = raw[i + 1] ?? t
      return (prev + t + next) / (i > 0 && i < raw.length - 1 ? 3 : 2)
    })
    let cum = 0
    return smoothed.map((t, i) => {
      cum += t
      return {
        k: i + 1,
        time: Number(cum.toFixed(3)),
        expected: Number(((i + 1) * avgPerRound).toFixed(3)),
        roundTime: raw[i],
        avgTime: avgPerRound,
        stdTime,
      }
    })
  }, [roundTimes, plotRounds, avgPerRound, stdTime])

  const totalTime = useMemo(
    () => roundTimes.reduce((a, b) => a + b, 0),
    [roundTimes],
  )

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
            Cumulative wall-clock time across all witness rounds. Total cost grows
            with k.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {roundTimes.length > 0 ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2">
                <Badge variant="outline" className="font-mono">
                  {totalTime.toFixed(2)} ms total across {roundTimes.length} round{roundTimes.length !== 1 ? "s" : ""}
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
                    dataKey="expected"
                    type="linear"
                    stroke="var(--color-expected)"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    dot={false}
                    activeDot={false}
                  />
                  <Line
                    dataKey="time"
                    type="linear"
                    stroke="var(--color-time)"
                    strokeWidth={2}
                    dot={<RoundDot />}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ChartContainer>
            </>
          ) : (
            <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
              {hasResult ? "No witness rounds needed (trivial case)." : "Run a test to see wall-clock timing."}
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

      {/* Bit-length scaling chart */}
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sigma className="size-4 text-muted-foreground" aria-hidden />
            Bit-length Scaling
          </CardTitle>
          <CardDescription>
            Modular exponentiation time across bit lengths. Expected O(log³ n)
            shown as a reference curve.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {bitData ? (
            <>
              <div className="mb-3 flex flex-wrap gap-2">
                <Badge variant="secondary" className="font-mono">
                  2048-bit: ~{bitData.find((d) => d.bits === 2048)?.time.toFixed(3)} ms
                </Badge>
                <Badge variant="outline" className="font-mono">
                  128-bit: ~{bitData.find((d) => d.bits === 128)?.time.toFixed(4)} ms
                </Badge>
              </div>
              <ChartContainer config={bitConfig} className="h-[220px] w-full">
                <LineChart data={bitData} margin={{ left: 4, right: 8, top: 8 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="bits"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    type="number"
                    domain={[0, 2200]}
                    ticks={[8, 32, 128, 512, 2048]}
                    tickFormatter={(v) => `${v}`}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    width={52}
                    unit="ms"
                    scale="log"
                    domain={["auto", "auto"]}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        formatter={(value) => [`${Number(value).toFixed(4)} ms`, " time"]}
                      />
                    }
                  />
                  <Line
                    dataKey="time"
                    type="monotone"
                    stroke="var(--color-time)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ChartContainer>
            </>
          ) : (
            <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
              Benchmarking bit lengths…
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
