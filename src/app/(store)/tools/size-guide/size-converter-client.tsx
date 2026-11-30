'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeftRight, ArrowRight, Ruler, Users } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { pushDataLayerEvent } from '@/lib/analytics-events'
import { calculateAllocation, type AllocationInputRow } from '@/lib/footwear-size-allocation'
import { saveFootwearInquiry } from '@/lib/footwear-size-inquiry'
import theme from '../tools-theme.module.css'
import {
  SIZE_CHART,
  SYSTEMS,
  TEAM_SIZING_PROFILES,
  buildTeamSizeBreakdown,
  type System,
  type TeamSizingProfileId,
  type TeamSizingSystem,
} from './data'

const TEAM_PRESETS = [20, 50, 100, 200, 500] as const
const SPARE_OPTIONS = [0, 5, 10] as const

const TEAM_SYSTEM_LABELS: Record<TeamSizingSystem, string> = {
  usMen: "US Men's",
  eu: 'EU',
  uk: 'UK',
}

function findRow(system: System, value: string) {
  const normalized = value.trim().replace(',', '.')
  if (!normalized) return null

  if (system === 'mm') {
    const mm = Number(normalized)
    if (!Number.isFinite(mm)) return null
    let best = SIZE_CHART[0]
    let bestDiff = Math.abs(SIZE_CHART[0].mm - mm)
    for (const row of SIZE_CHART) {
      const diff = Math.abs(row.mm - mm)
      if (diff < bestDiff) {
        bestDiff = diff
        best = row
      }
    }
    return bestDiff <= 8 ? best : null
  }

  return SIZE_CHART.find((row) => row[system] === normalized) || null
}

