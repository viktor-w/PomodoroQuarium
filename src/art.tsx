import { Svg, G, Circle, ClipPath, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg'
import { useId, type ReactNode } from 'react'

const INK = '#1d2b31'
const SOFT = 'rgba(25, 52, 56, 0.3)'

export type CreatureMotion = 'swim' | 'float' | 'crawl' | 'sessile'

/* ---------- shared anatomy ---------- */

function Eye({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="#fff" stroke={SOFT} strokeWidth={0.8} />
      <Circle cx={x + r * 0.18} cy={y + r * 0.05} r={r * 0.62} fill={INK} />
      <Circle cx={x + r * 0.42} cy={y - r * 0.3} r={r * 0.22} fill="#fff" />
    </G>
  )
}

function SmallEye({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={INK} />
      <Circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.3} fill="#fff" />
    </G>
  )
}

function Smile({ x, y, w = 4 }: { x: number; y: number; w?: number }) {
  return (
    <Path
      d={`M${x - w / 2} ${y} q${w / 2} ${w * 0.45} ${w} 0`}
      fill="none"
      stroke="#5a3b35"
      strokeWidth={1.3}
      strokeLinecap="round"
    />
  )
}

type Shape = 'oval' | 'tall' | 'round' | 'slender'
type TailKind = 'fork' | 'round' | 'small' | 'fancy' | 'flowing'

const SHAPES: Record<
  Shape,
  {
    body: string
    eye: [number, number]
    mouth: [number, number]
    base: number
    dorsal: string
    anal: string
    pec: [number, number]
  }
> = {
  oval: {
    body: 'M100 36 C100 21 82 13 62 13 C44 13 33 23 27 36 C33 49 44 59 62 59 C82 59 100 51 100 36 Z',
    eye: [85, 30],
    mouth: [97, 40],
    base: 28,
    dorsal: 'M46 17 C52 5 70 3 77 15 Z',
    anal: 'M50 55 C55 66 68 65 73 57 Z',
    pec: [72, 42],
  },
  tall: {
    body: 'M98 36 C98 15 80 6 62 6 C46 6 35 19 29 36 C35 53 46 66 62 66 C80 66 98 57 98 36 Z',
    eye: [84, 28],
    mouth: [95, 40],
    base: 30,
    dorsal: 'M44 12 C50 1 70 0 77 9 Z',
    anal: 'M44 60 C50 71 68 71 75 63 Z',
    pec: [72, 40],
  },
  round: {
    body: 'M96 36 C96 17 81 7 63 7 C45 7 32 19 32 36 C32 53 45 65 63 65 C81 65 96 55 96 36 Z',
    eye: [82, 28],
    mouth: [93, 40],
    base: 33,
    dorsal: 'M46 12 C54 2 72 1 79 10 Z',
    anal: 'M48 60 C56 70 70 70 77 62 Z',
    pec: [72, 41],
  },
  slender: {
    body: 'M104 36 C102 27 85 23 63 23 C45 23 33 29 25 36 C33 43 45 49 63 49 C85 49 102 45 104 36 Z',
    eye: [92, 33],
    mouth: [101, 38],
    base: 26,
    dorsal: 'M56 25 C60 17 70 17 75 24 Z',
    anal: 'M58 47 C62 54 70 54 73 47 Z',
    pec: [78, 40],
  },
}

function tailPath(kind: TailKind, bx: number) {
  switch (kind) {
    case 'round':
      return `M${bx + 3} 30 C${bx - 10} 18 ${bx - 21} 24 ${bx - 21} 36 C${bx - 21} 48 ${bx - 10} 54 ${bx + 3} 42 Z`
    case 'small':
      return `M${bx + 3} 36 L${bx - 12} 27 C${bx - 9} 32 ${bx - 9} 40 ${bx - 12} 45 Z`
    case 'fancy':
      return `M${bx + 3} 32 C${bx - 8} 16 ${bx - 24} 8 ${bx - 28} 18 C${bx - 22} 26 ${bx - 20} 32 ${bx - 24} 36 C${bx - 20} 40 ${bx - 22} 46 ${bx - 28} 54 C${bx - 24} 64 ${bx - 8} 56 ${bx + 3} 40 Z`
    case 'flowing':
      return `M${bx + 4} 28 C${bx - 8} 6 ${bx - 30} 2 ${bx - 27} 26 C${bx - 25} 36 ${bx - 30} 44 ${bx - 28} 52 C${bx - 28} 68 ${bx - 8} 66 ${bx + 4} 44 Z`
    default:
      return `M${bx + 3} 36 C${bx - 6} 30 ${bx - 14} 20 ${bx - 21} 15 C${bx - 16} 28 ${bx - 16} 44 ${bx - 21} 57 C${bx - 14} 52 ${bx - 6} 42 ${bx + 3} 36 Z`
  }
}

