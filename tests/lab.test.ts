import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Lab, emergency, machines, roads, validSensor } from '../src/simulation'
import { arrivalTimes, estimate, angle, delta } from '../src/acoustics'
function run(l: Lab, n: number) {
  for (let i = 0; i < Math.round(n * 60); i++) l.tick()
}
function safety(l: Lab) {
  const green = roads.map((_, r) => l.signal(r) === 'green')
  assert.ok(!((green[0] || green[2]) && (green[1] || green[3])), 'Conflicting lights')
  const crossing = l.cars.filter((c) => c.s + c.len / 2 > -6.4 && c.s - c.len / 2 < 6.4)
  assert.ok(
    crossing.every((c) => c.road % 2 === crossing[0].road % 2),
    'Crossing collision',
  )
  for (let k = 0; k < 8; k++) {
    const lane = l.cars.filter((c) => 2 * c.road + c.lane === k).sort((a, b) => a.s - b.s)
    for (let j = 1; j < lane.length; j++)
      assert.ok(
        lane[j].s - lane[j - 1].s >= (lane[j].len + lane[j - 1].len) / 2,
        'Rear-end collision',
      )
  }
}
test('Known array bearings across 360 degrees', () => {
  const m = { x: 5, z: -2 }
  for (let i = 0; i < 360; i++) {
    const s = { x: 5 + 12 * Math.cos(i), z: -2 + 12 * Math.sin(i) }
    assert.ok(Math.abs(delta(angle(m, s), estimate(arrivalTimes(m, s)))) < 0.02)
  }
})
test('Normal traffic respects the cycle for 180 s', () => {
  const l = new Lab()
  for (let i = 0; i < 180 * 60; i++) {
    const previouslyStopped = l.cars.filter((c) => c.s + c.len / 2 <= -10.15)
    l.tick()
    assert.ok(!l.active)
    for (const c of previouslyStopped)
      if (l.signal(c.road) !== 'green') assert.ok(c.s + c.len / 2 <= -10.149)
    if (i % 6 === 0) safety(l)
  }
})
for (const kind of emergency)
  for (let r = 0; r < 4; r++) {
    test(kind + ' from ' + roads[r] + ' clears and recovers', () => {
      const l = new Lab()
      run(l, 2)
      l.dispatch(kind, r)
      assert.equal(l.priority, -1)
      run(l, 0.5)
      assert.ok(!l.active)
      run(l, 1)
      assert.ok(l.active)
      assert.equal(l.identified, r)
      for (let i = 0; i < 40 * 60; i++) {
        l.tick()
        if (i % 6 === 0) safety(l)
        if (l.state === 'Priority') assert.equal(l.signal(r), 'green')
      }
      assert.ok(l.response >= 5)
      assert.equal(l.total, 1)
      assert.equal(l.state, 'Normal')
      assert.ok(!l.ev)
    })
  }
for (let i = 0; i < 8; i++) {
  test('Detect, move and repair ' + machines[i].id, () => {
    const l = new Lab('Industrial')
    run(l, 3)
    assert.ok(!l.active)
    l.selected = i
    l.faultType = i % 3
    l.inject()
    run(l, 0.25)
    assert.ok(!l.active)
    run(l, 2)
    assert.equal(l.active, true)
    assert.deepEqual(l.candidates, [i])
    const bearing = l.detector.bearing!
    assert.equal(l.move(machines[i]), false)
    assert.ok(validSensor({ x: 5.4, z: -3.2 }))
    l.move({ x: 5.4, z: -3.2 })
    run(l, 2)
    assert.ok(l.candidates.includes(i))
    assert.ok(Math.abs(delta(bearing, l.detector.bearing!)) > 1)
    l.repair()
    run(l, 2)
    assert.equal(l.active, false)
    assert.equal(l.status, 'All systems healthy')
  })
}
test('Time freezes on pause', () => {
  const l = new Lab()
  l.paused = true
  run(l, 8)
  assert.equal(l.time, 0)
})
test('All four demo choices run to completion without manual input', () => {
  for (const kind of ['Ambulance', 'Fire engine', 'Fan', 'Pump'] as const) {
    const l = new Lab(kind === 'Fan' || kind === 'Pump' ? 'Industrial' : 'Traffic')
    l.demo = true
    if (kind === 'Fan' || kind === 'Pump') l.selected = kind === 'Fan' ? 4 : 3
    else l.placing = kind
    run(l, 3.5)
    assert.equal(l.source?.kind, kind)
    assert.ok(l.active)
    run(l, 35)
    assert.ok(!l.demo && !l.active)
    assert.equal(l.fault, -1)
    assert.equal(l.state, 'Normal')
    if (!l.industrial) assert.equal(l.total, 1)
  }
})
test('Removal during clearance or priority never releases conflicting traffic', () => {
  for (const stop of [2, 4.5, 8]) {
    const l = new Lab()
    l.dispatch('Ambulance', 3)
    run(l, stop)
    l.cancel()
    for (let i = 0; i < 20 * 60; i++) {
      l.tick()
      if (i % 6 === 0) safety(l)
    }
    assert.equal(l.state, 'Normal')
    assert.equal(l.priority, -1)
  }
})
test('Two new observations of a machine use the current sensor position', () => {
  const l = new Lab('Industrial')
  l.inject()
  run(l, 2)
  const previous = l.detector.bearing!
  assert.equal(l.move({ x: 1.5, z: -5.6 }), true)
  assert.equal(l.active, false)
  run(l, 2)
  assert.ok(Math.abs(delta(previous, l.detector.bearing!)) > 10)
  assert.deepEqual(l.candidates, [3])
  l.isolated = true
  run(l, 2)
  assert.ok(!l.active)
})
