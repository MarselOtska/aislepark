export default function Drive({ bay, name }: { bay: number; name: string }) {
  const left = Math.floor((bay - 1) / 6) % 2 === 0;
  const position = ((bay - 1) % 6) + 1;
  return (
    <svg
      className="drive"
      viewBox="0 0 760 490"
      role="img"
      aria-label={`Final aisle preview. Turn ${left ? "left" : "right"} into ${name}, space ${position}.`}
    >
      <defs>
        {Object.entries({
          sky: ["#010805", "#0c302b", "#4ec6a6"],
          road: ["#28423f", "#0f191e", "#030808"],
          metal: ["#f8fffe", "#83a1ae", "#213438"],
          glass: ["#43646b", "#0a1a22", "#020409"],
          paint: ["#a4bfca", "#e9f8ff", "#48626c"],
        }).map(([id, colors]) => (
          <linearGradient key={id} id={id} x2="0" y2="1">
            {colors.map((c, i) => (
              <stop key={c} offset={i / 2} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="halo">
          <stop stopColor="#78ffc8" stopOpacity=".55" />
          <stop offset="1" stopColor="#027965" stopOpacity="0" />
        </radialGradient>
        <filter id="glow" x="-80%" y="-100%" width="260%" height="300%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H760V235H0Z" />
      <ellipse cx="380" cy="216" rx="340" ry="180" fill="url(#halo)" />
      <path fill="url(#road)" d="M0 222H760V490H0Z" />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? "translate(760 0) scale(-1 1)" : ""}>
          <path d="M0 50L365 215V227L0 338Z" fill="#061413" />
          <path
            d="M0 88L365 216M0 320L365 226"
            stroke="#387669"
            strokeWidth="2"
          />
          {[0.09, 0.14, 0.21, 0.33, 0.51, 0.78, 1.15].map((s, i) => (
            <g
              key={i}
              transform={`translate(${380 - 329 * s} ${222 + 86 * s}) scale(${s})`}
            >
              <path d="M-26 0V-211L12 -198V-9Z" fill="#1e3636" />
              <path d="M12 -198L29 -191V-15L12 -9Z" fill="#46605f" />
              <path d="M-26 -80L12 -78V-51L-26 -50Z" fill="#c6ff32" />
              <path d="M34 -221L104 -172" stroke="#eefff9" strokeWidth="5" />
              <path
                d="M34 -221L104 -172"
                stroke="#78ffde"
                strokeWidth="14"
                filter="url(#glow)"
              />
              <path d="M0 5L84 19" stroke="#8baaaa" strokeWidth="3" />
            </g>
          ))}
          <path d="M370 224L-30 460" stroke="#43efb1" strokeWidth="3" />
          <path
            d="M371 225L-15 468"
            stroke="#54ffb7"
            strokeWidth="13"
            opacity=".35"
            filter="url(#glow)"
          />
          <path
            d="M374 226L125 490"
            stroke="#9ebbb8"
            strokeWidth="4"
            strokeDasharray="9 12 16 22 28 38 44 66"
          />
        </g>
      ))}
      <g transform={left ? "" : "translate(760 0) scale(-1 1)"}>
        <path
          d="M256 490L362 258L241 259L253 249L173 265L228 281L235 271H333L173 490Z"
          fill="#c6ff36"
          opacity=".4"
        />
        <path
          d="M380 372L380 269Q380 257 350 257H265L297 248L239 257L278 270L265 257"
          fill="none"
          stroke="#d7ff32"
          strokeWidth="5"
          strokeLinejoin="round"
        />
      </g>
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          d="M-24 0L0 -9L24 0"
          transform={`translate(380 ${286 + i * 19}) scale(${0.55 + i * 0.19})`}
          stroke="#efffc0"
          strokeWidth="5"
          fill="none"
        />
      ))}
      <g textAnchor="middle" fill="#f3fffb">
        <text x="380" y="54" fontSize="15" letterSpacing="4">
          FINAL AISLE
        </text>
        <text x="380" y="138" fontSize="88" fontWeight="500" letterSpacing="-5">
          {name}
        </text>
        <text x="380" y="173" fontSize="21">
          {left ? "← Left" : "Right →"} · Space {position} of 6
        </text>
      </g>
      <g transform="translate(380 389)">
        <ellipse
          cy="41"
          rx="125"
          ry="18"
          fill="black"
          opacity=".85"
          filter="url(#glow)"
        />
        <path
          d="M-90 14V40Q-90 46 -72 46H-63V28H63V46H78Q90 46 90 40V14"
          fill="#030609"
        />
        <path
          d="M-83 -7L-101 -17Q-108 -26 -92 -25L-74 -19H74L92 -25Q108 -26 101 -17L83 -7"
          fill="url(#metal)"
        />
        <path
          d="M-92 22L-95 -1Q-95 -11 -78 -20L-59 -47Q-53 -55 0 -55Q53 -55 59 -47L78 -20Q95 -11 95 -1L92 22Q91 37 74 37H-74Q-91 37 -92 22"
          fill="url(#paint)"
        />
        <path
          d="M-69 -20L-52 -45Q0 -53 52 -45L69 -20Q0 -13 -69 -20"
          fill="url(#glass)"
          stroke="#d6e5e6"
          strokeWidth="2"
        />
        <path d="M-91 -7Q0 3 91 -7L78 7Q0 14 -78 7Z" fill="#172329" />
        <path
          d="M-88 -4Q0 7 88 -4"
          stroke="#ff384e"
          strokeWidth="10"
          filter="url(#glow)"
        />
        <path
          d="M-87 -4L-74 0H74L87 -4"
          stroke="#ff5c62"
          strokeWidth="3"
          fill="none"
        />
        <path d="M-86 26L-57 22H57L86 26L74 36H-74Z" fill="#122027" />
        <rect x="-19" y="10" width="38" height="10" rx="2" fill="#1b292e" />
      </g>
    </svg>
  );
}
