import React, { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CarFront,
  Factory,
  Settings2,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Plus,
  Minus,
  Scan,
  Layers,
  AudioLines,
  ChevronRight,
  ArrowUpRight,
  Activity,
  RadioTower,
  Siren,
  TrafficCone,
  X,
  Fan,
  Droplets,
  Move,
  Focus,
  TriangleAlert,
  Square,
  History,
  MapPin,
  SlidersHorizontal,
  Crosshair,
} from 'lucide-react'
import {
  Lab,
  roads,
  emergency,
  machines,
  faultNames,
  clock,
  type Scene,
  type Vehicle,
  stepSize,
} from './simulation'
import { World } from './renderer'
import { Mixer } from './audio'
import { VehicleArt } from './Vehicles'
import { Monitor, Diagnostics } from './Telemetry'
import './style.css'

function Tool({
  title,
  onClick,
  children,
  active = false,
}: {
  title: string
  onClick: () => void
  children: React.ReactNode
  active?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={'tool ' + (active ? 'active' : '')}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
function Traffic({ l, w }: { l: Lab; w: World | null }) {
  const c = l.ev
  return (
    <>
      <section className="panel dispatch">
        <div className="row">
          <h3>
            <Siren />
            Emergency dispatch
          </h3>
          {l.placing && !l.demo ? (
            <button className="link" onClick={() => (l.placing = null)}>
              Cancel
            </button>
          ) : (
            <span className="smalltext">
              {c ? 'In transit' : l.state !== 'Normal' ? 'Restoring signals' : 'Select a vehicle'}
            </span>
          )}
        </div>
        {l.placing && !l.demo ? (
          <div className="placement">
            <span>Choose an approach for the {l.placing.toLowerCase()}</span>
            <div>
              {roads.map((r, i) => (
                <button key={r} onClick={() => l.dispatch(l.placing!, i)}>
                  {r}
                </button>
              ))}
            </div>
          </div>
        ) : c ? (
          <div className="enroute">
            <VehicleArt fire={c.ev === 'Fire engine'} />
            <div>
              <b>{c.ev}</b>
              <span>
                {roads[c.road]} approach · {Math.round(c.speed * 3.6)} km/h
              </span>
            </div>
            <Tool
              active={w?.follow}
              title="Follow vehicle"
              onClick={() => {
                if (w) w.follow ? w.reset() : (w.follow = true)
              }}
            >
              <Focus />
            </Tool>
            <Tool
              title="Remove vehicle"
              onClick={() => {
                l.demo = false
                l.cancel()
              }}
            >
              <X />
            </Tool>
          </div>
        ) : (
          <div className="options">
            {emergency.map((kind, i) => (
              <button
                key={kind}
                disabled={l.demo || l.state !== 'Normal'}
                onClick={() => {
                  l.placing = kind
                  if (w) w.reset()
                }}
              >
                <VehicleArt fire={!!i} />
                <span>{kind}</span>
                <ArrowUpRight />
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="panel signals">
        <div className="row">
          <h3>
            <TrafficCone />
            Traffic signals
          </h3>
          <span className={'smalltext ' + (l.state !== 'Normal' ? 'accent' : '')}>
            {l.state === 'Normal'
              ? 'Normal cycle'
              : l.state === 'Priority'
                ? 'Emergency priority'
                : l.state}
          </span>
        </div>
        <div className="signal-grid">
          {roads.map((r, i) => (
            <div key={r} className="signal" title={l.queue(i) + ' vehicles waiting'}>
              <span>{r}</span>
              <div>
                <div className="light">
                  {['red', 'amber', 'green'].map((k) => (
                    <i key={k} className={l.signal(i) === k ? k : ''} />
                  ))}
                </div>
                <b>{l.countdown(i)}</b>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
function Industrial({ l, w }: { l: Lab; w: World | null }) {
  const m = machines[l.selected]
  const active = l.fault >= 0
  return (
    <>
      <section className="panel machines">
        <div className="row">
          <h3>
            <Factory />
            Machine floor
          </h3>
          <button
            className="link"
            onClick={() => {
              l.moving = !l.moving
              w?.reset()
            }}
          >
            <Move size={15} />
            {l.moving ? 'Cancel move' : 'Move sensor'}
          </button>
        </div>
        <div className="units">
          {machines.map((u, i) => (
            <button
              key={i}
              className={
                (l.selected === i ? 'selected ' : '') + (l.candidates.includes(i) ? 'faulty' : '')
              }
              onClick={() => {
                l.selected = i
                l.moving = false
              }}
            >
              {u.kind === 'Fan' ? <Fan /> : <Droplets />}
              <span>
                <b>{u.id}</b>
                {u.kind}
              </span>
              <i className={l.fault === i && l.isolated ? 'off' : ''} />
            </button>
          ))}
        </div>
      </section>
      <section className="panel fault">
        <div className="row">
          <h3>
            <SlidersHorizontal />
            Fault controls
          </h3>
          <button className="link" onClick={() => w?.focus(m)}>
            <Crosshair size={15} />
            Focus {m.id}
          </button>
        </div>
        {active ? (
          <div className="faultrow">
            <div className="faultsummary">
              <TriangleAlert size={17} />
              <b>{machines[l.fault].id}</b> {faultNames[machines[l.fault].kind][l.faultType]}
            </div>
            <div className="actions">
              {!l.acknowledged && l.active && (
                <button
                  onClick={() => {
                    l.acknowledged = true
                    l.log('Maintenance notified')
                  }}
                >
                  Acknowledge
                </button>
              )}
              {!l.isolated && (
                <button
                  onClick={() => {
                    l.isolated = true
                    l.log('Machine isolated')
                    l.demo = false
                  }}
                >
                  Isolate
                </button>
              )}
              <button
                className="primary"
                onClick={() => {
                  l.repair()
                  l.demo = false
                }}
              >
                Repair {machines[l.fault].id}
              </button>
            </div>
          </div>
        ) : (
          <div className="actions">
            <select
              aria-label="Fault type"
              value={l.faultType}
              onChange={(e) => (l.faultType = +e.target.value)}
            >
              {faultNames[m.kind].map((f, i) => (
                <option value={i} key={f}>
                  {f}
                </option>
              ))}
            </select>
            <select
              aria-label="Fault severity"
              value={l.severity}
              onChange={(e) => (l.severity = +e.target.value)}
            >
              {['Mild', 'Moderate', 'Severe'].map((f, i) => (
                <option value={i} key={f}>
                  {f}
                </option>
              ))}
            </select>
            <button disabled={l.demo} className="inject" onClick={() => l.inject()}>
              Inject fault
            </button>
          </div>
        )}
      </section>
    </>
  )
}
type Dialog = 'Settings' | 'Event log' | 'Acoustic diagnostics' | 'Run demo' | null
function Slider({
  label,
  value,
  change,
  min = 0,
  max = 1,
}: {
  label: string
  value: number
  change: (v: number) => void
  min?: number
  max?: number
}) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step=".01"
        onChange={(e) => change(+e.target.value)}
      />
      <b>{Math.round(value * 100)}%</b>
    </label>
  )
}
function App() {
  const [l, setLab] = useState(() => new Lab())
  const [audio] = useState(() => new Mixer())
  const [dlg, dialog] = useState<Dialog>(null)
  const [failure, fail] = useState('')
  const [, refresh] = useState(0)
  const render = () => refresh((n) => n + 1)
  const world = useRef<World | null>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const pins = useRef<HTMLDivElement>(null)
  const state = useRef(l)
  state.current = l
  const [quality, setQuality] = useState(1)
  const [labels, setLabels] = useState(true)
  const [vision, setVision] = useState(false)
  const [isFull, full] = useState(false)
  const [top, setTop] = useState(false)
  const [error, setError] = useState('')
  const w = world.current
  const restart = (scene: Scene = l.scene, auto?: Vehicle | 'Fan' | 'Pump') => {
    const n = new Lab(scene)
    n.noise = l.noise
    n.threshold = l.threshold
    n.density = l.density
    if (auto) {
      n.demo = true
      if (auto === 'Fan' || auto === 'Pump') n.selected = auto === 'Fan' ? 4 : 3
      else n.placing = auto
    }
    setLab(n)
    setTop(false)
    dialog(null)
  }
  const sound = async () => {
    try {
      await audio.toggle()
      render()
    } catch {
      setError('Enable sound in your browser, then try again.')
    }
  }
  useEffect(() => () => audio.dispose(), [audio])
  useLayoutEffect(() => {
    let obj: World
    try {
      obj = new World(canvas.current!, pins.current!, state.current, render)
      world.current = obj
      obj.draw(state.current, true)
      render()
      fail('')
    } catch (e) {
      console.error(e)
      fail(
        '3D view needs WebGL 2. Enable graphics acceleration or open this demo in a current Chrome or Edge browser.',
      )
      return
    }
    let id = 0,
      last = performance.now(),
      previous = 0,
      lag = 0,
      prevLab = state.current
    const draw = (now: number) => {
      const lab = state.current
      if (lab !== prevLab) {
        lag = 0
        prevLab = lab
      }
      if (!lab.paused) lag += Math.min(0.22, (now - last) / 1000) * lab.speed
      last = now
      while (lag >= stepSize) {
        lab.tick()
        lag -= stepSize
      }
      obj.draw(lab)
      if (now - previous >= 66) {
        previous = now
        audio.update(lab, obj.cameraState)
        render()
      }
      id = requestAnimationFrame(draw)
    }
    id = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(id)
      obj.dispose()
      world.current = null
    }
  }, [l.scene])
  useLayoutEffect(() => {
    if (world.current) Object.assign(world.current, { quality, showLabels: labels, vision })
  })
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        dialog(null)
        l.moving = false
        if (!l.demo) l.placing = null
      }
      if (e.code === 'Space' && !dlg && e.target === document.body) {
        e.preventDefault()
        l.paused = !l.paused
      }
      render()
    }
    const change = () => full(!!document.fullscreenElement)
    document.addEventListener('keydown', keys)
    document.addEventListener('fullscreenchange', change)
    return () => {
      document.removeEventListener('keydown', keys)
      document.removeEventListener('fullscreenchange', change)
    }
  }, [l, dlg])
  const tip = l.demo
    ? l.caption
    : l.moving
      ? w?.hint || 'Click a clear area to place the sensor'
      : l.placing
        ? w?.hint || 'Select a highlighted lane or direction'
        : l.industrial && l.active && l.candidates.length !== 1
          ? 'Move the sensor to check the source'
          : null
  const focusTitle = l.industrial ? 'Maintenance control room' : 'Police control room'
  return (
    <div className="app" onClick={render} onChange={render}>
      <header>
        <div className="brand">
          <div className="logomark">
            {[9, 21, 32, 17, 26, 13, 6].map((h, i) => (
              <i key={i} style={{ height: h }} />
            ))}
          </div>
          SONAR<span>Acoustic Simulator</span>
        </div>
        <nav>
          {(['Traffic', 'Industrial'] as Scene[]).map((s, i) => (
            <button
              className={l.scene === s ? 'current' : ''}
              key={s}
              onClick={() => {
                if (l.scene !== s) restart(s)
              }}
            >
              {i ? <Factory /> : <CarFront />}
              {s}
            </button>
          ))}
        </nav>
        <div className="settings">
          <button className={'sound ' + (audio.enabled ? 'enabled' : '')} onClick={sound}>
            {audio.enabled ? <Volume2 /> : <VolumeX />}
            <span>Sound {audio.enabled ? 'on' : 'off'}</span>
          </button>
          <Tool title="Settings" onClick={() => dialog('Settings')}>
            <Settings2 />
          </Tool>
          <Tool
            title="Fullscreen"
            onClick={async () => {
              try {
                await (document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen())
              } catch {
                setError('Open the standalone HTML to use fullscreen.')
              }
            }}
          >
            {isFull ? <Minimize /> : <Maximize />}
          </Tool>
        </div>
      </header>
      <main>
        <div
          className={
            'viewport ' + (vision ? 'vision ' : '') + (l.placing || l.moving ? 'picking' : '')
          }
        >
          <canvas key={l.scene} aria-label={l.scene + ' 3D simulation'} ref={canvas} />
          <div className="pins" ref={pins} />
          {failure && <div className="failure">{failure}</div>}
          <div className="live hud">
            <i className={l.paused ? 'off' : ''} />
            {l.paused ? 'Paused' : 'Live'}
            <span>{clock(l.time)}</span>
          </div>
          <div className="hud camera">
            <Tool title="Zoom in" onClick={() => w?.zoom(1.2)}>
              <Plus />
            </Tool>
            <Tool title="Zoom out" onClick={() => w?.zoom(1 / 1.2)}>
              <Minus />
            </Tool>
            <Tool
              title={top ? 'Isometric view' : 'Top view'}
              active={top}
              onClick={() => {
                top ? w?.reset() : w?.top()
                setTop(!top)
              }}
            >
              <Layers />
            </Tool>
            <Tool
              title="Reset camera"
              onClick={() => {
                w?.reset()
                setTop(false)
              }}
            >
              <Scan />
            </Tool>
          </div>
          {tip && (
            <div className="hud hint">
              {l.demo ? <Activity /> : <MapPin />}
              {tip}
            </div>
          )}
          <div className="hud transport">
            <Tool title={l.paused ? 'Resume' : 'Pause'} onClick={() => (l.paused = !l.paused)}>
              {l.paused ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
            </Tool>
            <button
              title="Change speed"
              className="speed"
              onClick={() => (l.speed = l.speed === 2 ? 0.5 : l.speed * 2)}
            >
              {l.speed}×
            </button>
            <Tool title="Restart simulation" onClick={() => restart()}>
              <RotateCcw />
            </Tool>
            <span className="divider" />
            <button
              className={'acoustic ' + (vision ? 'active' : '')}
              onClick={() => setVision(!vision)}
            >
              <AudioLines />
              Acoustic vision
            </button>
          </div>
        </div>
        <aside>
          <div className="title">
            <div>
              <div className="eyebrow">
                <i />
                {l.industrial ? 'Factory 01' : 'Junction 01'}
                <span>/</span>Simulated SNN
              </div>
              <h1>{focusTitle}</h1>
            </div>
            <button className="primary" onClick={() => (l.demo ? restart() : dialog('Run demo'))}>
              {l.demo ? <Square fill="currentColor" /> : <Play fill="currentColor" />}
              {l.demo ? 'Stop demo' : 'Run demo'}
            </button>
          </div>
          <Monitor l={l} open={() => dialog('Acoustic diagnostics')} />
          {l.industrial ? <Industrial l={l} w={w} /> : <Traffic l={l} w={w} />}
          <button className="log panel" onClick={() => dialog('Event log')}>
            <History />
            <b>Event log</b>
            <span className="lasttime">{clock(l.logs[0].t)}</span>
            <span className="last">{l.logs[0].msg}</span>
            <ChevronRight className="end" />
          </button>
        </aside>
      </main>
      {error && (
        <button className="error" onClick={() => setError('')}>
          {error} <X size={15} />
        </button>
      )}
      {dlg && (
        <div className="scrim" onClick={() => dialog(null)}>
          <section
            className="dialog panel"
            role="dialog"
            aria-modal="true"
            aria-label={dlg}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row">
              <h2>{dlg}</h2>
              <Tool title="Close" onClick={() => dialog(null)}>
                <X />
              </Tool>
            </div>
            {dlg === 'Run demo' && (
              <>
                <p>Choose a live sequence. This starts a fresh simulation.</p>
                <div className="demo-grid">
                  {([...emergency, 'Fan', 'Pump'] as const).map((s, i) => (
                    <button
                      key={s}
                      onClick={() => {
                        if (!audio.context) void sound()
                        restart(i < 2 ? 'Traffic' : 'Industrial', s)
                      }}
                    >
                      {i < 2 ? <VehicleArt fire={i === 1} /> : i === 2 ? <Fan /> : <Droplets />}
                      {s}
                      {i >= 2 ? ' fault' : ''}
                      <Play size={15} />
                    </button>
                  ))}
                </div>
                <p className="smalltext">
                  {!audio.context
                    ? 'The first demo enables sound. Use the speaker control to mute.'
                    : 'The demo keeps your current volume setting.'}
                </p>
              </>
            )}
            {dlg === 'Acoustic diagnostics' && <Diagnostics l={l} />}
            {dlg === 'Event log' && (
              <div className="events">
                {l.logs.map((log, i) => (
                  <div key={i}>
                    <span>
                      {clock(log.t)}.{Math.floor(log.t * 10) % 10}
                    </span>
                    {log.msg}
                  </div>
                ))}
              </div>
            )}
            {dlg === 'Settings' && (
              <>
                <h3>
                  <Volume2 />
                  Audio{' '}
                  <button className="link end" onClick={sound}>
                    {audio.enabled ? 'Mute' : 'Enable sound'}
                  </button>
                </h3>
                <Slider
                  label="Master volume"
                  value={audio.master}
                  change={(v) => (audio.master = v)}
                />
                <Slider
                  label="Ambient sound"
                  value={audio.ambient}
                  change={(v) => (audio.ambient = v)}
                />
                <Slider
                  label="Sirens and faults"
                  value={audio.effects}
                  change={(v) => (audio.effects = v)}
                />
                <label className="pref">
                  Listen from
                  <select
                    value={audio.observer ? 1 : 0}
                    onChange={(e) => (audio.observer = !!+e.target.value)}
                  >
                    <option value="0">Sensor</option>
                    <option value="1">Camera</option>
                  </select>
                </label>
                <h3>
                  <RadioTower />
                  Simulation
                </h3>
                <Slider label="Sensor noise" value={l.noise} change={(v) => (l.noise = v)} />
                <Slider
                  label="Detection threshold"
                  min={0.3}
                  max={0.9}
                  value={l.threshold}
                  change={(v) => (l.threshold = v)}
                />
                {!l.industrial && (
                  <Slider
                    label="Traffic density"
                    min={0.4}
                    max={1.5}
                    value={l.density}
                    change={(v) => (l.density = v)}
                  />
                )}
                <label className="pref">
                  Graphics
                  <select value={quality} onChange={(e) => setQuality(+e.target.value)}>
                    <option value="0">Low</option>
                    <option value="1">Medium</option>
                    <option value="2">High</option>
                  </select>
                </label>
                <label className="pref">
                  Scene labels
                  <input
                    type="checkbox"
                    checked={labels}
                    onChange={(e) => setLabels(e.target.checked)}
                  />
                </label>
                <p className="notice">
                  Drag to orbit, scroll to zoom, and Shift-drag to pan. Click the acoustic monitor
                  for array delays and spike activity.
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
