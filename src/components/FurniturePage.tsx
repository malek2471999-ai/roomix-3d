import { useMemo, useState } from 'react';
import { useApp } from '../store/useApp';
import { CATALOG, ROOM_FILTERS, matchesRoomFilter } from '../data/catalog';
import { Plus, Search, Heart, Armchair } from 'lucide-react';

export default function FurniturePage() {
  const { addFurniture, getActive, setView, favorites, toggleFavorite } = useApp();
  const [roomFilter, setRoomFilter] = useState('all');
  const [q, setQ] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const project = getActive();

  const items = useMemo(() => CATALOG.filter(i =>
    matchesRoomFilter(i, roomFilter) &&
    (!onlyFav || favorites.includes(i.id)) &&
    (q.trim() === '' || (i.name + ' ' + i.tags.join(' ')).toLowerCase().includes(q.toLowerCase()))
  ), [roomFilter, q, onlyFav, favorites]);

  const handleAdd = (id: string) => {
    if (!project) {
      useApp.getState().newProject('My Room').then(() => {
        useApp.getState().addFurniture(id);
        setView('editor');
      });
      return;
    }
    addFurniture(id);
    setView('editor');
  };

  return (
    <div className="h-full surface-scroll safe-bottom-pad">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold">Furniture Library</h1>
          <p className="text-[var(--muted)] mt-1">Real 3D furniture. Tap an item to add it to your room.</p>
          {!project && <p className="text-sm text-[var(--accent)] mt-2">No project open — adding an item creates a new room automatically.</p>}
        </div>

        <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-[var(--bg)]/92 backdrop-blur border-b border-[var(--line)] mb-5">
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search furniture…" className="pl-11 pr-4 rounded-xl" />
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pt-3">
            <button className={`btn btn-sm ${onlyFav ? 'btn-primary' : ''}`} onClick={() => { setOnlyFav(v => !v); setRoomFilter('all'); }}><Heart size={14} /> Favorites</button>
            {ROOM_FILTERS.map(f => (
              <button key={f.id} className={`btn btn-sm ${roomFilter === f.id && !onlyFav ? 'btn-primary' : ''}`} onClick={() => { setRoomFilter(f.id); setOnlyFav(false); }}>{f.label}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map(item => (
            <div key={item.id} className="panel p-3 sm:p-4 flex flex-col min-w-0">
              <div className="h-28 sm:h-32 rounded-xl bg-[#f1ebe3] border border-[var(--line)] mb-3 flex items-center justify-center overflow-hidden relative">
                <FurniturePreview id={item.id} color={item.defaultColor} />
                <button className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/85 border border-[var(--line)] flex items-center justify-center" onClick={() => toggleFavorite(item.id)} aria-label="Favorite">
                  <Heart size={15} className={favorites.includes(item.id) ? 'text-[var(--accent)] fill-[var(--accent)]' : 'text-[#9a9188]'} />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-[14px] truncate">{item.name}</div>
                <div className="text-[11px] text-[var(--muted)] mt-1 capitalize">{item.category.replace('_',' & ')} · {item.material}</div>
                <div className="text-[10px] text-[#8a8f95] mt-1">{item.defaultSize.x.toFixed(2)}m × {item.defaultSize.z.toFixed(2)}m × {item.defaultSize.y.toFixed(2)}m</div>
              </div>
              <button className="btn btn-primary btn-sm mt-3" onClick={() => handleAdd(item.id)}><Plus size={14} /> Add</button>
            </div>
          ))}
        </div>

        {items.length === 0 && (
          <div className="panel p-10 text-center mt-4">
            <Armchair size={32} className="mx-auto text-[var(--muted)] mb-3" />
            <div className="font-medium mb-1">No items found</div>
            <p className="text-sm text-[var(--muted)]">Try a different category or search term.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function FurniturePreview({ id, color }: { id: string; color: string }) {
  const c = color;
  const dark = '#00000022';
  return (
    <svg width="140" height="110" viewBox="0 0 140 110">
      {id.includes('sofa') || id === 'armchair' ? (
        <g><rect x="20" y="50" width="100" height="30" rx="5" fill={c} /><rect x="20" y="35" width="100" height="22" rx="5" fill={c} /><rect x="22" y="52" width="10" height="25" rx="3" fill={dark} /><rect x="108" y="52" width="10" height="25" rx="3" fill={dark} /></g>
      ) : id.includes('bed') ? (
        <g><rect x="20" y="40" width="100" height="45" rx="4" fill={c} /><rect x="20" y="28" width="100" height="18" rx="4" fill="#b49b80" /><rect x="30" y="45" width="35" height="12" rx="4" fill="#f7f5f1" /></g>
      ) : id.includes('table') || id === 'desk' ? (
        <g><rect x="20" y="40" width="100" height="8" rx="2" fill={c} /><rect x="28" y="48" width="6" height="40" fill="#b49b80" /><rect x="106" y="48" width="6" height="40" fill="#b49b80" /></g>
      ) : id.includes('chair') ? (
        <g><rect x="45" y="50" width="50" height="8" rx="2" fill={c} /><rect x="45" y="25" width="50" height="30" rx="4" fill={c} /></g>
      ) : id === 'wardrobe' || id === 'cabinet' || id === 'tv-stand' || id === 'shelf' ? (
        <g><rect x="35" y="20" width="70" height="75" rx="4" fill={c} /><line x1="70" y1="20" x2="70" y2="95" stroke={dark} strokeWidth="2" /></g>
      ) : id.startsWith('kitchen-') ? (
        <g><rect x="20" y="38" width="100" height="52" rx="4" fill={c} /><rect x="18" y="30" width="104" height="12" rx="3" fill="#f4f1ec" /><line x1="55" y1="38" x2="55" y2="90" stroke={dark} strokeWidth="2" /><line x1="85" y1="38" x2="85" y2="90" stroke={dark} strokeWidth="2" /></g>
      ) : id === 'refrigerator' ? (
        <g><rect x="46" y="12" width="48" height="88" rx="5" fill={c} /><line x1="46" y1="52" x2="94" y2="52" stroke={dark} strokeWidth="2" /><rect x="84" y="30" width="3" height="14" rx="1.5" fill="#8a8f95" /><rect x="84" y="60" width="3" height="14" rx="1.5" fill="#8a8f95" /></g>
      ) : id === 'bathroom-vanity' ? (
        <g><rect x="28" y="48" width="84" height="42" rx="4" fill={c} /><ellipse cx="70" cy="48" rx="25" ry="8" fill="#f7f7f5" stroke="#d5dce2" strokeWidth="2" /></g>
      ) : id === 'toilet' ? (
        <g><rect x="55" y="20" width="30" height="28" rx="3" fill="#f7f7f5" /><ellipse cx="70" cy="68" rx="24" ry="26" fill="#f7f7f5" stroke="#d5dce2" strokeWidth="2" /></g>
      ) : id === 'bathtub' ? (
        <g><rect x="16" y="42" width="108" height="48" rx="14" fill="#f7f7f5" stroke="#d5dce2" strokeWidth="2" /><ellipse cx="70" cy="60" rx="42" ry="14" fill="#e8f0f4" /></g>
      ) : id === 'shower-screen' ? (
        <g><rect x="52" y="12" width="16" height="88" rx="3" fill="#b9dced88" stroke="#8f9ba3" strokeWidth="2" /></g>
      ) : id.includes('lamp') ? (
        <g><ellipse cx="70" cy="90" rx="18" ry="5" fill="#8a8f95" /><rect x="68" y="35" width="4" height="55" fill="#8a8f95" /><path d="M50 38 L90 38 L82 15 L58 15 Z" fill={c} /></g>
      ) : id === 'door' || id === 'sliding-door' ? (
        <g><rect x="45" y="15" width="50" height="85" rx="3" fill={c} /><circle cx="86" cy="60" r="3" fill="#c2a46d" /></g>
      ) : id === 'window' ? (
        <g><rect x="30" y="25" width="80" height="60" rx="3" fill="#eef3f7" stroke="#d5dce2" strokeWidth="3" /><rect x="35" y="30" width="32" height="50" fill="#b9dced88" /><rect x="73" y="30" width="32" height="50" fill="#b9dced88" /></g>
      ) : id === 'plant' ? (
        <g><path d="M58 75 L82 75 L78 95 L62 95 Z" fill="#a8734a" /><circle cx="70" cy="50" r="20" fill={c} /><circle cx="58" cy="62" r="12" fill={c} opacity="0.9" /></g>
      ) : id === 'rug' ? (
        <g><ellipse cx="70" cy="60" rx="52" ry="28" fill={c} /><ellipse cx="70" cy="60" rx="40" ry="20" fill="none" stroke={dark} strokeWidth="2" /></g>
      ) : id === 'tv' ? (
        <g><rect x="20" y="25" width="100" height="58" rx="4" fill="#2b3036" /><rect x="26" y="31" width="88" height="46" rx="1" fill="#43536a" /></g>
      ) : id === 'art' ? (
        <g><rect x="30" y="20" width="80" height="65" rx="3" fill="#a8734a" /><rect x="36" y="26" width="68" height="53" fill={c} /></g>
      ) : (
        <g><rect x="35" y="35" width="70" height="45" rx="5" fill={c} /></g>
      )}
    </svg>
  );
}
