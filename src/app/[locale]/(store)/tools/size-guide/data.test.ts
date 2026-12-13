import assert from 'node:assert/strict'
import test from 'node:test'
import { calculateAllocation, type AllocationInputRow } from '@/lib/footwear-size-allocation'
import { buildTeamSizeBreakdown, TEAM_SIZING_PROFILES } from './data'

test('crew profile labels cover the actual EU sizes in each allocation', () => {
  for (const profile of TEAM_SIZING_PROFILES) {
    const { rows } = buildTeamSizeBreakdown(100, 'eu', profile.id, 0)
    const sizes = rows.map(row => Number(row.size))
    assert.ok(profile.label.includes(`EU ${Math.min(...sizes)}–${Math.max(...sizes)}`), profile.label)
  }
})

test('buildTeamSizeBreakdown distributes exact team size and matches calculateAllocation totals', () => {
  for (const teamSize of [17, 50, 100, 250]) {
    const breakdown = buildTeamSizeBreakdown(teamSize, 'eu', 'standard-industrial', 5)
    assert.equal(breakdown.totalBase, teamSize)
    assert.equal(breakdown.totalOrder, breakdown.totalBase + breakdown.totalSpares)

    const inputRows: AllocationInputRow[] = breakdown.rows.map((row, idx) => ({
      id: `row-${idx}`,
      model: 'Safety Boots',
      color: 'Factory Standard',
      system: 'eu',
      size: row.size,
      quantity: String(row.basePairs),
    }))
    const plan = calculateAllocation(inputRows, '5')
    assert.equal(plan.valid, true)
    assert.equal(plan.totals.workers, breakdown.totalBase)
    assert.equal(plan.totals.spares, breakdown.totalSpares)
    assert.equal(plan.totals.order, breakdown.totalOrder)
  }
})

test('buildTeamSizeBreakdown supports US Men and UK systems with mixed workforce profile', () => {
  const usPlan = buildTeamSizeBreakdown(40, 'usMen', 'mixed-workforce', 10)
  assert.equal(usPlan.totalBase, 40)
  assert.ok(usPlan.rows.some((r) => r.size === '5'))
  assert.ok(usPlan.totalSpares >= 4)

  const ukPlan = buildTeamSizeBreakdown(30, 'uk', 'standard-industrial', 0)
  assert.equal(ukPlan.totalBase, 30)
  assert.equal(ukPlan.totalSpares, 0)
  assert.equal(ukPlan.totalOrder, 30)
})
