'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { Link, useRouter } from '@/i18n/navigation'

import { useMemo, useState } from 'react'
import { ArrowRight, MoveHorizontal, Users } from 'lucide-react'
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
import { fillToolMessage } from '@/lib/tool-copy'
import { calculateAllocation, type AllocationInputRow } from '@/lib/footwear-size-allocation'
import { saveFootwearInquiry } from '@/lib/footwear-size-inquiry'
import theme from '../tools-theme.module.css'
import { SingleSizeConverter } from './single-size-converter'
import styles from './size-converter.module.css'
import {
  TEAM_SIZING_PROFILES,
  buildTeamSizeBreakdown,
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

export function SizeConverter() {
  const { labels, text, locale } = useToolCopy()
  const router = useRouter()
  const [teamCountInput, setTeamCountInput] = useState('50')
  const [teamSystem, setTeamSystem] = useState<TeamSizingSystem>('eu')
  const [profileId, setProfileId] = useState<TeamSizingProfileId>('standard-industrial')
  const [sparePercent, setSparePercent] = useState<number>(5)
  const [rfqError, setRfqError] = useState<string | null>(null)
  const [submittingRfq, setSubmittingRfq] = useState(false)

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
      const crew = profileId === 'mixed-workforce' ? labels.mixedCrew : labels.standardCrew
      const inputRows: AllocationInputRow[] = breakdown.rows.map((row, idx) => ({
        id: `size-guide-${idx}`,
        model: fillToolMessage(labels.sizeEstimatedModel, crew),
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

      const handoffUrl = saveFootwearInquiry(plan, locale)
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
    <div className={styles.workbench}>
      <SingleSizeConverter onTeamSystem={next => {
        setTeamSystem(next)
        setRfqError(null)
      }} />
      <section aria-labelledby="bulk-team-sizing-heading" data-tool-results className={`${theme.panel} ${styles.team}`}>
        <div className={styles.head}>
          <span className={styles.icon}><Users size={21} aria-hidden="true" /></span>
          <h2 id="bulk-team-sizing-heading" tabIndex={-1}>{labels.sizeByTeam}</h2>
        </div>
        <p className={styles.intro}>{labels.sizeTeamHint}</p>
        <div className={styles.controls}>
          <div className="space-y-2">
            <Label htmlFor="team-headcount">{labels.crewSizeWorkers}</Label>
            <Input
              id="team-headcount"
              value={teamCountInput}
              onChange={(e) => {
                setTeamCountInput(e.target.value)
                setRfqError(null)
              }}
              placeholder={labels.eG50}
              inputMode="numeric"
              aria-invalid={!parsedTeamSize}
              aria-describedby={!parsedTeamSize ? 'team-error' : undefined}
            />
            <div className={styles.presets}>
              {TEAM_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTeamCountInput(String(preset))
                    setRfqError(null)
                  }}
                  aria-pressed={parsedTeamSize === preset}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team-size-system">{labels.quoteSizeSystem}</Label>
            <Select
              value={teamSystem}
              onValueChange={(v: TeamSizingSystem) => {
                setTeamSystem(v)
                setRfqError(null)
              }}
            >
              <SelectTrigger id="team-size-system">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="eu">{labels.eu3847}</SelectItem>
                <SelectItem value="usMen">{labels.usMenAposS513}</SelectItem>
                <SelectItem value="uk">{labels.uk412}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="team-crew-profile">{labels.crewSizeCurve}</Label>
            <Select
              value={profileId}
              onValueChange={(v: TeamSizingProfileId) => {
                setProfileId(v)
                setRfqError(null)
              }}
            >
              <SelectTrigger id="team-crew-profile">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEAM_SIZING_PROFILES.map((profile) => (
                  <SelectItem key={profile.id} value={profile.id}>
                    {text(profile.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label id="spare-label">{labels.spareStockBuffer}</Label>
            <div className={styles.choices} role="group" aria-labelledby="spare-label">
              {SPARE_OPTIONS.map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => {
                    setSparePercent(pct)
                    setRfqError(null)
                  }}
                  aria-pressed={sparePercent === pct}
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
            <dl className={styles.summary} aria-live="polite" aria-atomic="true">
              <div><dt>{labels.baseCrewPairs}</dt><dd>{breakdown.totalBase.toLocaleString(locale)}</dd></div>
              <div><dt>{labels.spareBuffer}{sparePercent}%)</dt><dd>+{breakdown.totalSpares.toLocaleString(locale)}</dd></div>
              <div><dt>{labels.totalRfqPairs}</dt><dd>{breakdown.totalOrder.toLocaleString(locale)}</dd></div>
            </dl>
            {sparePercent > 0 && <p className={styles.intro}>{labels.sizeSpareNote}</p>}
            <p className={styles.scrollHint} id="size-table-hint">
              <MoveHorizontal size={16} aria-hidden="true" />{labels.sizeTableScroll}
            </p>
            <div
              className={styles.orderTable}
              role="region"
              aria-label={labels.estimatedBulkTeamFootwearSizeBreakdown}
              aria-describedby="size-table-hint"
              tabIndex={0}
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted/60">
                    <th className="border-b px-3 py-2.5 text-left font-semibold">
                      {text(TEAM_SYSTEM_LABELS[teamSystem])} {labels.size}</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">{labels.orderPairs}</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">{labels.base}</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">{labels.spares}</th>
                    <th className="border-b px-3 py-2.5 text-right font-semibold">{labels.ratio}</th>
                    <th className="border-b px-3 py-2.5 text-left font-semibold">{labels.crossRefUsEuMm}</th>
                  </tr>
                </thead>
                <tbody>
                  {breakdown.rows.map((row) => (
                    <tr
                      key={row.mm}
                      className="border-b last:border-b-0 odd:bg-background even:bg-muted/20"
                    >
                      <td className="px-3 py-2 font-bold tabular-nums text-foreground">
                        {text(TEAM_SYSTEM_LABELS[teamSystem])} {row.size}
                      </td>
                      <td className={styles.order}>
                        <span aria-hidden="true" style={{ width: `${100 * row.orderPairs / breakdown.totalOrder}%` }} />
                        {row.orderPairs}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.basePairs}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        +{row.sparePairs}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                        {row.percent}%
                      </td>
                      <td className="px-3 py-2 text-xs text-muted-foreground tabular-nums">
                        US {text(row.usMen)} {labels.eu} {text(row.eu)} {labels.uk} {text(row.uk)} ({row.mm} mm)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {rfqError ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {text(rfqError)}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className={styles.actions}>
                <button
                  type="button"
                  onClick={handleBulkRfq}
                  disabled={submittingRfq}
                  data-source="tool-size-guide-bulk-rfq"
                  className="inline-flex min-h-11 items-center gap-2 rounded-none bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  {text(submittingRfq
                    ? 'Preparing RFQ draft…'
                    : `Send ${breakdown.totalOrder.toLocaleString(locale)} pairs breakdown to RFQ`)}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Link
                  href="/tools/footwear-size-allocation"
                  data-source="tool-size-guide-custom-allocator"
                  className="inline-flex min-h-11 items-center gap-2 rounded-none border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
                >{labels.customizePerModelExportExcel}</Link>
              </div>
              <p className="text-xs text-muted-foreground">{labels.chinaFactoryDirectMixedSizeCartonsAmpOem}</p>
            </div>
          </div>
        ) : (
          <div className={styles.help} id="team-error" role="status">{labels.enterATeamSize150000Workers}</div>
        )}
      </section>
    </div>
  )
}
