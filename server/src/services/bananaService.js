import crypto from 'node:crypto';
import { config } from '../config.js';

/**
 * Generates a self-healing Doraemon 22nd-Century mathematical SVG puzzle
 * whose unknown "?" is guaranteed to be an integer from 0 to 9.
 */
export function generateProceduralDoraemonSvgPuzzle() {
  const solution = crypto.randomInt(0, 10);
  const templateIndex = crypto.randomInt(0, 3);

  let equationLine1 = '';
  let equationLine2 = '';
  let gadgetSubtitle = '';

  if (templateIndex === 0) {
    // Dorayaki Balance: A + ? = B
    const a = crypto.randomInt(1, 10);
    const total = a + solution;
    gadgetSubtitle = '4D POCKET DORAYAKI EQUATION';
    equationLine1 = `🟡 Dorayaki (${a})  +  🔔 Bell (?)  =  ${total}`;
    equationLine2 = `Find the missing Bell digit (0–9)`;
  } else if (templateIndex === 1) {
    // Time-Machine Multiplier: 2 * ? + C = D
    const c = crypto.randomInt(1, 9);
    const d = 2 * solution + c;
    gadgetSubtitle = 'TIME-MACHINE MATRIX DECODER';
    equationLine1 = `2 × [ 🚪 ? ]  +  ${c}  =  ${d}`;
    equationLine2 = `Solve for the Anywhere Door digit (0–9)`;
  } else {
    // Bamboo-Copter Subtraction: A - ? = B
    const b = crypto.randomInt(1, 10);
    const a = b + solution;
    gadgetSubtitle = 'BAMBOO-COPTER TELEMETRY';
    equationLine1 = `🚁 ${a}  −  [ ⚡ ? ]  =  ${b}`;
    equationLine2 = `Calculate the missing power cell (0–9)`;
  }

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="320" viewBox="0 0 560 320">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#07152e"/>
      <stop offset="55%" stop-color="#0b2854"/>
      <stop offset="100%" stop-color="#0055a5"/>
    </linearGradient>
    <linearGradient id="pocketGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#dbeafe"/>
    </linearGradient>
  </defs>
  <rect width="560" height="320" rx="22" fill="url(#bgGrad)"/>
  <g opacity="0.16" stroke="#38bdf8" stroke-width="1">
    <path d="M0 40 H560 M0 80 H560 M0 120 H560 M0 160 H560 M0 200 H560 M0 240 H560 M0 280 H560"/>
    <path d="M40 0 V320 M80 0 V320 M120 0 V320 M160 0 V320 M200 0 V320 M240 0 V320 M280 0 V320 M320 0 V320 M360 0 V320 M400 0 V320 M440 0 V320 M480 0 V320 M520 0 V320"/>
  </g>
  <rect x="20" y="20" width="520" height="280" rx="18" fill="none" stroke="#38bdf8" stroke-width="2" stroke-opacity="0.55"/>
  <rect x="34" y="34" width="240" height="28" rx="14" fill="#0096e6" fill-opacity="0.28" stroke="#38bdf8" stroke-opacity="0.6"/>
  <text x="154" y="53" fill="#7dd3fc" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="700" text-anchor="middle" letter-spacing="1.4">${gadgetSubtitle}</text>
  <circle cx="500" cy="48" r="14" fill="#ffd43b" stroke="#b45309" stroke-width="2.5"/>
  <line x1="487" y1="48" x2="513" y2="48" stroke="#92400e" stroke-width="2"/>
  <circle cx="500" cy="52" r="3" fill="#78350f"/>

  <rect x="44" y="88" width="472" height="128" rx="16" fill="#041024" fill-opacity="0.82" stroke="#0096e6" stroke-width="2"/>
  <text x="280" y="148" fill="#f8fbff" font-family="Consolas, Segoe UI, monospace" font-size="27" font-weight="800" text-anchor="middle">${equationLine1}</text>
  <text x="280" y="188" fill="#ffd43b" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="600" text-anchor="middle">${equationLine2}</text>

  <path d="M210 236 H350 A70 55 0 0 1 210 236 Z" fill="url(#pocketGrad)" opacity="0.92"/>
  <text x="280" y="294" fill="#93c5fd" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="600" text-anchor="middle">SELF-HEALING 4D POCKET SVG GENERATOR • OFFLINE READY</text>
</svg>`.trim();

  const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;

  return {
    puzzleId: `svg-${crypto.randomUUID()}`,
    questionImageUrl: dataUri,
    solution,
    source: 'procedural-svg-fallback'
  };
}

export async function fetchBananaPuzzle({ forceFallback = config.forceSvgFallback } = {}) {
  if (forceFallback) {
    return generateProceduralDoraemonSvgPuzzle();
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.bananaApiTimeoutMs);

  try {
    const response = await fetch(config.bananaApiUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`Banana API HTTP ${response.status}`);
    }

    const data = await response.json();
    const solution = Number(data?.solution);
    if (
      typeof data?.question === 'string' &&
      data.question.startsWith('http') &&
      Number.isInteger(solution) &&
      solution >= 0 &&
      solution <= 9
    ) {
      return {
        puzzleId: `banana-${crypto.randomUUID()}`,
        questionImageUrl: data.question,
        solution,
        source: 'banana-api'
      };
    }

    throw new Error('Invalid Banana API payload shape');
  } catch (err) {
    const fallback = generateProceduralDoraemonSvgPuzzle();
    fallback.fallbackReason = err?.message || 'Remote API unavailable';
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
