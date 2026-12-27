// The icon on the phone: Stub's face, the owner's pick of 27 Dec 2026 (docs/internal/design/mobile-app.md §9). Drawn on
// the logo's 64 × 64 grid, bolder than the mascot itself (packages/shared/src/mascot.ts): no outline, no arms, big eyes.
import { LIGHT_CREAM, LIGHT_GOLD, LOGO_INK } from '../../../packages/shared/src/logo.ts';

/** The ticket on the grid; `round`: the radius of its corners. */
export const FACE = { left: 8, right: 56, top: 14, bottom: 50, round: 4 };
const TICKET = 'M12 14H52Q56 14 56 18V27A5 5 0 0 0 56 37V46Q56 50 52 50H12Q8 50 8 46V37A5 5 0 0 0 8 27V18Q8 14 12 14Z';
const [NIGHT, TOP, AMBER, TORN, CHEEK] = ['#08061a', '#22174f', '#ff9440', '#b8661a', '#ff7f5e'];
const EYES = [19.5, 32.5];

const svg = (from, size, inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${from} ${from} ${size} ${size}">${inner}</svg>`;
const turned = (scale, inner) => `<g data-stub transform="translate(32 32) scale(${scale}) rotate(-6) translate(-32 -32)">${inner}</g>`;
const defs = '<defs>'
  + `<linearGradient id="night" x2="1" y2="1"><stop stop-color="${TOP}"/><stop offset="1" stop-color="${NIGHT}"/></linearGradient>`
  + `<linearGradient id="paper" gradientUnits="userSpaceOnUse" x1="8" y1="12" x2="56" y2="52"><stop stop-color="${LIGHT_CREAM}"/><stop offset=".5" stop-color="${LIGHT_GOLD}"/><stop offset="1" stop-color="${AMBER}"/></linearGradient>`
  + `<radialGradient id="glow"><stop stop-color="${LIGHT_GOLD}" stop-opacity=".55"/><stop offset="1" stop-color="${LIGHT_GOLD}" stop-opacity="0"/></radialGradient></defs>`;
const glow = (r) => `<circle cx="32" cy="32" r="${r}" fill="url(#glow)"/>`;
const stub = `<path d="${TICKET}" fill="url(#paper)"/><path d="M44.5 18V47" stroke="${TORN}" stroke-width="2" stroke-dasharray="2.6 3" stroke-linecap="round"/>`
  + [14.8, 37.2].map((x) => `<ellipse cx="${x}" cy="38" rx="2.6" ry="1.7" fill="${CHEEK}" opacity=".5"/>`).join('')
  + EYES.map((x) => `<ellipse cx="${x}" cy="30" rx="3.5" ry="5.1" fill="${LOGO_INK}"/><circle cx="${x - 1.12}" cy="27.96" r="1.19" fill="#fff"/>`).join('')
  + `<path d="M22.5 39Q26 42.6 29.5 39" fill="none" stroke="${LOGO_INK}" stroke-width="2.2" stroke-linecap="round"/>`;

/** The iPhone's: the whole square, the phone rounds its corners. */
export const icon = () => svg(0, 64, `${defs}<path data-night d="M0 0H64V64H0Z" fill="url(#night)"/>${glow(34)}${turned(1.06, stub)}`);
/** Android's layers are 108 wide and it shows a shape of its own out of the middle 72: one grid is those 72. */
const layer = (inner) => svg(-16, 96, inner);
export const foreground = () => layer(`${defs}${glow(34)}${turned(1, stub)}`);
export const background = () => layer(`${defs}<path data-night d="M-16 -16H80V80H-16Z" fill="url(#night)"/>`);
/** Where the phone paints the icon in its own colours ("themed icons"): only the shape counts, the face is cut out of it. */
export const mono = () => layer(turned(1, `<path fill="#fff" fill-rule="evenodd" d="${TICKET}`
  + EYES.map((x) => `M${x - 3.7} 30a3.7 5.3 0 1 0 7.4 0a3.7 5.3 0 1 0 -7.4 0Z`).join('')
  + 'M21.4 38.6a1.2 1.2 0 0 1 2-1.4Q26 40 28.6 37.2a1.2 1.2 0 0 1 2 1.4Q26 44.6 21.4 38.6Z'
  + [18, 25, 32, 39].map((y) => `M43.2 ${y}h2.8v4.4h-2.8Z`).join('')
  + '"/>'));
/** While the app opens. Android shows a circle out of its middle, so the light ends inside it. */
export const opening = () => svg(-5, 74, `${defs}${glow(29.5)}${turned(0.84, stub)}`);
