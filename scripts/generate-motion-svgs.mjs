import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'motion');

fs.mkdirSync(OUT_DIR, { recursive: true });

function wrapSvg({ accent, tag, css, body, floorY = 98 }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120" width="180" height="120" role="img" aria-label="${tag}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#19192B"/>
      <stop offset="100%" stop-color="#10101A"/>
    </linearGradient>
    <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse">
      <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#ffffff" stroke-opacity="0.04" stroke-width="0.8"/>
    </pattern>
  </defs>
  <style>
    .limb { stroke: #E2E6F3; stroke-width: 4.5; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    .limb-hi { stroke: ${accent}; stroke-width: 4.8; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    .limb-dim { stroke: #8B93B2; stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; fill: none; }
    .head { fill: #19192B; stroke: #E2E6F3; stroke-width: 3; }
    .joint { fill: ${accent}; }
    .arc { fill: none; stroke: ${accent}; stroke-width: 1.8; stroke-dasharray: 4 3; stroke-opacity: 0.72; stroke-linecap: round; }
    .prop { fill: #25253A; stroke: #3E3E5E; stroke-width: 1.5; }
    .tag { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 7.5px; font-weight: 700; letter-spacing: 0.08em; fill: ${accent}; opacity: 0.9; }
    ${css}
  </style>
  <rect width="180" height="120" rx="8" fill="url(#bg)"/>
  <rect width="180" height="120" rx="8" fill="url(#grid)"/>
  <line x1="14" y1="${floorY}" x2="166" y2="${floorY}" stroke="#393958" stroke-width="1.5" stroke-linecap="round"/>
  <rect x="0" y="0" width="180" height="2" fill="${accent}" fill-opacity="0.65"/>
  <text x="10" y="15" class="tag">${tag.toUpperCase()}</text>
  ${body}
</svg>
`;
}

const MOTIONS = {
  'wrist-mobility': {
    accent: '#FBBF24',
    tag: 'MOVILIDAD MUNECAS',
    css: `
      .rock { transform-origin: 90px 96px; animation: wristRock 2.1s ease-in-out infinite; }
      .pulse { animation: wristGlow 2.1s ease-in-out infinite; }
      @keyframes wristRock {
        0%, 100% { transform: translateX(-12px) rotate(-8deg); }
        50% { transform: translateX(15px) rotate(11deg); }
      }
      @keyframes wristGlow {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
    `,
    body: `
      <path d="M 74 44 Q 95 36 118 44" class="arc"/>
      <polygon points="118,44 112,40 113,47" fill="#FBBF24" opacity="0.8"/>
      <polygon points="74,44 80,40 79,47" fill="#FBBF24" opacity="0.8"/>
      <g class="rock">
        <line x1="56" y1="96" x2="72" y2="96" class="limb-dim"/>
        <line x1="72" y1="96" x2="72" y2="66" class="limb-dim"/>
        <line x1="72" y1="66" x2="112" y2="62" class="limb"/>
        <line x1="112" y1="62" x2="114" y2="95" class="limb-hi"/>
        <line x1="114" y1="95" x2="124" y2="95" class="limb-hi"/>
        <circle cx="127" cy="56" r="7.5" class="head"/>
        <circle cx="114" cy="95" r="4" class="joint pulse"/>
        <circle cx="112" cy="62" r="3" class="joint"/>
      </g>
    `,
  },

  'elbow-lean': {
    accent: '#FBBF24',
    tag: 'PLANCHE LEAN',
    css: `
      .lean { transform-origin: 112px 96px; animation: leanFwd 2.2s ease-in-out infinite; }
      @keyframes leanFwd {
        0%, 100% { transform: translateX(-8px) rotate(-3deg); }
        50% { transform: translateX(16px) rotate(5deg); }
      }
    `,
    body: `
      <path d="M 98 48 L 132 48" class="arc"/>
      <polygon points="134,48 127,44 127,52" fill="#FBBF24" opacity="0.85"/>
      <g class="lean">
        <line x1="40" y1="95" x2="76" y2="75" class="limb-dim"/>
        <line x1="76" y1="75" x2="116" y2="62" class="limb"/>
        <line x1="116" y1="62" x2="108" y2="96" class="limb-hi"/>
        <circle cx="130" cy="57" r="7.5" class="head"/>
        <circle cx="116" cy="62" r="3.4" class="joint"/>
        <circle cx="108" cy="96" r="3.4" class="joint"/>
      </g>
    `,
  },

  'shoulder-scapula': {
    accent: '#FBBF24',
    tag: 'HOMBROS Y ESCAPULAS',
    css: `
      .arm-l { transform-origin: 82px 54px; animation: armOrbitL 2.2s linear infinite; }
      .arm-r { transform-origin: 98px 54px; animation: armOrbitR 2.2s linear infinite; }
      @keyframes armOrbitL {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(-360deg); }
      }
      @keyframes armOrbitR {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
    `,
    body: `
      <circle cx="64" cy="54" r="18" class="arc"/>
      <circle cx="116" cy="54" r="18" class="arc"/>
      <circle cx="90" cy="36" r="8" class="head"/>
      <line x1="90" y1="45" x2="90" y2="76" class="limb"/>
      <line x1="78" y1="53" x2="102" y2="53" class="limb"/>
      <line x1="90" y1="76" x2="82" y2="97" class="limb-dim"/>
      <line x1="90" y1="76" x2="98" y2="97" class="limb-dim"/>
      <g class="arm-l">
        <line x1="82" y1="54" x2="56" y2="48" class="limb-hi"/>
        <circle cx="56" cy="48" r="3.2" class="joint"/>
      </g>
      <g class="arm-r">
        <line x1="98" y1="54" x2="124" y2="48" class="limb-hi"/>
        <circle cx="124" cy="48" r="3.2" class="joint"/>
      </g>
      <circle cx="82" cy="54" r="3" class="joint"/>
      <circle cx="98" cy="54" r="3" class="joint"/>
    `,
  },

  'hollow-core': {
    accent: '#A78BFA',
    tag: 'HOLLOW BODY',
    css: `
      .hollow { transform-origin: 90px 92px; animation: hollowRock 1.9s ease-in-out infinite; }
      @keyframes hollowRock {
        0%, 100% { transform: rotate(-10deg); }
        50% { transform: rotate(10deg); }
      }
    `,
    body: `
      <path d="M 52 60 Q 90 48 128 60" class="arc"/>
      <g class="hollow">
        <path d="M 42 74 Q 90 98 136 74" class="limb-hi"/>
        <line x1="42" y1="74" x2="26" y2="66" class="limb"/>
        <line x1="136" y1="74" x2="152" y2="66" class="limb-dim"/>
        <circle cx="48" cy="70" r="7" class="head"/>
        <circle cx="90" cy="86" r="3.5" class="joint"/>
      </g>
    `,
  },

  'ankle-knee': {
    accent: '#FBBF24',
    tag: 'TOBILLO Y RODILLA',
    css: `
      .knee-drive { animation: kneePulse 1.8s ease-in-out infinite; }
      @keyframes kneePulse {
        0%, 100% { transform: translateX(-8px); }
        50% { transform: translateX(12px); }
      }
    `,
    body: `
      <path d="M 88 54 L 122 54" class="arc"/>
      <polygon points="124,54 117,50 117,58" fill="#FBBF24"/>
      <line x1="58" y1="96" x2="72" y2="96" class="limb-dim"/>
      <g class="knee-drive">
        <line x1="72" y1="96" x2="74" y2="72" class="limb-dim"/>
        <line x1="74" y1="72" x2="96" y2="64" class="limb"/>
        <line x1="96" y1="64" x2="106" y2="68" class="limb-hi"/>
        <line x1="106" y1="68" x2="98" y2="96" class="limb-hi"/>
        <line x1="98" y1="96" x2="112" y2="96" class="limb-hi"/>
        <line x1="78" y1="66" x2="82" y2="42" class="limb"/>
        <circle cx="84" cy="34" r="7" class="head"/>
        <circle cx="106" cy="68" r="3.4" class="joint"/>
        <circle cx="98" cy="96" r="3.4" class="joint"/>
      </g>
    `,
  },

  'hip-mobility': {
    accent: '#34D399',
    tag: 'CADERA Y BALANCEO',
    css: `
      .leg-swing { transform-origin: 86px 66px; animation: legSwing 1.7s ease-in-out infinite; }
      @keyframes legSwing {
        0%, 100% { transform: rotate(-42deg); }
        50% { transform: rotate(52deg); }
      }
    `,
    body: `
      <path d="M 56 88 A 34 34 0 0 0 120 82" class="arc"/>
      <circle cx="86" cy="32" r="7.5" class="head"/>
      <line x1="86" y1="40" x2="86" y2="66" class="limb"/>
      <line x1="86" y1="48" x2="66" y2="54" class="limb-dim"/>
      <line x1="86" y1="66" x2="84" y2="97" class="limb-dim"/>
      <g class="leg-swing">
        <line x1="86" y1="66" x2="86" y2="97" class="limb-hi"/>
        <circle cx="86" cy="97" r="3.2" class="joint"/>
      </g>
      <circle cx="86" cy="66" r="3.5" class="joint"/>
    `,
  },

  'glute-bridge': {
    accent: '#A78BFA',
    tag: 'PUENTE DE GLUTEO',
    css: `
      .hips { transform-origin: 54px 92px; animation: bridgeLift 2.1s ease-in-out infinite; }
      @keyframes bridgeLift {
        0%, 100% { transform: rotate(10deg); }
        50% { transform: rotate(-16deg); }
      }
    `,
    body: `
      <path d="M 92 66 L 92 48" class="arc"/>
      <polygon points="92,46 88,53 96,53" fill="#A78BFA"/>
      <circle cx="44" cy="90" r="7" class="head"/>
      <g class="hips">
        <line x1="52" y1="92" x2="96" y2="76" class="limb-hi"/>
        <line x1="96" y1="76" x2="120" y2="76" class="limb"/>
        <line x1="120" y1="76" x2="128" y2="96" class="limb"/>
        <circle cx="96" cy="76" r="3.8" class="joint"/>
      </g>
    `,
  },

  'plyo-pogo': {
    accent: '#FBBF24',
    tag: 'PLIOMETRIA Y POGO',
    css: `
      .hop { animation: pogoJump 0.95s cubic-bezier(0.35, 0, 0.25, 1) infinite; }
      @keyframes pogoJump {
        0%, 100% { transform: translateY(0px) scaleY(0.95); }
        45% { transform: translateY(-22px) scaleY(1.03); }
      }
    `,
    body: `
      <path d="M 118 86 L 118 52" class="arc"/>
      <polygon points="118,50 114,57 122,57" fill="#FBBF24"/>
      <g class="hop" style="transform-origin: 90px 97px;">
        <circle cx="90" cy="40" r="7.5" class="head"/>
        <line x1="90" y1="48" x2="90" y2="73" class="limb"/>
        <line x1="90" y1="54" x2="76" y2="62" class="limb-dim"/>
        <line x1="90" y1="54" x2="104" y2="62" class="limb-dim"/>
        <line x1="90" y1="73" x2="85" y2="96" class="limb-hi"/>
        <line x1="90" y1="73" x2="95" y2="96" class="limb-hi"/>
        <circle cx="85" cy="96" r="3" class="joint"/>
        <circle cx="95" cy="96" r="3" class="joint"/>
      </g>
    `,
  },

  'pike-pushup': {
    accent: '#38BDF8',
    tag: 'PIKE PUSH-UP',
    css: `
      .pike-body { transform-origin: 134px 72px; animation: pikePress 2.2s ease-in-out infinite; }
      @keyframes pikePress {
        0%, 100% { transform: translate(0px, 0px) rotate(0deg); }
        50% { transform: translate(-10px, 14px) rotate(-10deg); }
      }
    `,
    body: `
      <rect x="128" y="72" width="28" height="26" rx="3" class="prop"/>
      <path d="M 60 58 L 50 82" class="arc"/>
      <g class="pike-body">
        <line x1="134" y1="72" x2="96" y2="42" class="limb-dim"/>
        <line x1="96" y1="42" x2="66" y2="70" class="limb-hi"/>
        <line x1="66" y1="70" x2="62" y2="96" class="limb-hi"/>
        <circle cx="56" cy="78" r="7" class="head"/>
        <circle cx="96" cy="42" r="3.4" class="joint"/>
        <circle cx="66" cy="70" r="3.4" class="joint"/>
      </g>
    `,
  },

  'inverted-row': {
    accent: '#F472B6',
    tag: 'REMO INVERTIDO',
    css: `
      .row-pull { transform-origin: 136px 95px; animation: rowLift 2.2s ease-in-out infinite; }
      @keyframes rowLift {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(17deg); }
      }
    `,
    body: `
      <line x1="36" y1="42" x2="112" y2="42" stroke="#53537A" stroke-width="4" stroke-linecap="round"/>
      <line x1="42" y1="42" x2="42" y2="98" stroke="#3E3E5E" stroke-width="2.5"/>
      <line x1="106" y1="42" x2="106" y2="98" stroke="#3E3E5E" stroke-width="2.5"/>
      <g class="row-pull">
        <line x1="136" y1="95" x2="98" y2="85" class="limb-dim"/>
        <line x1="98" y1="85" x2="62" y2="75" class="limb-hi"/>
        <line x1="68" y1="76" x2="72" y2="44" class="limb-hi"/>
        <circle cx="50" cy="72" r="7" class="head"/>
        <circle cx="72" cy="44" r="3.4" class="joint"/>
        <circle cx="68" cy="76" r="3.4" class="joint"/>
      </g>
    `,
  },

  'planche-pushup': {
    accent: '#38BDF8',
    tag: 'PSEUDO PLANCHE',
    css: `
      .press { transform-origin: 42px 94px; animation: pushPress 2s ease-in-out infinite; }
      @keyframes pushPress {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(15deg); }
      }
    `,
    body: `
      <path d="M 114 54 L 114 82" class="arc"/>
      <g class="press">
        <line x1="42" y1="94" x2="84" y2="78" class="limb-dim"/>
        <line x1="84" y1="78" x2="122" y2="62" class="limb-hi"/>
        <line x1="118" y1="64" x2="106" y2="96" class="limb-hi"/>
        <circle cx="134" cy="57" r="7" class="head"/>
        <circle cx="118" cy="64" r="3.4" class="joint"/>
      </g>
    `,
  },

  'chair-dips': {
    accent: '#38BDF8',
    tag: 'FONDOS Y COMPRESION',
    css: `
      .dip { animation: dipMove 2.1s ease-in-out infinite; }
      @keyframes dipMove {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(15px); }
      }
    `,
    body: `
      <rect x="44" y="64" width="26" height="34" rx="3" class="prop"/>
      <path d="M 110 44 L 110 72" class="arc"/>
      <g class="dip">
        <circle cx="84" cy="36" r="7" class="head"/>
        <line x1="84" y1="44" x2="84" y2="72" class="limb-hi"/>
        <line x1="84" y1="50" x2="66" y2="64" class="limb-hi"/>
        <line x1="84" y1="72" x2="126" y2="76" class="limb"/>
        <circle cx="84" cy="72" r="3.4" class="joint"/>
        <circle cx="66" cy="64" r="3.2" class="joint"/>
      </g>
    `,
  },

  'wall-handstand': {
    accent: '#38BDF8',
    tag: 'EQUILIBRIO INVERTIDO',
    css: `
      .hs { transform-origin: 90px 96px; animation: hsBalance 2.5s ease-in-out infinite; }
      @keyframes hsBalance {
        0%, 100% { transform: rotate(-4deg); }
        50% { transform: rotate(5deg); }
      }
    `,
    body: `
      <line x1="122" y1="20" x2="122" y2="98" stroke="#3E3E5E" stroke-width="3"/>
      <path d="M 76 30 Q 90 24 104 30" class="arc"/>
      <g class="hs">
        <line x1="90" y1="96" x2="90" y2="72" class="limb-hi"/>
        <line x1="90" y1="72" x2="90" y2="48" class="limb"/>
        <line x1="90" y1="48" x2="86" y2="24" class="limb-dim"/>
        <line x1="90" y1="48" x2="94" y2="24" class="limb-dim"/>
        <circle cx="82" cy="78" r="6.5" class="head"/>
        <circle cx="90" cy="96" r="3.6" class="joint"/>
        <circle cx="90" cy="72" r="3.2" class="joint"/>
      </g>
    `,
  },

  'arm-balance': {
    accent: '#F472B6',
    tag: 'BALANCE ISOMETRICO',
    css: `
      .hold { transform-origin: 84px 96px; animation: freezeFloat 2.4s ease-in-out infinite; }
      @keyframes freezeFloat {
        0%, 100% { transform: rotate(-3deg) translateY(0px); }
        50% { transform: rotate(4deg) translateY(-3px); }
      }
    `,
    body: `
      <path d="M 52 44 Q 96 34 134 48" class="arc"/>
      <g class="hold">
        <line x1="84" y1="96" x2="84" y2="74" class="limb-hi"/>
        <line x1="84" y1="74" x2="66" y2="76" class="limb"/>
        <line x1="66" y1="76" x2="112" y2="62" class="limb-hi"/>
        <line x1="112" y1="62" x2="136" y2="44" class="limb"/>
        <line x1="112" y1="62" x2="140" y2="68" class="limb-dim"/>
        <circle cx="58" cy="82" r="6.5" class="head"/>
        <circle cx="84" cy="96" r="3.6" class="joint"/>
        <circle cx="84" cy="74" r="3.4" class="joint"/>
      </g>
    `,
  },

  'dynamic-sweep': {
    accent: '#F472B6',
    tag: 'ROTACION DINAMICA',
    css: `
      .sweep { transform-origin: 90px 68px; animation: sweepOrbit 1.8s ease-in-out infinite; }
      @keyframes sweepOrbit {
        0%, 100% { transform: rotate(-28deg); }
        50% { transform: rotate(28deg); }
      }
    `,
    body: `
      <ellipse cx="90" cy="68" rx="52" ry="18" class="arc"/>
      <line x1="82" y1="96" x2="86" y2="68" class="limb-hi"/>
      <line x1="98" y1="96" x2="94" y2="68" class="limb-dim"/>
      <g class="sweep">
        <line x1="48" y1="54" x2="90" y2="68" class="limb-hi"/>
        <line x1="90" y1="68" x2="136" y2="52" class="limb"/>
        <circle cx="90" cy="56" r="6.5" class="head"/>
        <circle cx="48" cy="54" r="3.4" class="joint"/>
        <circle cx="136" cy="52" r="3.4" class="joint"/>
      </g>
      <circle cx="82" cy="96" r="3.4" class="joint"/>
    `,
  },

  'acro-tuck': {
    accent: '#F472B6',
    tag: 'ACROBACIA AEREA',
    css: `
      .flip { transform-origin: 90px 52px; animation: airFlip 1.6s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite; }
      @keyframes airFlip {
        0% { transform: translateY(20px) rotate(0deg); }
        45% { transform: translateY(-10px) rotate(-190deg); }
        100% { transform: translateY(20px) rotate(-360deg); }
      }
    `,
    body: `
      <path d="M 52 88 Q 90 18 128 88" class="arc"/>
      <g class="flip">
        <circle cx="90" cy="38" r="6.5" class="head"/>
        <path d="M 90 45 Q 78 58 92 64 Q 106 60 100 48" class="limb-hi"/>
        <circle cx="90" cy="54" r="3.2" class="joint"/>
      </g>
    `,
  },

  'v-up-core': {
    accent: '#A78BFA',
    tag: 'CORE COMPRESION V',
    css: `
      .torso { transform-origin: 90px 92px; animation: vTorso 1.8s ease-in-out infinite; }
      .legs { transform-origin: 90px 92px; animation: vLegs 1.8s ease-in-out infinite; }
      @keyframes vTorso {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(52deg); }
      }
      @keyframes vLegs {
        0%, 100% { transform: rotate(0deg); }
        50% { transform: rotate(-52deg); }
      }
    `,
    body: `
      <path d="M 60 56 Q 90 42 120 56" class="arc"/>
      <g class="torso">
        <line x1="90" y1="92" x2="48" y2="88" class="limb-hi"/>
        <line x1="56" y1="88" x2="36" y2="80" class="limb"/>
        <circle cx="42" cy="84" r="6.5" class="head"/>
      </g>
      <g class="legs">
        <line x1="90" y1="92" x2="140" y2="88" class="limb-hi"/>
        <circle cx="140" cy="88" r="3.2" class="joint"/>
      </g>
      <circle cx="90" cy="92" r="3.8" class="joint"/>
    `,
  },

  'side-wipers': {
    accent: '#A78BFA',
    tag: 'OBLICUOS ROTACION',
    css: `
      .wiper { transform-origin: 90px 88px; animation: wiperMove 2.2s ease-in-out infinite; }
      @keyframes wiperMove {
        0%, 100% { transform: rotate(-55deg); }
        50% { transform: rotate(55deg); }
      }
    `,
    body: `
      <path d="M 48 64 A 46 46 0 0 1 132 64" class="arc"/>
      <line x1="56" y1="92" x2="124" y2="92" class="limb-dim"/>
      <circle cx="90" cy="90" r="6.5" class="head"/>
      <g class="wiper">
        <line x1="90" y1="88" x2="90" y2="40" class="limb-hi"/>
        <circle cx="90" cy="40" r="3.6" class="joint"/>
      </g>
      <circle cx="90" cy="88" r="3.6" class="joint"/>
    `,
  },

  'lower-squat': {
    accent: '#A78BFA',
    tag: 'TREN INFERIOR',
    css: `
      .sq { animation: squatDown 2.1s ease-in-out infinite; }
      @keyframes squatDown {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(18px); }
      }
    `,
    body: `
      <path d="M 122 46 L 122 76" class="arc"/>
      <polygon points="122,78 118,71 126,71" fill="#A78BFA"/>
      <line x1="68" y1="96" x2="80" y2="96" class="limb-dim"/>
      <line x1="100" y1="96" x2="112" y2="96" class="limb-dim"/>
      <g class="sq">
        <circle cx="88" cy="30" r="7" class="head"/>
        <line x1="88" y1="38" x2="84" y2="62" class="limb"/>
        <line x1="86" y1="45" x2="108" y2="48" class="limb-dim"/>
        <line x1="84" y1="62" x2="104" y2="72" class="limb-hi"/>
        <line x1="104" y1="72" x2="104" y2="82" class="limb-hi"/>
        <line x1="84" y1="62" x2="72" y2="74" class="limb-dim"/>
        <circle cx="84" cy="62" r="3.5" class="joint"/>
        <circle cx="104" cy="72" r="3.4" class="joint"/>
      </g>
    `,
  },

  'calf-raise': {
    accent: '#A78BFA',
    tag: 'GEMELO Y TIBIAL',
    css: `
      .calf { animation: calfLift 1.8s ease-in-out infinite; }
      @keyframes calfLift {
        0%, 100% { transform: translateY(4px); }
        50% { transform: translateY(-10px); }
      }
    `,
    body: `
      <rect x="74" y="88" width="38" height="10" rx="2" class="prop"/>
      <path d="M 120 74 L 120 48" class="arc"/>
      <polygon points="120,46 116,53 124,53" fill="#A78BFA"/>
      <g class="calf">
        <circle cx="90" cy="32" r="7" class="head"/>
        <line x1="90" y1="40" x2="90" y2="64" class="limb"/>
        <line x1="90" y1="64" x2="90" y2="86" class="limb-hi"/>
        <line x1="90" y1="86" x2="102" y2="88" class="limb-hi"/>
        <circle cx="90" cy="86" r="3.6" class="joint"/>
      </g>
    `,
  },

  'split-flex': {
    accent: '#34D399',
    tag: 'APERTURA Y FLEX',
    css: `
      .flex-drop { animation: splitSink 2.8s ease-in-out infinite; }
      @keyframes splitSink {
        0%, 100% { transform: translateY(-8px); }
        50% { transform: translateY(6px); }
      }
    `,
    body: `
      <path d="M 90 36 L 90 54" class="arc"/>
      <polygon points="90,56 86,49 94,49" fill="#34D399"/>
      <g class="flex-drop">
        <circle cx="90" cy="48" r="7" class="head"/>
        <line x1="90" y1="56" x2="90" y2="82" class="limb"/>
        <line x1="90" y1="82" x2="34" y2="92" class="limb-hi"/>
        <line x1="90" y1="82" x2="146" y2="92" class="limb-hi"/>
        <line x1="90" y1="64" x2="72" y2="78" class="limb-dim"/>
        <line x1="90" y1="64" x2="108" y2="78" class="limb-dim"/>
        <circle cx="90" cy="82" r="3.8" class="joint"/>
      </g>
    `,
  },

  'cycling-cardio': {
    accent: '#34D399',
    tag: 'CARDIO CICLISMO',
    css: `
      .wheel { animation: spinWheel 1.4s linear infinite; }
      .w1 { transform-origin: 54px 82px; }
      .w2 { transform-origin: 126px 82px; }
      .crank { transform-origin: 88px 82px; animation: spinWheel 1.1s linear infinite; }
      @keyframes spinWheel {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    `,
    body: `
      <g class="wheel w1">
        <circle cx="54" cy="82" r="16" class="limb-dim"/>
        <line x1="54" y1="66" x2="54" y2="98" stroke="#34D399" stroke-width="1.5" opacity="0.6"/>
        <line x1="38" y1="82" x2="70" y2="82" stroke="#34D399" stroke-width="1.5" opacity="0.6"/>
      </g>
      <g class="wheel w2">
        <circle cx="126" cy="82" r="16" class="limb-dim"/>
        <line x1="126" y1="66" x2="126" y2="98" stroke="#34D399" stroke-width="1.5" opacity="0.6"/>
        <line x1="110" y1="82" x2="142" y2="82" stroke="#34D399" stroke-width="1.5" opacity="0.6"/>
      </g>
      <polyline points="54,82 82,58 116,58 126,82" class="limb-hi"/>
      <line x1="82" y1="58" x2="88" y2="82" class="limb"/>
      <line x1="116" y1="58" x2="88" y2="82" class="limb"/>
      <g class="crank">
        <line x1="88" y1="82" x2="88" y2="70" class="limb-hi"/>
        <circle cx="88" cy="70" r="3.4" class="joint"/>
      </g>
      <circle cx="88" cy="82" r="3.2" class="joint"/>
    `,
  },
};

const keys = Object.keys(MOTIONS);
for (const slug of keys) {
  const svg = wrapSvg(MOTIONS[slug]);
  fs.writeFileSync(path.join(OUT_DIR, `${slug}.svg`), svg, 'utf8');
}

console.log(`Generated ${keys.length} animated motion SVGs in ${OUT_DIR}`);
