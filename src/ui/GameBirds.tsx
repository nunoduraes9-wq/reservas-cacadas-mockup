import { useId, type SVGProps } from 'react';

// Partridge and pheasant drawn for this mockup, in the same solid-silhouette style as the
// game-icons.net drawings used for the other species (none of those is a partridge or a pheasant).

type Props = SVGProps<SVGSVGElement> & { size?: number | string; title?: string };

function Silhouette({ size = '1em', title, children, maskCuts, ...rest }: Props & { maskCuts: React.ReactNode }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} fill="currentColor" {...rest}>
      {title && <title>{title}</title>}
      <defs>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512">
          <rect width="512" height="512" fill="white" />
          <g fill="none" stroke="black" strokeWidth="13" strokeLinecap="round">{maskCuts}</g>
        </mask>
      </defs>
      <g mask={`url(#m${id})`}>{children}</g>
    </svg>
  );
}

const legs = (x1: number, x2: number, top: number) => (
  <g fill="none" stroke="currentColor" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round">
    <path d={`M${x1} ${top} L${x1 - 8} ${top + 62} M${x1 - 8} ${top + 62} L${x1 - 34} ${top + 70} M${x1 - 8} ${top + 62} L${x1 + 18} ${top + 72}`} />
    <path d={`M${x2} ${top} L${x2 + 6} ${top + 62} M${x2 + 6} ${top + 62} L${x2 - 20} ${top + 70} M${x2 + 6} ${top + 62} L${x2 + 32} ${top + 72}`} />
  </g>
);

/** Perdiz-vermelha: round body, short tail, barred flanks. Also used for the quail. */
export function PartridgeIcon(p: Props) {
  return (
    <Silhouette {...p} maskCuts={<>
      <path d="M196 300 Q212 342 202 384" />
      <path d="M232 292 Q250 340 240 392" />
      <path d="M268 288 Q286 338 278 394" />
      <circle cx="406" cy="172" r="2" strokeWidth="10" />
    </>}>
      <path d="M118 300 C118 222 196 182 286 188 C330 191 352 202 366 222 L386 160 C392 136 430 128 446 152 C452 162 452 172 448 180 L486 196 L444 204 C438 232 428 262 410 300 C398 344 374 374 336 394 C284 420 196 424 150 392 C128 376 96 368 58 378 L70 344 C94 336 112 324 118 300 Z" />
      {legs(244, 300, 402)}
    </Silhouette>
  );
}

/** Faisão: slimmer body and a long tail swept back and up. */
export function PheasantIcon(p: Props) {
  return (
    <Silhouette {...p} maskCuts={<>
      <circle cx="444" cy="146" r="2" strokeWidth="10" />
      <path d="M262 300 Q310 282 362 298" strokeWidth="10" />
    </>}>
      <path d="M220 342 Q124 276 30 212 L10 186 Q112 232 204 266 C238 222 298 206 350 212 C372 216 384 224 394 234 L406 160 C410 126 452 118 468 144 L502 160 L464 172 C462 210 454 250 440 286 C422 340 386 372 340 384 C298 394 254 380 220 342 Z" />
      <path d="M428 130 L418 100 L442 124 Z" />
      {legs(298, 346, 384)}
    </Silhouette>
  );
}
