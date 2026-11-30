import assert from 'node:assert/strict'
import test from 'node:test'
import { calculatePlan, defaultAssumptions, exportPlanCsv, selectPresetItems } from './calculation'
import { PLANNING_PRESETS, type PlanningPreset } from './data'

const expected: Record<PlanningPreset['role'], { item: string; monthly: number }> = {
  construction: { item: 'hard-hat', monthly: 2.2 },
  mining: { item: 'hard-hat', monthly: 7.68 },
  warehouse: { item: 'safety-boots', monthly: 2.4192 },
}

for (const preset of PLANNING_PRESETS) {
  test(`${preset.role} selects the specified items, calculates quantities and exports the edited plan`, () => {
    const assumptions = selectPresetItems(defaultAssumptions(), preset.items)
    const workers = String(preset.workers)
    const plan = calculatePlan(workers, preset.role, preset.shift, preset.exposure, assumptions)
    assert.equal(plan.valid, true)
    assert.deepEqual(plan.rows.map(row => row.key).sort(), [...preset.items].sort())
    const reference = expected[preset.role]
    const row = plan.rows.find(item => item.key === reference.item)
    assert.ok(row)
    assert.ok(Math.abs(row.monthlyQty - reference.monthly) < 1e-10)
    assert.equal(row.monthlyPurchase, Math.ceil(reference.monthly))

    assumptions[row.key].pack = '12'
    const csv = exportPlanCsv(workers, preset.role, preset.shift, preset.exposure, assumptions, '2026-11-30')
    assert.ok(csv)
    assert.ok(csv.includes(`"Workers","${workers}"`))
    assert.ok(csv.includes(`"Industry","${plan.roleMeta.label}"`))
    assert.ok(csv.split('\r\n').some(line => line.startsWith(`"${row.name}"`) && line.includes(`"12","${reference.monthly.toFixed(4)}"`)))
  })
}

test('switching examples only changes item inclusion and keeps user-entered values', () => {
  const original = defaultAssumptions()
  original['safety-boots'] = { enabled: false, usage: '6', pack: '10', price: '48' }
  const selected = selectPresetItems(original, ['safety-boots'])
  assert.deepEqual(selected['safety-boots'], { enabled: true, usage: '6', pack: '10', price: '48' })
  assert.equal(original['safety-boots'].enabled, false)
  const next = selectPresetItems(selected, ['hi-vis'])
  assert.deepEqual(next['safety-boots'], original['safety-boots'])
  assert.equal(next['hi-vis'].enabled, true)
  assert.equal(selected['hi-vis'].enabled, false)
})
