import { Lab, roads, machines } from './simulation'
import { rad } from './acoustics'
import { Activity, ChevronRight, Radio, AudioLines } from 'lucide-react'

export function Radar({ lab: l }: { lab: Lab }) {
  const d = l.detector
  const active = l.active
  const a = active ? d.bearing! : (l.time * 59) % 360
  const r = Math.min(76, d.range * 2.72)
  const color = l.industrial && active ? '#ff796e' : '#44efd2'
  return (
    <svg className="radar" viewBox="-105 -105 210 210" aria-label="Acoustic direction radar">
      <defs>
        <radialGradient id="fade">
          <stop stopColor={color} stopOpacity=".17" />
          <stop offset="1" stopColor={color} stopOpacity=".04" />
        </radialGradient>
        <linearGradient id="sweep" x1="0" x2="1" y1="0" y2="0">
          <stop stopColor={color} stopOpacity="0" />
          <stop offset="1" stopColor={color} stopOpacity=".43" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3.1" />
        </filter>
      </defs>
      <circle r="83" fill="url(#fade)" stroke={color} strokeOpacity=".39" />
      {[20, 40, 60, 77].map((r) => (
        <circle
          key={r}
          r={r}
          stroke={color}
          strokeOpacity=".235"
          strokeDasharray={r === 77 ? undefined : '2 2'}
          fill="none"
        />
      ))}
      {Array.from({ length: 72 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 5 + ')'}
          d={i % 3 === 0 ? 'M0 -83v6' : 'M0 -83v2'}
          stroke={color}
          opacity={i % 3 === 0 ? 0.6 : 0.31}
        />
      ))}
      <path
        d="M-78 0H78M0-78V78M-55-55L55 55M55-55L-55 55"
        stroke={color}
        opacity=".22"
        strokeWidth=".8"
      />
      {l.industrial &&
        machines.map((m, i) => (
          <circle
            key={i}
            cx={(m.x - l.sensor.x) * 2.72}
            cy={(m.z - l.sensor.z) * 2.72}
            r="2.35"
            fill="#93aaa9"
          />
        ))}
      <g transform={'rotate(' + a + ')'}>
        <path
          d={active ? 'M0 0L-16-80A82 82 0 0 1 16-80Z' : 'M0 0L-77-28A82 82 0 0 1 0-82Z'}
          fill={active ? color : 'url(#sweep)'}
          opacity={active ? 0.17 : 1}
        />
        <path d="M0 0V-82" stroke={color} strokeWidth="1.6" />
        {active && (
          <>
            <circle cy={-r} r="11" fill={color} opacity=".3" />
            <circle cy={-r} r="4.8" fill={color} stroke="white" strokeWidth="1" />
          </>
        )}
      </g>
      <circle r="8" fill={color} filter="url(#glow)" />
      <circle r="4" fill="white" />
      <circle r="8" stroke={color} fill="none" />
      {roads.map((s, i) => (
        <text
          key={s}
          x={96 * Math.sin(i * 90 * rad)}
          y={-96 * Math.cos(i * 90 * rad) + 4}
          fontSize="11"
          fontWeight="600"
          textAnchor="middle"
          fill={i ? '#b2c0cb' : '#f4ffff'}
        >
          {s[0]}
        </text>
      ))}
    </svg>
  )
}
function Spectrum({ l }: { l: Lab }) {
  const d = l.detector
  return (
    <svg
      className="wave"
      viewBox="0 0 320 42"
      preserveAspectRatio="none"
      aria-label="Simulated acoustic spectrum"
    >
      {Array.from({ length: 88 }, (_, i) => {
        const v = d.bins[Math.floor((i * d.bins.length) / 88)]
        const h = Math.min(
          41,
          3 +
            Math.pow(Math.sin(i * 0.29 + 3 * l.time) + Math.cos(i * 0.13 - l.time * 5), 2) * 3.5 +
            v * 25,
        )
        return (
          <rect
            key={i}
            x={i * 3.64}
            width="1.94"
            y={(42 - h) / 2}
            height={h}
            rx="1"
            fill="currentColor"
            opacity={0.54 + 0.45 * Math.abs(Math.cos(i * 0.41))}
          />
        )
      })}
    </svg>
  )
}
export function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
export function Monitor({ l, open }: { l: Lab; open: () => void }) {
  const d = l.detector
  const source = l.active
    ? l.industrial
      ? l.candidates.map((i) => machines[i].id).join(', ') || 'Unclear'
      : roads[l.identified >= 0 ? l.identified : l.approach]
    : '—'
  return (
    <button
      className={'monitor panel ' + (l.active && l.industrial ? 'alert' : '')}
      onClick={open}
      title="Open acoustic diagnostics"
    >
      <Radar lab={l} />
      <div className="readout">
        <div className="eyebrow">
          <Radio size={15} />
          {l.active ? (l.industrial ? 'Acoustic anomaly' : 'Siren detected') : 'Acoustic monitor'}
          <ChevronRight className="end" size={16} />
        </div>
        <div className="status">
          {l.status}
          {!l.industrial && l.status === 'Listening' && <span className="dots">...</span>}
        </div>
        <Spectrum l={l} />
        <div className="metrics">
          <Metric label="Bearing" value={l.active ? (Math.round(d.bearing!) % 360) + '°' : '—'} />
          <Metric label={l.industrial ? 'Machine' : 'Approach'} value={source} />
          <Metric
            label={l.industrial ? 'Anomaly' : 'Siren score'}
            value={(100 * d.score).toFixed(0) + '%'}
          />
        </div>
      </div>
    </button>
  )
}
export function Diagnostics({ l }: { l: Lab }) {
  const d = l.detector
  return (
    <>
      <p className="notice">
        Simulated inference uses synthetic frequency bands, a 12-neuron spiking layer and a
        threshold. Scores show signal strength and spike activity, not trained model accuracy.
      </p>
      <h3>
        <AudioLines /> Microphone array
      </h3>
      <div className="smalltext">8.5 × 9.5 cm · 32 kHz · Delays relative to channel 1</div>
      <div className="bars">
        {d.levels.map((v, i) => (
          <div key={i}>
            <span>CH 0{i + 1}</span>
            <div>
              <b style={{ width: v * 100 + '%' }} />
            </div>
            <span>{l.active ? d.delays[i].toFixed(1) + ' µs' : '—'}</span>
          </div>
        ))}
      </div>
      <div className="metrics">
        <Metric label="Estimate" value={l.active ? d.bearing!.toFixed(1) + '°' : '—'} />
        <Metric label="True bearing" value={l.active ? d.actual.toFixed(1) + '°' : '—'} />
        <Metric label="Sim. range" value={l.active ? d.range.toFixed(1) + ' m' : '—'} />
      </div>
      <h3>
        <Activity /> Spike activity
      </h3>
      <svg className="spikes" viewBox="0 0 360 76">
        {d.spikes.map((col, i) =>
          col.map((v, j) =>
            v ? (
              <rect
                key={i + '-' + j}
                x={(60 - d.spikes.length + i) * 6}
                y={j * 6 + 3}
                width="2"
                height="4"
                rx="1"
                fill="#46e8cb"
              />
            ) : null,
          ),
        )}
      </svg>
      <div className="metrics">
        <Metric label="Detection" value={l.latency ? l.latency.toFixed(2) + ' s' : '—'} />
        {!l.industrial ? (
          <>
            <Metric
              label="Priority delay"
              value={l.response ? l.response.toFixed(1) + ' s' : '—'}
            />
            <Metric
              label="Stopped time"
              value={l.ev || l.passed ? l.wait.toFixed(1) + ' s' : '—'}
            />
          </>
        ) : (
          <>
            <Metric label="Sensor X" value={l.sensor.x.toFixed(1) + ' m'} />
            <Metric label="Sensor Z" value={l.sensor.z.toFixed(1) + ' m'} />
          </>
        )}
      </div>
    </>
  )
}
