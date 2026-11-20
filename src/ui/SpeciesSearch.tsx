import { useId, useRef, useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { searchSpecies } from '../domain/species';
import { cx } from './ui';
import { SpeciesIcon } from './SpeciesArt';

/**
 * Search bar over every game species (accent-insensitive; "tordo", "pato" or "caça maior" find their groups).
 * Accessible combobox: arrows move, Enter picks, Escape closes.
 */
export function SpeciesSearch({ onPick, exclude = [], placeholder = 'Procurar espécie cinegética', label = 'Procurar espécie', className, icons = true }: {
  onPick: (id: string) => void; exclude?: string[]; placeholder?: string; label?: string; className?: string; icons?: boolean;
}) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const results = searchSpecies(q).filter((sp) => !exclude.includes(sp.id));
  const pick = (id: string) => { onPick(id); setQ(''); setHi(0); setOpen(false); inputRef.current?.blur(); };
  const show = open && (results.length > 0 || q.trim() !== '');

  return (
    <div className={cx('relative', className)}>
      <SearchIcon aria-hidden size={16} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label={label}
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show && results[hi] ? `${listId}-${results[hi].id}` : undefined}
        value={q}
        placeholder={placeholder}
        onChange={(e) => { setQ(e.target.value); setHi(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, results.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
          else if (e.key === 'Enter' && show && results[hi]) { e.preventDefault(); pick(results[hi].id); }
          else if (e.key === 'Escape') setOpen(false);
        }}
        className="w-full h-10 pl-9 pr-3 rounded-lg border border-stone-900/15 bg-white text-[15px] text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-mato-600/40 focus:border-mato-600 [&::-webkit-search-cancel-button]:hidden"
      />
      {show && (
        <ul id={listId} role="listbox" aria-label="Espécies" className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-auto rounded-xl border border-stone-900/10 bg-white py-1 shadow-[0_8px_24px_rgba(31,27,22,0.12)]">
          {results.length === 0 && <li className="px-3 py-2.5 text-sm text-stone-500">Nenhuma espécie cinegética com “{q.trim()}”</li>}
          {results.map((sp, i) => (
            <li key={sp.id} id={`${listId}-${sp.id}`} role="option" aria-selected={i === hi}
              onMouseDown={(e) => { e.preventDefault(); pick(sp.id); }} onMouseEnter={() => setHi(i)}
              className={cx('flex items-center justify-between gap-3 px-3 py-2 cursor-pointer text-[15px]', i === hi ? 'bg-mato-50 text-stone-900' : 'text-stone-800')}>
              <span className="flex items-center gap-2.5">{icons && <SpeciesIcon species={sp.id} size={20} className="text-latao-600" />}{sp.label}</span>
              <span className="text-xs text-stone-500 whitespace-nowrap">{sp.group} · {sp.kind}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
