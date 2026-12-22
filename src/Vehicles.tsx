// Side illustrations for the two dispatch controls.
export function VehicleArt({ fire = false }: { fire?: boolean }) {
  const id = fire ? 'fire' : 'med'
  return (
    <svg className="art" viewBox="0 0 204 92" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'paint'} x1="0" y1="0" x2="0.15" y2="1">
          <stop stopColor={fire ? '#ff6458' : '#fff'} />
          <stop offset=".56" stopColor={fire ? '#f23c39' : '#f0f5f9'} />
          <stop offset="1" stopColor={fire ? '#bb2525' : '#b3c1cd'} />
        </linearGradient>
        <linearGradient id={id + 'window'} x2=".8" y2="1">
          <stop stopColor="#21354a" />
          <stop offset="1" stopColor="#6094ad" />
        </linearGradient>
      </defs>
      <ellipse cx="103" cy="81" rx="94" ry="6" fill="#040811" opacity=".6" />
      <path d="M18 49H186V72H18Z" fill="#111925" />
      <path
        d="M127 23H152Q159 23 162 29L174 46L187 49Q193 51 193 57V69H125Z"
        fill={'url(#' + id + 'paint)'}
      />
      <path d="M135 28H154L166 46H135Z" fill={'url(#' + id + 'window)'} />
      <path d="M151 28H155L167 46H161Z M138 28H144L154 46H149Z" fill="#b0def5" opacity=".36" />
      <path d="M156 26L162 29L174 46H169Z" fill="#172d3d" />
      <path d="M133 21H154" stroke="#243449" strokeWidth="4" />
      <path d="M135 19V15H144V19" fill="#ff4549" />
      <path d="M144 19V15H152V19" fill="#399eff" />
      <path d="M136 51H143" stroke="#263340" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="184" y="55" width="10" height="6" rx="1" fill="#ffe5a0" />
      <rect x="11" y="18" width="117" height="50" rx="4" fill={'url(#' + id + 'paint)'} />
      {fire ? (
        <g>
          <rect x="18" y="13" width="101" height="5" rx="2" fill="#822429" />
          <path d="M12 6H127M12 13H127" stroke="#fbecd0" strokeWidth="2.6" />
          {Array.from({ length: 13 }, (_, i) => (
            <path key={i} d={'M' + (14 + i * 9) + ' 7v6'} stroke="#cfcfcd" strokeWidth="2" />
          ))}
          {[17, 55, 92].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="24"
                width="31"
                height="30"
                rx="1"
                fill="#9faeb9"
                stroke="#ad2724"
                strokeWidth="1.6"
              />
              {[28, 33, 38, 43, 48].map((y) => (
                <path
                  key={y}
                  d={'M' + (x + 1) + ' ' + y + 'h29'}
                  stroke="#dce6ed"
                  strokeWidth="2"
                />
              ))}
            </g>
          ))}
          <path d="M11 59H185" stroke="#ffdc82" strokeWidth="4" />
          <text x="146" y="56" fontSize="8" fontWeight="900" fill="white">
            FIRE
          </text>
        </g>
      ) : (
        <g>
          <rect x="11" y="51" width="117" height="7" fill="#f3433c" />
          <rect x="128" y="55" width="52" height="5" fill="#ec443d" />
          <path d="M39 23V46M28 34.5H50" stroke="#f03737" strokeWidth="7" />
          <text x="61" y="39" fontSize="9.5" fontWeight="900" fill="#d83332">
            AMBULANCE
          </text>
          <path d="M16 21H29 M108 21H123" stroke="#ff5651" strokeWidth="4" />
          <path d="M16 61H124" stroke="#8095a2" strokeWidth="1.7" />
        </g>
      )}
      <rect x="8" y="65" width="22" height="6" rx="2" fill="#94a1ad" />
      <rect x="176" y="65" width="20" height="6" rx="2" fill="#9aaaba" />
      {(fire ? [33, 65, 161] : [44, 161]).map((x) => (
        <g key={x}>
          <circle cx={x} cy="70" r="14.6" fill="#101925" />
          <circle cx={x} cy="70" r="10.9" fill="#293645" />
          <circle cx={x} cy="70" r="7.2" fill="#b0c1ce" />
          <circle cx={x} cy="70" r="4" fill="#576879" />
          <circle cx={x} cy="70" r="1.9" fill="#dae4e9" />
        </g>
      ))}
    </svg>
  )
}
