export function Sky({ season }: { season: number }) {
  const list = (n: number) => Array.from({ length: n }, (_, i) => i);
  return (
    <svg className="sky" viewBox="0 0 620 420" aria-hidden="true">
      <circle
        cx="360"
        cy="205"
        r="167"
        fill={["#e8ab66", "#e9906b", "#d0ddeb", "#c0ce9b"][season % 4]}
      />
      <g fill="none" stroke="#fff5da" opacity=".55">
        {list(9).map((i) => (
          <path
            key={i}
            d={
              "M" + (96 + i * 23) + " " + (109 + i * 18) + "h" + (410 - i * 29)
            }
          />
        ))}
      </g>
      <g stroke="#a6bdda" fill="#102952" strokeWidth="1.2">
        <path d="M0 420V365L82 306H225L294 355L407 259H550L620 333V420" />
        {list(14).map((i) => (
          <path
            key={i}
            transform={"translate(" + (10 + i * 45) + " 348)"}
            d="M0 61V5L14 -8L28 5V61M5 61V14Q14 -7 23 14V61M14 6V61"
          />
        ))}
        <g transform="translate(260,0)">
          <path d="M0 410V93L15 81H112L128 93V410Z" />
          <path d="M0 184H128M0 189H128M0 101H128M0 108H128M0 283H128M0 290H128" />
          {list(4).map((i) => (
            <path
              key={i}
              transform={"translate(" + (18 + 24 * i) + " 117)"}
              fill="#081934"
              d="M0 59V15Q1 7 9 0Q17 7 18 15V59ZM9 4V59M0 156V99L9 81L18 99V156ZM9 88V156"
            />
          ))}
          {list(5).map((i) => (
            <path
              key={i}
              transform={"translate(" + i * 30 + " 0)"}
              d="M-2 99V69L4 27L10 69V99M4 8V83M-4 74H12M-4 85H12"
            />
          ))}
          <path d="M-12 410V71L0 20L12 71V410M116 410V71L128 20L140 71V410M0 0V385M128 0V385M-16 93H16M112 93H144" />
          <path
            fill="#091c38"
            d="M28 420V353Q29 330 64 303Q99 330 100 353V420M36 420V356Q38 335 64 315Q90 335 92 356V420"
          />
          <path
            fill="#ffcd87"
            d="M43 420V359Q44 340 64 325Q84 340 85 359V420ZM64 325V420M43 360H85"
          />
        </g>
      </g>
      {[0, 1].map((side) => (
        <g
          key={side}
          transform={side ? "translate(620 0) scale(-1 1)" : ""}
          fill="#091e3c"
        >
          {list(55).map((i) => (
            <circle
              key={i}
              cx={(i * 37) % 240}
              cy={286 + ((i * 71) % 135) + ((i * 37) % 240) * 0.49}
              r={24 + (i % 27)}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