export function SizeConverter() {
  const router = useRouter()
  const [system, setSystem] = useState<System>('usMen')
  const [value, setValue] = useState('10')

  const [teamCountInput, setTeamCountInput] = useState('50')
  const [teamSystem, setTeamSystem] = useState<TeamSizingSystem>('eu')
  const [profileId, setProfileId] = useState<TeamSizingProfileId>('standard-industrial')
  const [sparePercent, setSparePercent] = useState<number>(5)
  const [rfqError, setRfqError] = useState<string | null>(null)
  const [submittingRfq, setSubmittingRfq] = useState(false)

  const match = useMemo(() => findRow(system, value), [system, value])

  const parsedTeamSize = useMemo(() => {
    const trimmed = teamCountInput.trim()
    if (!/^\d+$/.test(trimmed)) return null
    const num = Number(trimmed)
    if (!Number.isSafeInteger(num) || num < 1 || num > 50000) return null
    return num
  }, [teamCountInput])

  const breakdown = useMemo(() => {
    if (!parsedTeamSize) return null
    return buildTeamSizeBreakdown(parsedTeamSize, teamSystem, profileId, sparePercent)
  }, [parsedTeamSize, teamSystem, profileId, sparePercent])

  const handleSystemChange = (next: System) => {
    setSystem(next)
    if (next === 'usMen' || next === 'eu' || next === 'uk') {
      setTeamSystem(next)
    }
  }

  const handleBulkRfq = () => {
    setRfqError(null)
    if (!breakdown || breakdown.rows.length === 0) {
      setRfqError('Enter a valid crew headcount between 1 and 50,000 workers.')
      return
    }

    setSubmittingRfq(true)
    try {
      const profileLabel =
        TEAM_SIZING_PROFILES.find((item) => item.id === profileId)?.label ?? 'Safety Boots'
      const inputRows: AllocationInputRow[] = breakdown.rows.map((row, idx) => ({
        id: `size-guide-${idx}`,
        model: `Safety Boots (${profileId === 'mixed-workforce' ? 'Mixed Crew' : 'Standard Crew'})`,
        color: 'Factory Standard',
        system: teamSystem,
        size: row.size,
        quantity: String(row.basePairs),
      }))

      const plan = calculateAllocation(inputRows, String(sparePercent))
      if (!plan.valid) {
        setRfqError(plan.errors[0]?.message ?? 'Unable to prepare the bulk RFQ breakdown.')
        setSubmittingRfq(false)
        return
      }

      const handoffUrl = saveFootwearInquiry(plan)
      pushDataLayerEvent({
        event: 'size_guide_bulk_rfq_start',
        team_size: breakdown.totalBase,
        total_pairs: breakdown.totalOrder,
        size_system: teamSystem,
        spare_percent: sparePercent,
        crew_profile: profileLabel,
        source: 'tool-size-guide',
      })
      router.push(handoffUrl)
    } catch (error) {
      setRfqError(
        error instanceof Error
          ? error.message
          : 'Could not prepare the RFQ draft. Use the quote page directly.',
      )
      setSubmittingRfq(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Converter card */}
      <div data-tool-panel className={[theme.panel, 'p-4 sm:p-7'].join(' ')}>
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-none bg-primary/10 text-primary">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-foreground sm:text-2xl">
              Instant size converter
            </h2>
            <p className="text-xs text-muted-foreground">
              Convert any US, UK, EU, CN, JP size or foot length (mm) in one click.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="size-system">Your size is in</Label>
            <Select value={system} onValueChange={(v) => handleSystemChange(v as System)}>
              <SelectTrigger id="size-system">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SYSTEMS.map((s) => (
                  <SelectItem key={s.key} value={s.key}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="size-value">
              {system === 'mm' ? 'Foot length (mm)' : 'Size'}
            </Label>
            <Input
              id="size-value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={system === 'mm' ? 'e.g. 270' : 'e.g. 10'}
              inputMode="decimal"
            />
          </div>
        </div>
      </div>

      {/* Single-size Result */}
      {match ? (
        <div
          data-tool-results
          className={[theme.results, theme.sizeResults, 'p-4 sm:p-7'].join(' ')}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div className="flex items-center gap-3">
              <Ruler className="h-5 w-5 text-primary" />
              <h3 className="text-xl font-bold text-foreground">
                Matching sizes for foot length {match.mm} mm
              </h3>
            </div>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              ASTM F2413 · EN ISO 20345
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {SYSTEMS.map((s) => (
              <div
                key={s.key}
                className={`min-w-0 border px-2 py-3 text-center sm:p-4 ${
                  s.key === system ? 'border-primary bg-primary/5' : 'bg-background'
                }`}
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground mb-1.5">
                  {s.abbr}
                </p>
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  {match[s.key]}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-none border border-dashed bg-background p-6 text-center text-sm text-muted-foreground">
          Enter a size to see conversions across US, UK, EU, CN and JP systems.
        </div>
      )}

      {/* Bulk Team Size Ratio → 1-Click RFQ */}
      <section
        aria-labelledby="bulk-team-sizing-heading"
        data-tool-results
        className={[theme.results, 'p-4 sm:p-7 border-t-[3px] border-t-primary'].join(' ')}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-none bg-primary text-primary-foreground">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
                B2B Bulk Sizing · 1-Click RFQ
              </p>
              <h3
                id="bulk-team-sizing-heading"
                className="text-xl font-extrabold text-foreground sm:text-2xl"
              >
                Generate bulk team size ratio by headcount
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Ordering safety boots for a crew or warehouse? Enter your team size to estimate a
                ready-to-quote size breakdown and send it straight to our factory RFQ form.
              </p>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-5">
          <div className="space-y-2">
            <Label htmlFor="team-headcount">Crew size (workers)</Label>
            <Input
              id="team-headcount"
              value={teamCountInput}
              onChange={(e) => {
                setTeamCountInput(e.target.value)
                setRfqError(null)
              }}
              placeholder="e.g. 50"
              inputMode="numeric"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {TEAM_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTeamCountInput(String(preset))
                    setRfqError(null)
                  }}
                  className={`border px-2 py-0.5 text-xs font-semibold tabular-nums transition-colors ${
                    teamCountInput === String(preset)
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:border-primary/60'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team-size-system">Quote size system</Label>
            <Select
              value={teamSystem}
              onValueChange={(v) => setTeamSystem(v as TeamSizingSystem)}
            >
              <SelectTrigger id="team-size-system">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="eu">EU (38–47)</SelectItem>
                <SelectItem value="usMen">US Men&apos;s (5–13)</SelectItem>
                <SelectItem value="uk">UK (4–12)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team-crew-profile">Crew size curve</Label>
            <Select
              value={profileId}
              onValueChange={(v) => setProfileId(v as TeamSizingProfileId)}
            >
              <SelectTrigger id="team-crew-profile">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEAM_SIZING_PROFILES.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {profile.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Spare stock buffer</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {SPARE_OPTIONS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setSparePercent(pct)}
                  className={`min-h-10 border text-xs font-semibold tabular-nums transition-colors ${
                    sparePercent === pct
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:border-primary/60'
                  }`}
                >
                  +{pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Distribution preview */}
        {breakdown ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <div className="border bg-background p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Base crew pairs
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">
                  {breakdown.totalBase.toLocaleString('en-US')}
                </p>
              </div>
              <div className="border bg-background p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Spare buffer ({sparePercent}%)
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">
                  +{breakdown.totalSpares.toLocaleString('en-US')}
                </p>
              </div>
              <div className="border border-primary bg-primary/5 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                  Total RFQ pairs
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-foreground">
                  {breakdown.totalOrder.toLocaleString('en-US')}
                </p>
              </div>
            </div>

            <div
              className="overflow-x-auto border bg-background"
              role="region"
              aria-label="Estimated bulk team footwear size breakdown"
              tabIndex={0}
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted/60">
                    <th className="border-b px-3 py-2.5 text-left font-semibold">
                      {TEAM_SYSTEM_LABELS[teamSystem]} Size
                    </th>
                    <th className="border-b px-3 py-2.5 text-left font-semibold">
                      Cross-ref (US / EU / mm)
                    </th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">Ratio</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">Base</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">Spares</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">Order pairs</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.rows.map((row) => (
                    <tr
                      key={row.mm}
                      className="border-b last:border-b-0 odd:bg-background even:bg-muted/20"
                    >
                      <td className="px-3 py-2 font-bold tabular-nums text-foreground">
                        {TEAM_SYSTEM_LABELS[teamSystem]} {row.size}
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">
                        US {row.usMen} · EU {row.eu} · UK {row.uk} ({row.mm} mm)
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        {row.percent}%
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.basePairs}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        +{row.sparePairs}
                      </td>
                      <td className="px-3 py-2 text-right font-bold tabular-nums text-foreground">
                        {row.orderPairs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {rfqError ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {rfqError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleBulkRfq}
                  disabled={submittingRfq}
                  data-source="tool-size-guide-bulk-rfq"
                  className="inline-flex min-h-11 items-center gap-2 rounded-none bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  {submittingRfq
                    ? 'Preparing RFQ draft…'
                    : `Send ${breakdown.totalOrder.toLocaleString('en-US')} pairs breakdown to RFQ`}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  href="/tools/footwear-size-allocation"
                  data-source="tool-size-guide-custom-allocator"
                  className="inline-flex min-h-11 items-center gap-2 rounded-none border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  Customize per model / Export Excel
                </Link>
              </div>
              <p className="text-xs text-muted-foreground">
                China factory direct · Mixed-size cartons &amp; OEM branding available
              </p>
            </div>
          </div>
        ) : (
          <div className="rounded-none border border-dashed bg-background p-5 text-center text-sm text-muted-foreground">
            Enter a team size (1–50,000 workers) to generate a bulk size breakdown for RFQ.
          </div>
        )}
      </section>
    </div>
  )
}
