import type { ComponentType, SVGProps } from 'react';
import { GiBoar, GiDeer, GiDove, GiDuck, GiFinch, GiFox, GiKiwiBird, GiRabbit, GiRam, GiRaven } from 'react-icons/gi';
import { getSpecies, speciesLabel, type SpeciesArt } from '../domain/species';
import { PartridgeIcon, PheasantIcon } from './GameBirds';
import { cx } from './ui';

// Animal silhouettes from game-icons.net (CC BY 3.0, by Lorc, Delapouite and contributors), via react-icons,
// plus a partridge and a pheasant drawn for this mockup (GameBirds.tsx).
// One drawing per family: the four thrushes share one, the ducks share one, and so on.
type Art = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>;
const ART: Record<SpeciesArt, Art> = {
  perdiz: PartridgeIcon,
  faisao: PheasantIcon,
  coelho: GiRabbit,
  pato: GiDuck,
  pombo: GiDove,
  tordo: GiFinch,
  limicola: GiKiwiBird,
  corvideo: GiRaven,
  raposa: GiFox,
  javali: GiBoar,
  cervideo: GiDeer,
  muflao: GiRam,
};

export function artOf(species: string): SpeciesArt {
  return getSpecies(species)?.art ?? 'perdiz';
}

/** The species' silhouette. Decorative unless a title is given. */
export function SpeciesIcon({ species, size = 20, className, title }: { species: string; size?: number; className?: string; title?: string }) {
  const Icon = ART[artOf(species)];
  return <Icon size={size} className={cx('flex-none', className)} aria-hidden={!title} aria-label={title} role={title ? 'img' : undefined} />;
}

/** Species silhouette in a brass-rimmed disc, like a cartridge head or a game-bag tag. */
export function SpeciesSeal({ species, size = 36, className }: { species: string; size?: number; className?: string }) {
  return (
    <span className={cx('flex-none inline-flex items-center justify-center rounded-full bg-latao-100 text-latao-700 ring-1 ring-inset ring-latao-300/70', className)} style={{ width: size, height: size }}>
      <SpeciesIcon species={species} size={Math.round(size * 0.58)} />
    </span>
  );
}

/** One species per family, in the order given: what a zone or a jornada hunts, at a glance. */
export function distinctArt(species: string[]): string[] {
  const seen = new Set<SpeciesArt>();
  return species.filter((sp) => {
    const a = artOf(sp);
    if (seen.has(a)) return false;
    seen.add(a);
    return true;
  });
}

/** Small inline row of silhouettes, for list rows and cards. */
export function SpeciesGlyphs({ species, size = 16, className, max = 4 }: { species: string[]; size?: number; className?: string; max?: number }) {
  const shown = distinctArt(species).slice(0, max);
  return (
    <span className={cx('inline-flex items-center gap-1 text-latao-600', className)} role="img" aria-label={species.map(speciesLabel).join(', ')}>
      {shown.map((sp) => <SpeciesIcon key={sp} species={sp} size={size} />)}
    </span>
  );
}

/**
 * The animals of a zone standing in a row over the contour map of a dark hero.
 * All the same size: a bigger first animal made it look as if there was more of that species.
 */
export function SpeciesFrieze({ species, className, max = 5, size = 56 }: { species: string[]; className?: string; max?: number; size?: number }) {
  const shown = distinctArt(species).slice(0, max);
  return (
    <div aria-hidden className={cx('flex items-end gap-3 text-latao-200', className)}>
      {shown.map((sp, i) => (
        <SpeciesIcon key={sp} species={sp} size={size} className={i === 0 ? 'opacity-90' : 'opacity-80'} />
      ))}
    </div>
  );
}