function BonyFish({
  uid,
  shape,
  body,
  belly,
  fin,
  tail,
  tailKind = 'fork',
  pattern,
  over,
  dorsal,
  anal,
  eye,
  eyeR = 4,
  mouth = true,
  finOpacity = 0.95,
}: {
  uid: string
  shape: Shape
  body: string
  belly?: string
  fin: string
  tail?: string
  tailKind?: TailKind
  pattern?: ReactNode
  over?: ReactNode
  dorsal?: string | null
  anal?: string | null
  eye?: [number, number] | null
  eyeR?: number
  mouth?: boolean
  finOpacity?: number
}) {
  const s = SHAPES[shape]
  const [ex, ey] = eye ?? s.eye
  const [px, py] = s.pec
  return (
    <G>
      <Defs>
        <LinearGradient id={`${uid}g`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={body} />
          <Stop offset="1" stopColor={belly ?? body} />
        </LinearGradient>
        <ClipPath id={`${uid}c`}>
          <Path d={s.body} />
        </ClipPath>
      </Defs>
      <Path

        d={tailPath(tailKind, s.base)}
        fill={tail ?? fin}
        stroke={SOFT}
        strokeWidth={1}
        opacity={finOpacity}
      />
      {dorsal !== null && (
        <Path d={dorsal ?? s.dorsal} fill={fin} stroke={SOFT} opacity={finOpacity} />
      )}
      {anal !== null && <Path d={anal ?? s.anal} fill={fin} stroke={SOFT} opacity={finOpacity} />}
      <Path d={s.body} fill={`url(#${uid}g)`} stroke={SOFT} strokeWidth={1.2} />
      <G clipPath={`url(#${uid}c)`}>
        {pattern}
        <Path
          d={`M${ex - 9} ${ey - 9} Q${ex - 15} ${ey + 6} ${ex - 8} ${ey + 17}`}
          stroke="rgba(0,0,0,.13)"
          strokeWidth={1.4}
          fill="none"
        />
        <Ellipse cx={ex - 6} cy={ey - 8} rx={16} ry={3} fill="rgba(255,255,255,.18)" />
      </G>
      <G>
        <Ellipse
          cx={px}
          cy={py}
          rx={8}
          ry={4}
          transform={`rotate(24 ${px} ${py})`}
          fill={fin}
          stroke={SOFT}
          opacity={finOpacity}
        />
      </G>
      {eye !== null && <Eye x={ex} y={ey} r={eyeR} />}
      {mouth && <Smile x={s.mouth[0]} y={s.mouth[1]} />}
      {over}
    </G>
  )
}

const band = (x: number, w = 8, color = '#fff', edge = '#2b2626') => (
  <G key={x}>
    <Path
      d={`M${x} -2 C${x - 6} 24 ${x - 6} 48 ${x} 74`}
      stroke={edge}
      strokeWidth={w + 3}
      fill="none"
    />
    <Path
      d={`M${x} -2 C${x - 6} 24 ${x - 6} 48 ${x} 74`}
      stroke={color}
      strokeWidth={w}
      fill="none"
    />
  </G>
)

/* ---------- sharks & rays ---------- */

const SHARK_BODY =
  'M110 38 C102 27 82 23 58 25 C40 26 26 31 16 36 C26 41 40 46 58 47 C82 49 102 47 110 38 Z'

function Shark({
  uid,
  body,
  belly,
  pattern,
  over,
  noEye,
  slim,
}: {
  uid: string
  body: string
  belly: string
  pattern?: ReactNode
  over?: ReactNode
  noEye?: boolean
  slim?: boolean
}) {
  return (
    <G transform={slim ? 'translate(0 7) scale(1 .82)' : undefined}>
      <Defs>
        <ClipPath id={`${uid}c`}>
          <Path d={SHARK_BODY} />
        </ClipPath>
      </Defs>
      <Path

        d="M20 36 C14 28 9 19 5 11 C9 22 12 31 12 36 C11 42 9 48 6 54 C10 48 15 42 20 37 Z"
        fill={body}
        stroke={SOFT}
      />
      <Path d="M50 26 C55 18 59 11 63 8 C63 14 65 21 71 25 Z" fill={body} stroke={SOFT} />
      <Path d="M29 33 L33 27 L37 33 Z" fill={body} />
      <Path d="M42 45 L40 51 L48 46 Z" fill={body} />
      <Path d={SHARK_BODY} fill={body} stroke={SOFT} strokeWidth={1.2} />
      <G clipPath={`url(#${uid}c)`}>
        <Path d="M0 39 C30 42 70 52 120 41 L120 72 L0 72 Z" fill={belly} />
        {pattern}
      </G>
      {[86, 89.5, 93].map((x) => (
        <Path
          key={x}
          d={`M${x} 33 q-1.5 4 0 8`}
          stroke="rgba(0,0,0,.2)"
          strokeWidth={1.2}
          fill="none"
        />
      ))}
      <G>
        <Path d="M78 44 C74 52 68 57 62 60 C71 59 81 53 88 46 Z" fill={body} stroke={SOFT} />
      </G>
      {!noEye && <SmallEye x={99} y={34} />}
      <Path
        d="M97 42 q5 2.5 10 -.5"
        stroke="#4a3a3a"
        strokeWidth={1.2}
        fill="none"
        strokeLinecap="round"
      />
      {over}
    </G>
  )
}

/* ---------- jellyfish ---------- */

const BELL =
  'M32 34 C32 15 45 6 60 6 C75 6 88 15 88 34 C83 37 78 35 74 37 C69 35 64 36 60 37 C56 36 51 35 46 37 C42 35 37 37 32 34 Z'

function wavy(x: number, y1: number, y2: number, amp = 3) {
  const step = (y2 - y1) / 4
  return `M${x} ${y1} C${x + amp} ${y1 + step} ${x - amp} ${y1 + step * 2} ${x} ${y1 + step * 2} S${x + amp} ${y1 + step * 3.5} ${x} ${y2}`
}

/* ---------- species ---------- */

type Renderer = (uid: string) => ReactNode

const renderers: Record<string, Renderer> = {
  // Tropical reef
  'ocellaris clownfish': (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#f2843a"
      belly="#f7a45c"
      fin="#f2843a"
      tailKind="round"
      pattern={<>{[80, 58, 35].map((x) => band(x))}</>}
      over={<Path d="M48 16 C54 6 70 4 76 14" stroke="#2b2626" strokeWidth={1.5} fill="none" />}
    />
  ),
  'blue tang': (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#3a74d6"
      belly="#5a92e6"
      fin="#2e5eb9"
      tail="#f4c63d"
      pattern={
        <Path
          d="M90 23 C72 15 50 19 40 31 C54 27 66 29 74 38 C64 46 50 48 44 46"
          stroke="#1d2950"
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
      }
    />
  ),
  'royal gramma': (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#8b4fd0"
      belly="#9d64dc"
      fin="#a466d8"
      tail="#f3c437"
      tailKind="round"
      pattern={<Path d="M0 0 L58 0 C52 24 52 48 58 72 L0 72 Z" fill="#f3c437" />}
      over={<Circle cx={72} cy={10} r={2.4} fill="#2b2626" />}
    />
  ),
  'copperband butterflyfish': (uid) => (
    <BonyFish
      uid={uid}
      shape="tall"
      body="#f8f3e6"
      belly="#fbf8ef"
      fin="#f3ecda"
      tailKind="small"
      pattern={
        <>
          {[88, 70, 52, 37].map((x) => band(x, 7, '#ef8a3a', '#3a2c26'))}
          <Circle cx={42} cy={20} r={4.5} fill="#2b2626" stroke="#fff" strokeWidth={1.5} />
        </>
      }
      mouth={false}
      over={
        <>
          <Path d="M96 33 L110 35.5 L96 39 Z" fill="#f8f3e6" stroke={SOFT} />
          <Circle cx={109.5} cy={35.8} r={0.9} fill="#5a3b35" />
        </>
      }
    />
  ),
  'flame angelfish': (uid) => (
    <BonyFish
      uid={uid}
      shape="tall"
      body="#f2552f"
      belly="#f88c3e"
      fin="#e94b2d"
      tailKind="round"
      dorsal="M42 12 C46 -2 72 -4 80 8 Z"
      pattern={
        <>
          {[74, 62, 50].map((x) => (
            <Path
              key={x}
              d={`M${x} 0 C${x - 3} 14 ${x - 3} 24 ${x} 34`}
              stroke="#2a1d22"
              strokeWidth={2.4}
              fill="none"
            />
          ))}
        </>
      }
      over={
        <Path
          d="M44 11 C48 0 70 -2 78 8 M45 61 C51 71 67 71 74 63"
          stroke="#3a4fb8"
          strokeWidth={2}
          fill="none"
        />
      }
    />
  ),
  // Freshwater
  betta: (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#3457d6"
      belly="#4f72e4"
      fin="#d9445f"
      tailKind="flowing"
      dorsal="M44 17 C46 0 74 -4 80 14 Z"
      anal="M40 54 C38 72 70 74 78 56 Z"
      finOpacity={0.88}
      pattern={
        <Path
          d="M40 30 C55 26 70 28 84 34"
          stroke="rgba(160,200,255,.45)"
          strokeWidth={3}
          fill="none"
        />
      }
    />
  ),
  discus: (uid) => (
    <BonyFish
      uid={uid}
      shape="round"
      body="#ec8a3a"
      belly="#f3ac5f"
      fin="#e57a34"
      tailKind="small"
      pattern={
        <>
          {[16, 26, 36, 46, 56].map((y) => (
            <Path
              key={y}
              d={`M28 ${y} Q45 ${y - 5} 62 ${y} T96 ${y}`}
              stroke="#3aa7a8"
              strokeWidth={2.5}
              fill="none"
            />
          ))}
          <Path
            d="M80 6 C78 30 78 44 80 66"
            stroke="rgba(80,40,20,.25)"
            strokeWidth={4}
            fill="none"
          />
        </>
      }
    />
  ),
  'fancy goldfish': (uid) => (
    <BonyFish
      uid={uid}
      shape="round"
      body="#f5963a"
      belly="#f9c172"
      fin="#f8b467"
      tailKind="fancy"
      finOpacity={0.82}
      pattern={<Ellipse cx={58} cy={52} rx={22} ry={10} fill="rgba(255,236,190,.4)" />}
    />
  ),
  koi: (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#f8f3ea"
      belly="#fdfaf3"
      fin="#f2e8da"
      pattern={
        <>
          <Circle cx={80} cy={19} r={10} fill="#ef6a3a" />
          <Circle cx={57} cy={28} r={12} fill="#ef6a3a" />
          <Circle cx={40} cy={44} r={8} fill="#ef6a3a" />
          <Circle cx={66} cy={50} r={4} fill="#2b2b2b" />
        </>
      }
      over={
        <Path
          d="M99 39 q4 3 2 8 M97 41 q2 4 -1 7"
          stroke="#d8c3ad"
          strokeWidth={1.3}
          fill="none"
          strokeLinecap="round"
        />
      }
    />
  ),
  'neon tetra': (uid) => (
    <BonyFish
      uid={uid}
      shape="slender"
      body="#cfdbe0"
      belly="#f1f4f4"
      fin="#e3ebee"
      tailKind="small"
      finOpacity={0.75}
      eyeR={4.4}
      pattern={
        <>
          <Rect x={36} y={29.5} width={68} height={5} rx={2.5} fill="#33b6ea" />
          <Path d="M22 37 L70 37 L66 50 L22 46 Z" fill="#ec4b52" />
        </>
      }
    />
  ),
  bluegill: (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#7d9a72"
      belly="#f0b45a"
      fin="#6d8a64"
      pattern={
        <>
          {[70, 58, 46].map((x) => (
            <Path key={x} d={`M${x} 10 L${x - 2} 50`} stroke="rgba(60,90,55,.35)" strokeWidth={5} />
          ))}
        </>
      }
      over={<Ellipse cx={75} cy={33} rx={3.2} ry={4} fill="#1f2e3a" />}
    />
  ),
  'creek minnow': (uid) => (
    <BonyFish
      uid={uid}
      shape="slender"
      body="#9fb4ab"
      belly="#e6ece4"
      fin="#93a8a0"
      pattern={<Rect x={28} y={34} width={74} height={2.4} fill="#4d5f59" />}
    />
  ),
  // Deep sea
  anglerfish: (uid) => (
    <BonyFish
      uid={uid}
      shape="round"
      body="#3b3e57"
      belly="#4f536f"
      fin="#30334a"
      tailKind="small"
      eye={[80, 24]}
      eyeR={3}
      mouth={false}
      dorsal={null}
      over={
        <>
          <Path d="M96 33 C86 38 84 48 90 56 C95 50 98 42 96 33 Z" fill="#1b1c2a" />
          {[
            [93, 36],
            [90, 41],
            [89, 47],
            [90, 52],
          ].map(([x, y]) => (
            <Path key={y} d={`M${x} ${y} l3 1 l-3 1.6 Z`} fill="#fff" />
          ))}
          <Path d="M74 8 C84 -6 102 -2 104 10" stroke="#5b5f7c" strokeWidth={2} fill="none" />
          <Circle cx={104} cy={13} r={8} fill="rgba(255,230,128,.3)" />
          <Circle cx={104} cy={13} r={4.2} fill="#ffe680" />
        </>
      }
    />
  ),
  lanternfish: (uid) => (
    <BonyFish
      uid={uid}
      shape="slender"
      body="#43517a"
      belly="#6170a0"
      fin="#53618a"
      eyeR={5.2}
      over={
        <>
          {[38, 46, 54, 62, 70, 78, 86].map((x) => (
            <G key={x}>
              <Circle cx={x} cy={44} r={3} fill="rgba(159,245,230,.25)" />
              <Circle cx={x} cy={44} r={1.6} fill="#9ff5e6" />
            </G>
          ))}
        </>
      }
    />
  ),
  barreleye: (uid) => (
    <BonyFish
      uid={uid}
      shape="oval"
      body="#3c4c66"
      belly="#53647f"
      fin="#56688a"
      eye={null}
      over={
        <>
          <Ellipse
            cx={80}
            cy={22}
            rx={17}
            ry={12}
            fill="rgba(210,240,255,.24)"
            stroke="rgba(220,245,255,.75)"
            strokeWidth={1.2}
          />
          <Rect x={73} y={17} width={5} height={11} rx={2.5} fill="#7de08a" />
          <Rect x={81} y={17} width={5} height={11} rx={2.5} fill="#7de08a" />
          <Circle cx={75.5} cy={18.5} r={1.6} fill={INK} />
          <Circle cx={83.5} cy={18.5} r={1.6} fill={INK} />
          <Circle cx={94} cy={33} r={1.2} fill={INK} />
        </>
      }
    />
  ),
  'gulper eel': () => (
    <G>
      <Path

        d="M24 44 C16 50 10 46 3 40"
        stroke="#2f3448"
        strokeWidth={2.5}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={3} cy={40} r={2.5} fill="#ff8fb8" />
      <Path
        d="M24 44 C32 30 44 54 58 40 C68 30 76 36 84 33"
        stroke="#2f3448"
        strokeWidth={8}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M80 28 L114 16 L104 35 L114 52 L80 40 Z" fill="#3a405a" stroke={SOFT} />
      <Path d="M86 32 L108 22 L102 35 L108 47 L86 37 Z" fill="#6b3e5a" />
      <SmallEye x={86} y={29} r={2.2} />
    </G>
  ),
  'vampire squid': () => (
    <G>
      <Path

        d="M74 22 C94 16 112 28 114 36 C112 44 94 56 74 50 Z"
        fill="#6e2235"
        stroke={SOFT}
      />
      {[24, 32, 40, 48].map((y, i) => (
        <Circle key={y} cx={104 - Math.abs(i - 1.5) * 4} cy={y + 2} r={1.6} fill="#f3d2da" />
      ))}
      <Ellipse cx={34} cy={21} rx={8} ry={5} fill="#9b3a4e" />
      <Ellipse cx={34} cy={51} rx={8} ry={5} fill="#9b3a4e" />
      <Path
        d="M22 36 C22 26 40 18 62 20 L78 22 L78 50 L62 52 C40 54 22 46 22 36 Z"
        fill="#8a2d40"
        stroke={SOFT}
      />
      <Circle cx={30} cy={25} r={2} fill="#9ff5e6" />
      <Circle cx={30} cy={47} r={2} fill="#9ff5e6" />
      <Circle cx={72} cy={32} r={5.5} fill="#cfe9ff" />
      <Circle cx={73} cy={32} r={3.2} fill="#2a5ab8" />
      <Circle cx={74.4} cy={30.6} r={1.1} fill="#fff" />
    </G>
  ),
  // Sharks & rays
  'hammerhead shark': (uid) => (
    <Shark
      uid={uid}
      body="#8ea2ab"
      belly="#e3e9ea"
      noEye
      over={
        <G>
          <Rect x={100} y={24} width={9} height={28} rx={4.5} fill="#8ea2ab" stroke={SOFT} />
          <SmallEye x={104.5} y={27.5} r={2.1} />
          <SmallEye x={104.5} y={48.5} r={2.1} />
        </G>
      }
    />
  ),
  'whale shark': (uid) => (
    <Shark
      uid={uid}
      body="#3f6290"
      belly="#e3eaf1"
      pattern={
        <>
          {[38, 47, 56, 65, 74, 83, 92].flatMap((x) =>
            [28, 34, 40].map((y) => (
              <Circle key={`${x}-${y}`} cx={x + (y % 12 ? 3 : 0)} cy={y} r={1.5} fill="#eef4f8" />
            )),
          )}
          {[52, 64, 76].map((x) => (
            <Path
              key={x}
              d={`M${x} 26 L${x - 2} 42`}
              stroke="rgba(238,244,248,.6)"
              strokeWidth={1}
            />
          ))}
        </>
      }
    />
  ),
  'epaulette shark': (uid) => (
    <Shark
      uid={uid}
      slim
      body="#d0b07e"
      belly="#f1e3c7"
      pattern={
        <>
          {[40, 52, 62, 90, 96].map((x, i) => (
            <Circle key={x} cx={x} cy={30 + (i % 2) * 6} r={1.8} fill="#7b5a3a" />
          ))}
          <Circle cx={76} cy={36} r={5.5} fill="#2b2626" stroke="#fff" strokeWidth={1.6} />
        </>
      }
    />
  ),
  'manta ray': () => (
    <G>
      <Path

        d="M24 36 L2 36"
        stroke="#2a3854"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path

        d="M106 36 C102 27 92 23 84 21 C70 14 54 6 34 3 C42 14 47 24 50 30 C40 33 30 35 22 36 C30 37 40 39 50 42 C47 48 42 58 34 69 C54 66 70 58 84 51 C92 49 102 45 106 36 Z"
        fill="#2f405f"
        stroke={SOFT}
      />
      <Path d="M84 25 C74 21 64 19 56 19 C64 25 72 29 80 31 Z" fill="#dbe4ee" opacity={0.85} />
      <Path d="M84 47 C74 51 64 53 56 53 C64 47 72 43 80 41 Z" fill="#dbe4ee" opacity={0.85} />
      <Path
        d="M103 30 C109 27 113 28 114 32 M103 42 C109 45 113 44 114 40"
        stroke="#2f405f"
        strokeWidth={3.5}
        fill="none"
        strokeLinecap="round"
      />
      <SmallEye x={99} y={29} r={1.8} />
      <SmallEye x={99} y={43} r={1.8} />
    </G>
  ),
  'blue-spotted stingray': () => (
    <G>
      <Path

        d="M30 36 C20 36 10 37 2 39"
        stroke="#b58a50"
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M10 36.4 L14 34 M18 36 L22 34" stroke="#3d9fe0" strokeWidth={1.5} />
      <Ellipse cx={34} cy={30} rx={5} ry={3} fill="#b58a50" />
      <Ellipse cx={34} cy={42} rx={5} ry={3} fill="#b58a50" />
      <Ellipse cx={64} cy={36} rx={36} ry={27} fill="#c99b5d" stroke={SOFT} />
      {[
        [48, 22],
        [60, 16],
        [74, 20],
        [44, 36],
        [56, 30],
        [70, 32],
        [52, 46],
        [64, 52],
        [78, 48],
        [88, 38],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill="#3d9fe0" />
      ))}
      <Circle cx={88} cy={28} r={3.4} fill="#b58a50" />
      <Circle cx={88} cy={44} r={3.4} fill="#b58a50" />
      <SmallEye x={89} y={28} r={1.6} />
      <SmallEye x={89} y={44} r={1.6} />
    </G>
  ),
  // Jellyfish
  'moon jelly': () => (
    <G>
      {Array.from({ length: 14 }).map((_, i) => (
        <Path key={i} d={`M${34 + i * 4} 35 l0 6`} stroke="rgba(200,190,240,.85)" strokeWidth={1} />
      ))}
      {[52, 58, 63, 69].map((x, i) => (
        <Path
          key={x}

          d={wavy(x, 36, 60 + (i % 2) * 4, 3)}
          stroke="rgba(215,200,245,.95)"
          strokeWidth={3.5}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <G>
        <Path d={BELL} fill="rgba(226,220,250,.92)" stroke="rgba(160,150,210,.7)" />
        {[
          [50, 21],
          [60, 16],
          [70, 21],
          [60, 26],
        ].map(([x, y]) => (
          <Circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={4}
            fill="none"
            stroke="#e9a6c8"
            strokeWidth={2.2}
          />
        ))}
      </G>
    </G>
  ),
  'sea nettle': (uid) => (
    <G>
      <Defs>
        <ClipPath id={`${uid}b`}>
          <Path d={BELL} />
        </ClipPath>
      </Defs>
      {[38, 46, 74, 82].map((x) => (
        <Path key={x} d={wavy(x, 35, 72, 4)} stroke="#cf5c3f" strokeWidth={1.2} fill="none" />
      ))}
      {[54, 60, 66].map((x) => (
        <Path
          key={x}

          d={wavy(x, 36, 66, 5)}
          stroke="#f6e2c6"
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <G>
        <Path d={BELL} fill="#eda552" stroke={SOFT} />
        <G clipPath={`url(#${uid}b)`}>
          {[30, 42, 54, 66, 78, 90].map((x) => (
            <Path key={x} d={`M60 6 L${x} 40`} stroke="#c97a33" strokeWidth={1.6} />
          ))}
        </G>
      </G>
    </G>
  ),
  "lion's mane jelly": () => (
    <G>
      {Array.from({ length: 13 }).map((_, i) => (
        <Path
          key={i}
          d={wavy(34 + i * 4.3, 34, 66 + (i % 3) * 3, 2.5)}
          stroke="#f2a06b"
          strokeWidth={1}
          fill="none"
        />
      ))}
      <Path

        d="M48 36 C44 46 54 50 50 58 C58 56 62 60 66 56 C70 50 76 48 72 36 Z"
        fill="#f5c08a"
        opacity={0.9}
      />
      <G>
        <Path d={BELL} fill="#d9573b" stroke={SOFT} />
        <Path
          d="M44 16 C52 12 68 12 76 16"
          stroke="rgba(255,200,170,.6)"
          strokeWidth={3}
          fill="none"
        />
      </G>
    </G>
  ),
  'comb jelly': () => (
    <G>
      <Ellipse
        cx={60}
        cy={36}
        rx={18}
        ry={27}
        fill="rgba(210,244,244,.6)"
        stroke="rgba(150,220,225,.9)"
      />
      {[
        ['M50 12 C44 26 44 46 50 60', '#ff7aa8'],
        ['M56 10 C53 26 53 46 56 62', '#ffd36a'],
        ['M64 10 C67 26 67 46 64 62', '#6ee0c4'],
        ['M70 12 C76 26 76 46 70 60', '#7aa8ff'],
      ].map(([d, c]) => (
        <Path key={c} d={d} stroke={c} strokeWidth={2.4} strokeDasharray="2 2.5" fill="none" />
      ))}
      <Ellipse cx={60} cy={28} rx={4} ry={8} fill="rgba(255,255,255,.4)" />
    </G>
  ),
  'upside-down jelly': () => (
    <G>
      {[
        [42, 46, '#8bc49a'],
        [54, 40, '#7ab7c9'],
        [66, 41, '#b9d98f'],
        [78, 47, '#8bc49a'],
      ].map(([x, y, c]) => (
        <G key={String(x)}>
          <Path d={`M60 58 Q${x} 54 ${x} ${y}`} stroke="#a9cf9d" strokeWidth={2.5} fill="none" />
          <Circle

            cx={Number(x)}
            cy={Number(y)}
            r={6.5}
            fill={String(c)}
            stroke={SOFT}
          />
          <Circle cx={Number(x) + 2} cy={Number(y) - 2} r={1.4} fill="#eef7e4" />
        </G>
      ))}
      <Path d="M30 60 C30 69 90 69 90 60 C90 53 30 53 30 60 Z" fill="#c9dfb3" stroke={SOFT} />
      <Path
        d="M38 62 C50 66 70 66 82 62"
        stroke="rgba(255,255,255,.5)"
        strokeWidth={2}
        fill="none"
      />
    </G>
  ),
  // Crustaceans
  'hermit crab': () => (
    <G>
      <Path
        d="M62 56 L72 62 L76 69 M64 52 L77 56 L85 65 M59 58 L64 66 L65 70"
        stroke="#e0663f"
        strokeWidth={3.2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={44} cy={46} r={21} fill="#ecc89a" stroke={SOFT} />
      <Path
        d="M44 46 m-13 0 a13 13 0 1 0 13 -13 a9 9 0 1 0 -9 9 a5 5 0 1 0 5 -5"
        stroke="#c88b58"
        strokeWidth={2.4}
        fill="none"
      />
      <Ellipse cx={62} cy={51} rx={7} ry={11} fill="#7a4b3a" />
      <Path d="M66 44 C76 38 88 40 90 47 C86 52 76 54 66 50 Z" fill="#e86a43" stroke={SOFT} />
      <Path d="M90 47 L97 44 L92 50 Z" fill="#e86a43" />
      <Path
        d="M68 41 L71 28 M72 43 L78 30 M74 35 C84 25 92 23 98 25"
        stroke="#e0663f"
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
      <SmallEye x={71} y={27} />
      <SmallEye x={78} y={29} />
    </G>
  ),
  'mantis shrimp': () => (
    <G>
      <Path

        d="M28 44 L12 34 L14 44 L12 54 Z"
        fill="#2f8fd8"
        stroke="#f39a3c"
        strokeWidth={1.4}
      />
      {[40, 46, 52, 58, 64].map((x) => (
        <Path
          key={x}
          d={`M${x} 52 L${x - 2} 60`}
          stroke="#f39a3c"
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      ))}
      {['#2eb27a', '#35b98a', '#3bc09a', '#45c4a8'].map((c, i) => (
        <Ellipse key={c} cx={34 + i * 10} cy={44} rx={8} ry={10} fill={c} stroke={SOFT} />
      ))}
      <Path d="M70 34 C84 32 94 36 96 44 C92 50 80 52 70 52 Z" fill="#4cb98e" stroke={SOFT} />
      <Path
        d="M88 49 C97 52 99 58 93 62 C90 58 88 55 85 53"
        stroke="#ef6b8a"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M90 35 L93 27 M96 40 C104 32 110 30 116 32"
        stroke="#e9a04c"
        strokeWidth={1.8}
        fill="none"
      />
      <Circle cx={93.5} cy={25.5} r={3.4} fill="#3a6fd8" />
      <Circle cx={94.6} cy={24.4} r={1} fill="#fff" />
    </G>
  ),
  'cleaner shrimp': () => (
    <G>
      <Path d="M28 52 L14 46 L16 56 L14 64 Z" fill="#ee7a55" />
      {[50, 58, 66, 74, 82].map((x) => (
        <Path
          key={x}
          d={`M${x} 46 L${x - 3} 60`}
          stroke="#f3a07f"
          strokeWidth={1.4}
          strokeLinecap="round"
        />
      ))}
      <Path
        d="M24 50 C30 34 50 27 70 28 C84 29 94 34 98 40 C90 44 78 46 66 47 C52 48 38 52 30 57 Z"
        fill="#ee7a55"
        stroke={SOFT}
      />
      <Path
        d="M30 44 C40 33 58 29 74 30 C84 31 92 35 96 39"
        stroke="#fff"
        strokeWidth={3.5}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M96 38 C108 24 114 14 118 6 M96 40 C110 32 116 28 120 26"
        stroke="#fff"
        strokeWidth={1.3}
        fill="none"
      />
      <SmallEye x={91} y={35} r={2.4} />
    </G>
  ),
  'spiny lobster': () => (
    <G>
      <Path d="M24 44 L8 34 L10 44 L8 54 Z" fill="#b9583c" stroke={SOFT} />
      {[62, 70, 78, 86].map((x) => (
        <Path
          key={x}
          d={`M${x} 52 L${x - 4} 62`}
          stroke="#d07a4f"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      ))}
      {[30, 40, 50].map((x) => (
        <G key={x}>
          <Ellipse cx={x} cy={44} rx={7} ry={9} fill="#c0603f" stroke={SOFT} />
          <Circle cx={x} cy={40} r={1.5} fill="#f3d9b5" />
        </G>
      ))}
      <Path
        d="M56 32 C76 30 92 34 98 42 C94 50 78 54 56 54 C52 46 52 40 56 32 Z"
        fill="#b04f37"
        stroke={SOFT}
      />
      {[64, 72, 80].map((x) => (
        <Path key={x} d={`M${x} 32 l2 -4 l2 4`} fill="#b04f37" />
      ))}
      <Path
        d="M95 38 C106 28 114 18 118 4 M96 42 C110 38 118 34 122 30"
        stroke="#c86a45"
        strokeWidth={2.6}
        fill="none"
        strokeLinecap="round"
      />
      <SmallEye x={91} y={36} />
    </G>
  ),
  'porcelain crab': () => (
    <G>
      {[-1, 1].map((side) => (
        <G key={side}>
          {[0, 1, 2].map((i) => (
            <Path
              key={i}
              d={`M${60 + side * 16} ${50 + i * 3} l${side * 10} ${4 + i} l${side * 3} ${8 - i}`}
              stroke="#e2bfb2"
              strokeWidth={2.4}
              fill="none"
              strokeLinecap="round"
            />
          ))}
        </G>
      ))}
      <Path d="M42 46 C28 38 14 42 12 51 C22 58 34 56 44 52 Z" fill="#f0d7cc" stroke={SOFT} />
      <Path d="M78 46 C92 38 106 42 108 51 C98 58 86 56 76 52 Z" fill="#f0d7cc" stroke={SOFT} />
      <Ellipse cx={60} cy={48} rx={20} ry={15} fill="#f2dcd2" stroke={SOFT} />
      {[
        [52, 44],
        [64, 42],
        [58, 52],
        [70, 50],
        [22, 48],
        [98, 48],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={2} fill="#9d3f52" />
      ))}
      <Path d="M55 37 L54 32 M65 37 L66 32" stroke="#e2bfb2" strokeWidth={2} />
      <SmallEye x={54} y={31} />
      <SmallEye x={66} y={31} />
      <Path
        d="M56 56 l-3 6 M58 56 l0 7 M62 56 l0 7 M64 56 l3 6"
        stroke="#e7c6a9"
        strokeWidth={1.1}
      />
    </G>
  ),
  // Mollusks
  'common octopus': () => (
    <G>
      {[
        'M48 40 C40 50 36 58 28 58 C22 58 22 52 27 52',
        'M54 43 C50 54 50 62 44 66 C40 68 37 64 40 62',
        'M61 44 C61 56 63 64 58 69 C55 71 53 68 55 66',
        'M67 43 C71 54 75 62 81 64 C85 64 86 60 82 59',
        'M73 40 C81 48 87 54 95 54 C99 54 99 48 94 49',
      ].map((d, i) => (
        <Path
          key={i}

          d={d}
          stroke="#e3815e"
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <Path
        d="M40 34 C40 16 50 6 62 6 C76 6 84 18 82 32 C80 42 70 46 60 46 C48 46 40 42 40 34 Z"
        fill="#ec8a63"
        stroke={SOFT}
      />
      <Circle cx={52} cy={16} r={2.2} fill="#d9704d" />
      <Circle cx={70} cy={14} r={1.8} fill="#d9704d" />
      <Eye x={54} y={31} r={4} />
      <Eye x={69} y={31} r={4} />
      <Smile x={61.5} y={39} />
    </G>
  ),
  cuttlefish: (uid) => (
    <G>
      <Defs>
        <ClipPath id={`${uid}m`}>
          <Ellipse cx={52} cy={36} rx={32} ry={14} />
        </ClipPath>
      </Defs>
      <Ellipse cx={52} cy={36} rx={36} ry={18} fill="#f1e2cf" opacity={0.9} />
      <Ellipse cx={52} cy={36} rx={32} ry={14} fill="#c4956b" stroke={SOFT} />
      <G clipPath={`url(#${uid}m)`}>
        {[28, 38, 48, 58, 68].map((x) => (
          <Path key={x} d={`M${x} 20 q4 8 0 16`} stroke="#8e6545" strokeWidth={2.5} fill="none" />
        ))}
      </G>
      <Path d="M80 26 C90 24 98 30 98 36 C98 42 90 48 80 46 Z" fill="#c4956b" stroke={SOFT} />
      <Path

        d="M96 33 C104 31 110 32 114 34 M96 36 L116 37 M96 39 C104 41 110 41 114 39"
        stroke="#b88a62"
        strokeWidth={3.5}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={88} cy={34} r={4.8} fill="#f8f1d8" />
      <Path
        d="M84.8 33.5 l1.6 2 l1.6 -2 l1.6 2 l1.6 -2"
        stroke={INK}
        strokeWidth={1.3}
        fill="none"
      />
    </G>
  ),
  'chambered nautilus': (uid) => (
    <G>
      <Defs>
        <ClipPath id={`${uid}s`}>
          <Circle cx={50} cy={38} r={26} />
        </ClipPath>
      </Defs>
      {[40, 44, 48, 52].map((y, i) => (
        <Path
          key={y}

          d={`M80 ${y} C90 ${y + 1} 98 ${y + 3} 104 ${y + 6}`}
          stroke="#e7b79c"
          strokeWidth={2.4}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <Path d="M68 30 C80 27 88 34 86 44 C80 49 72 47 68 42 Z" fill="#a8674a" />
      <Circle cx={50} cy={38} r={26} fill="#f6ead6" stroke={SOFT} />
      <G clipPath={`url(#${uid}s)`}>
        {[
          'M50 38 C42 22 32 14 22 14',
          'M50 38 C38 28 28 26 18 30',
          'M50 38 C38 38 28 42 20 50',
          'M50 38 C42 50 36 58 30 66',
          'M50 38 C52 24 50 16 46 10',
        ].map((d) => (
          <Path key={d} d={d} stroke="#b8643f" strokeWidth={4} fill="none" strokeLinecap="round" />
        ))}
      </G>
      <Path d="M50 38 m-8 0 a8 8 0 1 0 8 -8" stroke="#d6b892" strokeWidth={2} fill="none" />
      <Path d="M72 18 C80 28 80 50 70 60" stroke="#e8d6b8" strokeWidth={2} fill="none" />
      <SmallEye x={78} y={39} />
    </G>
  ),
  'blue dragon sea slug': () => (
    <G>
      {[38, 58, 78].map((cx) => (
        <G key={cx}>
          {[-50, -25, 0, 25, 50].map((a) => (
            <G key={a}>
              <Path
                d={`M${cx} 37 l${Math.sin((a * Math.PI) / 180) * 14} ${-Math.cos((a * Math.PI) / 180) * 14}`}
                stroke="#3c7ff0"
                strokeWidth={3}
                strokeLinecap="round"
              />
              <Path
                d={`M${cx} 40 l${Math.sin((a * Math.PI) / 180) * 12} ${Math.cos((a * Math.PI) / 180) * 12}`}
                stroke="#7fb0ff"
                strokeWidth={2.6}
                strokeLinecap="round"
              />
            </G>
          ))}
        </G>
      ))}
      <Path
        d="M18 40 C34 34 70 32 96 36 C101 37 103 40 98 42 C70 46 36 46 18 40 Z"
        fill="#d6e8f8"
        stroke={SOFT}
      />
      <Path d="M24 40 C40 37 70 36 96 38.5" stroke="#2e5fd0" strokeWidth={3} fill="none" />
      <Path
        d="M96 36 L100 30 M93 36 L95 30"
        stroke="#2e5fd0"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Circle cx={94} cy={39} r={1.3} fill={INK} />
    </G>
  ),
  'bobtail squid': () => (
    <G>
      <Circle cx={44} cy={19} r={8} fill="#f6c3d0" stroke={SOFT} />
      <Circle cx={44} cy={53} r={8} fill="#f6c3d0" stroke={SOFT} />
      <Path

        d="M84 32 C94 30 100 32 104 36 M86 36 L106 38 M84 40 C94 42 100 42 104 40"
        stroke="#ea94aa"
        strokeWidth={3.5}
        fill="none"
        strokeLinecap="round"
      />
      <Ellipse cx={54} cy={36} rx={24} ry={20} fill="#f0a6ba" stroke={SOFT} />
      {[
        [44, 28],
        [52, 44],
        [40, 40],
        [58, 24],
      ].map(([x, y]) => (
        <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.8} fill="#d9708d" />
      ))}
      <Ellipse cx={78} cy={36} rx={10} ry={12} fill="#f0a6ba" stroke={SOFT} />
      <Eye x={80} y={32} r={5} />
    </G>
  ),
  // Marine invertebrates
  'sunflower star': () => (
    <G>
      <Ellipse cx={60} cy={62} rx={40} ry={5} fill="rgba(0,0,0,.1)" />
      <G transform="translate(60 54) scale(1 .58)">
        {Array.from({ length: 12 }).map((_, i) => (
          <Path
            key={i}
            d="M-5 -4 C-4 -18 -2 -30 0 -38 C2 -30 4 -18 5 -4 Z"
            transform={`rotate(${i * 30})`}
            fill={i % 2 ? '#f09a5e' : '#ec8456'}
            stroke={SOFT}
          />
        ))}
        <Circle r={11} fill="#d06a8e" />
        <Circle r={4} fill="#f2b3c8" />
      </G>
    </G>
  ),
  'sea urchin': () => (
    <G>
      <Ellipse cx={60} cy={66} rx={20} ry={3.5} fill="rgba(0,0,0,.12)" />
      {Array.from({ length: 15 }).map((_, i) => {
        const a = ((-180 + i * 12.8) * Math.PI) / 180
        return (
          <Path
            key={i}
            d={`M60 54 L${60 + Math.cos(a) * 26} ${54 + Math.sin(a) * 26}`}
            stroke="#7a4b9a"
            strokeWidth={2}
            strokeLinecap="round"
          />
        )
      })}
      <Path d="M45 62 C45 46 75 46 75 62 Z" fill="#5b3279" stroke={SOFT} />
      <Circle cx={54} cy={52} r={2.2} fill="rgba(255,255,255,.3)" />
    </G>
  ),
  anemone: () => (
    <G>
      <G>
        {[-40, -28, -16, -5, 5, 16, 28, 40].map((a, i) => {
          const r = (a * Math.PI) / 180
          const x2 = 60 + Math.sin(r) * 26
          const y2 = 46 - Math.cos(r) * 24
          return (
            <G key={a}>
              <Path
                d={`M${60 + a * 0.25} 46 Q${60 + a * 0.5 + (i % 2 ? 4 : -4)} ${34} ${x2} ${y2}`}
                stroke="#f4b8c6"
                strokeWidth={4.5}
                fill="none"
                strokeLinecap="round"
              />
              <Circle cx={x2} cy={y2} r={2.6} fill="#9fe0b8" />
            </G>
          )
        })}
      </G>
      <Path
        d="M49 70 C47 60 49 52 51 47 L69 47 C71 52 73 60 71 70 Z"
        fill="#e79ea0"
        stroke={SOFT}
      />
      <Ellipse cx={60} cy={47} rx={12} ry={4} fill="#f0b2b8" />
    </G>
  ),
  'sea cucumber': () => (
    <G>
      <Path
        d="M96 52 l6 -6 M98 54 l8 -2 M96 56 l6 4"
        stroke="#e6b07a"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Path
        d="M18 60 C18 50 36 46 60 46 C84 46 98 50 100 57 C98 65 84 68 60 68 C36 68 18 68 18 60 Z"
        fill="#a85f40"
        stroke={SOFT}
      />
      {[28, 40, 52, 64, 76, 88].map((x, i) => (
        <Circle key={x} cx={x} cy={i % 2 ? 51 : 54} r={2.4} fill="#e48a4a" />
      ))}
      {[30, 44, 58, 72, 86].map((x) => (
        <Path
          key={x}
          d={`M${x} 67 l0 3`}
          stroke="#8a4a32"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
    </G>
  ),
  'glass sponge': (uid) => (
    <G>
      <Defs>
        <ClipPath id={`${uid}v`}>
          <Path d="M48 70 C46 52 38 30 36 8 L84 8 C82 30 74 52 72 70 Z" />
        </ClipPath>
      </Defs>
      <Path
        d="M48 70 C46 52 38 30 36 8 L84 8 C82 30 74 52 72 70 Z"
        fill="rgba(240,234,214,.9)"
        stroke="#cfc4a3"
      />
      <G clipPath={`url(#${uid}v)`} stroke="#d4c8a6" strokeWidth={1}>
        {Array.from({ length: 10 }).map((_, i) => (
          <G key={i}>
            <Path d={`M${20 + i * 9} 0 l30 72`} />
            <Path d={`M${100 - i * 9} 0 l-30 72`} />
          </G>
        ))}
      </G>
      <Ellipse cx={60} cy={8} rx={24} ry={4} fill="#ede5cc" stroke="#cfc4a3" />
      <Ellipse cx={60} cy={8} rx={18} ry={2.4} fill="#c8bd9b" />
    </G>
  ),
}

const aliases: Record<string, string> = {
  'koi dragon': 'koi',
  'celestial ray': 'manta ray',
  'moon jellyfish': 'moon jelly',
}

const categoryDefaults: Record<string, string> = {
  'tropical-reef': 'ocellaris clownfish',
  freshwater: 'betta',
  'sharks-rays': 'manta ray',
  'deep-sea': 'lanternfish',
  jellyfish: 'moon jelly',
  crustaceans: 'hermit crab',
  mollusks: 'common octopus',
  'marine-invertebrates': 'sunflower star',
}

const motions: Record<string, CreatureMotion> = {
  'moon jelly': 'float',
  'sea nettle': 'float',
  "lion's mane jelly": 'float',
  'comb jelly': 'float',
  'common octopus': 'float',
  'chambered nautilus': 'float',
  'blue dragon sea slug': 'float',
  'hermit crab': 'crawl',
  'porcelain crab': 'crawl',
  'spiny lobster': 'crawl',
  'mantis shrimp': 'crawl',
  'cleaner shrimp': 'crawl',
  'sea cucumber': 'crawl',
  'sunflower star': 'sessile',
  'sea urchin': 'sessile',
  anemone: 'sessile',
  'glass sponge': 'sessile',
  'upside-down jelly': 'sessile',
}

export function speciesKey(species?: string, category?: string) {
  const key = (species || '').toLowerCase().trim()
  const resolved = aliases[key] || key
  if (renderers[resolved]) return resolved
  return categoryDefaults[category || ''] || 'bluegill'
}

export function creatureMotion(species?: string, category?: string): CreatureMotion {
  return motions[speciesKey(species, category)] || 'swim'
}

export function CreatureSVG({ species, category }: { species?: string; category?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const key = speciesKey(species, category)
  return (
    <Svg

      viewBox="0 0 120 72"

      width="100%" height="100%"
    >
      {renderers[key](uid)}
    </Svg>
  )
}

/* ---------- habitat props ---------- */

export type DecorType = 'coral' | 'grass' | 'rocks' | 'shell' | 'pebbles' | 'driftwood'
export type DecorColor = 'coral' | 'mint' | 'violet' | 'sand' | 'natural'

const decorPalette: Record<DecorType, Record<DecorColor, string>> = {
  coral: {
    natural: '#e98e7f',
    coral: '#f08a63',
    mint: '#79c3a3',
    violet: '#9b86d0',
    sand: '#e2bd84',
  },
  grass: {
    natural: '#5f9e72',
    coral: '#d9826a',
    mint: '#6fbf95',
    violet: '#8a7cc4',
    sand: '#b9a467',
  },
  rocks: {
    natural: '#7c8786',
    coral: '#a77e72',
    mint: '#7f9a90',
    violet: '#857e99',
    sand: '#a8997c',
  },
  shell: {
    natural: '#efe1c7',
    coral: '#f2b49b',
    mint: '#cfe6d8',
    violet: '#ddd2ef',
    sand: '#ecd3a2',
  },
  pebbles: {
    natural: '#b8c0bb',
    coral: '#d6aa9c',
    mint: '#a9c9bb',
    violet: '#b4abc9',
    sand: '#d5c3a0',
  },
  driftwood: {
    natural: '#9a7351',
    coral: '#a5684e',
    mint: '#8a8565',
    violet: '#86707e',
    sand: '#b08e66',
  },
}

const SHADE = 'rgba(20,40,40,.18)'
const SHINE = 'rgba(255,255,255,.32)'

export function DecorSVG({ type, color }: { type: DecorType; color: DecorColor }) {
  const c = decorPalette[type]?.[color] ?? decorPalette[type]?.natural ?? '#999'
  return (
    <Svg viewBox="0 0 100 100" width="100%" height="100%">
      <Ellipse cx={50} cy={95} rx={type === 'driftwood' ? 44 : 30} ry={4} fill="rgba(0,0,0,.12)" />
      {type === 'coral' && (
        <G strokeLinecap="round" fill="none">
          {[
            'M50 94 L50 56',
            'M50 72 C42 66 34 58 32 42',
            'M50 64 C58 58 66 50 68 34',
            'M33 54 C27 50 23 44 22 36',
            'M66 46 C74 44 78 38 80 30',
            'M50 56 C48 46 50 38 54 26',
          ].map((d) => (
            <G key={d}>
              <Path d={d} stroke={c} strokeWidth={9} />
              <Path d={d} stroke={SHINE} strokeWidth={2.5} transform="translate(-1.5 0)" />
            </G>
          ))}
          {[
            [32, 42],
            [68, 34],
            [22, 36],
            [80, 30],
            [54, 26],
          ].map(([x, y]) => (
            <Circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r={5.5}
              fill={c}
              stroke={SHINE}
              strokeWidth={1.5}
            />
          ))}
        </G>
      )}
      {type === 'grass' && (
        <G>
          {[
            [
              'M40 96 C34 76 44 60 38 40 C34 26 40 14 44 6 C48 18 46 30 50 44 C54 62 46 78 48 96 Z',
              'M44 92 C42 70 46 50 44 10',
            ],
            [
              'M52 96 C56 80 50 66 58 50 C64 38 62 26 68 16 C72 30 68 42 66 54 C62 70 62 82 60 96 Z',
              'M56 92 C58 74 60 56 66 22',
            ],
            [
              'M30 96 C26 86 30 76 24 64 C20 56 22 48 26 42 C32 52 32 60 34 70 C36 80 36 88 36 96 Z',
              'M32 92 C30 80 28 62 26 46',
            ],
          ].map(([blade, rib]) => (
            <G key={blade}>
              <Path d={blade} fill={c} stroke={SHADE} />
              <Path d={rib} stroke={SHINE} strokeWidth={1.6} fill="none" />
            </G>
          ))}
        </G>
      )}
      {type === 'rocks' && (
        <G>
          <Path d="M12 94 C10 76 22 60 38 58 C54 56 64 70 64 94 Z" fill={c} stroke={SHADE} />
          <Path
            d="M22 72 C26 64 34 62 42 63"
            stroke={SHINE}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
          <Path d="M52 94 C52 80 62 72 74 72 C86 72 92 82 90 94 Z" fill={c} stroke={SHADE} />
          <Path d="M52 94 C52 80 62 72 74 72 C86 72 92 82 90 94 Z" fill={SHADE} />
          <Path
            d="M62 80 C66 76 72 75 76 76"
            stroke={SHINE}
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
          />
          <Ellipse cx={40} cy={93} rx={8} ry={4} fill={c} stroke={SHADE} />
          <Circle cx={30} cy={80} r={2} fill="rgba(110,160,110,.55)" />
        </G>
      )}
      {type === 'shell' && (
        <G>
          <Path d="M40 92 L35 84 L46 86 Z M60 92 L65 84 L54 86 Z" fill={c} stroke={SHADE} />
          <Path
            d="M50 92 L32 86 C20 78 18 64 26 54 C33 46 42 43 50 43 C58 43 67 46 74 54 C82 64 80 78 68 86 Z"
            fill={c}
            stroke={SHADE}
          />
          {[-26, -15, -5, 5, 15, 26].map((dx) => (
            <Path
              key={dx}
              d={`M50 91 L${50 + dx} ${dx === 0 ? 44 : 47 + Math.abs(dx) * 0.2}`}
              stroke={SHADE}
              strokeWidth={1.4}
            />
          ))}
          <Path
            d="M34 60 C40 52 46 50 50 50"
            stroke={SHINE}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
          />
        </G>
      )}
      {type === 'pebbles' && (
        <G stroke={SHADE}>
          <Ellipse cx={30} cy={90} rx={12} ry={6} fill={c} />
          <Ellipse cx={50} cy={88} rx={10} ry={7} fill="#d8d2c2" />
          <Ellipse cx={68} cy={91} rx={13} ry={5.5} fill={c} />
          <Ellipse cx={42} cy={93} rx={7} ry={3.5} fill="#9aa3a0" />
          <Ellipse cx={58} cy={93} rx={6} ry={3} fill="#e8dfcc" />
          <Ellipse cx={47} cy={85} rx={4} ry={2} fill={SHINE} stroke="none" />
        </G>
      )}
      {type === 'driftwood' && (
        <G>
          <Path
            d="M56 80 C58 66 64 58 74 50"
            stroke={c}
            strokeWidth={6}
            fill="none"
            strokeLinecap="round"
          />
          <Path d="M74 50 l6 -4 M70 54 l2 -7" stroke={c} strokeWidth={3} strokeLinecap="round" />
          <Path
            d="M6 88 C22 80 42 82 60 76 C74 72 86 70 95 74 C94 81 82 81 72 85 C54 92 30 94 8 94 Z"
            fill={c}
            stroke={SHADE}
          />
          <Path
            d="M16 88 C32 84 48 85 64 80 M24 91 C40 89 56 88 74 82"
            stroke={SHADE}
            strokeWidth={1.3}
            fill="none"
          />
          <Ellipse cx={42} cy={86} rx={4} ry={2.2} fill="none" stroke={SHADE} strokeWidth={1.6} />
          <Path
            d="M30 82 C34 74 30 66 34 60 M34 64 l5 -2"
            stroke="#6fbf95"
            strokeWidth={2.2}
            fill="none"
            strokeLinecap="round"
          />
        </G>
      )}
    </Svg>
  )
}

/* ---------- angler ---------- */

const anglerLooks = [
  { shirt: '#ef8a62', hat: '#ead8a4', skin: '#f2c5a0', hair: '#5b3d2e', pants: '#4a5a7a' },
  { shirt: '#7e79b8', hat: '#f2b8c6', skin: '#c98d66', hair: '#2b2220', pants: '#3f5a5a' },
  { shirt: '#5fa383', hat: '#9cc7e6', skin: '#e7b48f', hair: '#a8643a', pants: '#5a4a6a' },
]

export function AnglerSVG({
  variant = 0,
}: {
  variant?: number
}) {
  const look = anglerLooks[variant % anglerLooks.length]
  return (
    <Svg viewBox="0 0 220 170" width="100%" height="100%">
      <Ellipse cx={56} cy={156} rx={44} ry={5} fill="rgba(30,50,40,.18)" />
      {/* cooler seat */}
      <Rect x={18} y={118} width={56} height={36} rx={6} fill="#e9eef0" stroke={SOFT} />
      <Rect x={16} y={112} width={60} height={10} rx={4} fill="#2f8f8b" />
      <Rect x={38} y={128} width={16} height={4} rx={2} fill="#c8d3d6" />
      {/* back leg */}
      <Path
        d="M42 112 L72 110"
        stroke={look.pants}
        strokeWidth={13}
        strokeLinecap="round"
        opacity={0.85}
      />
      <Path
        d="M73 110 L80 142"
        stroke={look.pants}
        strokeWidth={11}
        strokeLinecap="round"
        opacity={0.85}
      />
      <Ellipse cx={85} cy={146} rx={9} ry={4.5} fill="#3b3b46" />
      {/* back arm */}
      <Path
        d="M50 82 C54 96 62 104 72 106"
        stroke={look.shirt}
        strokeWidth={9}
        fill="none"
        strokeLinecap="round"
      />
      {/* torso */}
      <Path
        d="M32 117 C28 98 31 81 41 73 C49 67 62 68 67 77 C71 87 69 105 63 117 Z"
        fill={look.shirt}
        stroke={SOFT}
      />
      <Path d="M47 74 L50 84 L55 74" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth={2} />
      {/* front leg */}
      <Path d="M44 116 L78 116" stroke={look.pants} strokeWidth={14} strokeLinecap="round" />
      <Path d="M80 116 L86 146" stroke={look.pants} strokeWidth={12} strokeLinecap="round" />
      <Ellipse cx={91} cy={150} rx={10} ry={5} fill="#3b3b46" />
      {/* head */}
      <Rect x={48} y={62} width={9} height={9} rx={3} fill={look.skin} />
      <Circle cx={53} cy={50} r={17} fill={look.skin} stroke={SOFT} />
      <Path d="M37 50 C36 40 44 36 52 37 L40 54 Z" fill={look.hair} />
      <Circle cx={42} cy={53} r={3.6} fill={look.skin} stroke={SOFT} />
      <Path d="M34 44 C34 28 72 28 72 44 Z" fill={look.hat} stroke={SOFT} />
      <Ellipse cx={53} cy={44} rx={26} ry={5} fill={look.hat} stroke={SOFT} />
      <Path d="M36 41 C46 38 60 38 70 41" stroke="rgba(0,0,0,.12)" strokeWidth={2.5} fill="none" />
      <Circle cx={58} cy={52} r={1.9} fill={INK} />
      <Circle cx={66} cy={52} r={1.9} fill={INK} />
      <Path
        d="M59 59 q3.5 3 7 0"
        stroke="#7a4a3a"
        strokeWidth={1.5}
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={66} cy={57} r={2.8} fill="#f29a8f" opacity={0.45} />
      {/* rod: cork grip, reel, tapered blank, guides */}
      <Path d="M70 114 L96 90" stroke="#c99a64" strokeWidth={6} strokeLinecap="round" />
      <Path d="M96 90 L150 52" stroke="#2f3d3a" strokeWidth={3} strokeLinecap="round" />
      <Path d="M150 52 L210 12" stroke="#2f3d3a" strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M84 102 L86 106" stroke="#46555a" strokeWidth={2.5} />
      <Circle cx={87} cy={111} r={7} fill="#46555a" stroke={SOFT} />
      <Circle cx={87} cy={111} r={3.2} fill="#9fb0b3" />
      <Path d="M87 111 L95 115" stroke="#46555a" strokeWidth={2} strokeLinecap="round" />
      <Circle cx={96} cy={115.5} r={2} fill="#e9eef0" stroke="#46555a" />
      {[
        [120, 73],
        [150, 52],
        [180, 32],
        [198, 20],
      ].map(([x, y]) => (
        <Circle key={x} cx={x} cy={y + 2.2} r={1.7} fill="none" stroke="#2f3d3a" strokeWidth={1} />
      ))}
      <Path
        d="M89 105 L120 75 L150 54 L180 34 L198 22 L210 12"
        stroke="rgba(245,250,248,.9)"
        strokeWidth={0.9}
        fill="none"
      />
      <Circle cx={210} cy={12} r={1.8} fill="#2f3d3a" />
      {/* hands + front arm */}
      <Circle cx={78} cy={107} r={5.2} fill={look.skin} stroke={SOFT} />
      <Path
        d="M58 80 C62 92 66 98 72 99"
        stroke={look.shirt}
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M72 99 L88 95.5" stroke={look.skin} strokeWidth={7.5} strokeLinecap="round" />
      <Circle cx={90} cy={95.5} r={5.4} fill={look.skin} stroke={SOFT} />
    </Svg>
  )
}

/* ---------- river props ---------- */

export function RiverProps({ width, height }: { width: number; height: number }) {
  return (
    <>
      <Svg style={{ position: "absolute", left: width * 0, top: height * 0.56 }} width={width * 0.22} height={height * 0.23} viewBox="0 0 120 140">
        {[
          ['M30 140 C28 100 24 70 20 40', 20, 40],
          ['M46 140 C46 104 48 74 52 30', 52, 30],
          ['M64 140 C66 110 72 84 80 54', 80, 54],
        ].map(([d, x, y]) => (
          <G key={String(d)}>
            <Path
              d={String(d)}
              stroke="#5c8b5a"
              strokeWidth={3}
              fill="none"
              strokeLinecap="round"
            />
            <Rect x={Number(x) - 4} y={Number(y) - 4} width={8} height={22} rx={4} fill="#8a5a3c" />
          </G>
        ))}
        {[
          'M20 140 C14 116 8 100 2 88 C14 100 22 116 28 140 Z',
          'M38 140 C36 112 32 92 30 76 C40 94 44 116 44 140 Z',
          'M56 140 C62 118 74 102 92 90 C80 108 68 122 64 140 Z',
          'M72 140 C82 124 96 116 112 112 C98 122 88 130 82 140 Z',
        ].map((d) => (
          <Path key={d} d={d} fill="#6fa36a" stroke="rgba(30,60,30,.2)" />
        ))}
      </Svg>
      <Svg style={{ position: "absolute", left: width * 0, top: height * 0.76 }} width={width * 0.2} height={height * 0.08} viewBox="0 0 120 50">
        <Path d="M6 48 C4 34 16 24 30 24 C44 24 52 36 50 48 Z" fill="#8c958f" />
        <Path
          d="M14 34 C18 30 24 28 30 29"
          stroke={SHINE}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
        <Path d="M44 48 C44 38 54 32 66 32 C78 32 84 40 82 48 Z" fill="#a3aaa2" />
        <Path d="M78 48 C78 42 86 38 94 38 C104 38 110 44 108 48 Z" fill="#7d8780" />
      </Svg>
      <Svg style={{ position: "absolute", left: width * 0.71, top: height * 0.73 }} width={width * 0.16} height={height * 0.08} viewBox="0 0 60 30">
        <Path
          d="M30 15 L58 12 C56 24 44 29 30 29 C14 29 2 23 2 15 C2 7 14 1 30 1 C42 1 52 4 56 8 Z"
          fill="#78ad6c"
        />
        <Path
          d="M30 15 L12 9 M30 15 L16 24 M30 15 L40 26"
          stroke="rgba(255,255,255,.3)"
          strokeWidth={1.2}
        />
        <Circle cx={22} cy={12} r={5} fill="#f6b8c8" />
        <Circle cx={22} cy={12} r={2} fill="#f8d77a" />
      </Svg>
      <Svg style={{ position: "absolute", left: width * 0.53, top: height * 0.86 }} width={width * 0.12} height={height * 0.06} viewBox="0 0 60 30">
        <Path
          d="M30 15 L58 12 C56 24 44 29 30 29 C14 29 2 23 2 15 C2 7 14 1 30 1 C42 1 52 4 56 8 Z"
          fill="#6c9f62"
        />
        <Path
          d="M30 15 L12 9 M30 15 L16 24 M30 15 L40 26"
          stroke="rgba(255,255,255,.3)"
          strokeWidth={1.2}
        />
      </Svg>
    </>
  )
}
