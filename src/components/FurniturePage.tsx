import { useMemo, useState } from 'react';
import { useApp } from '../store/useApp';
import { CATALOG, CATALOG_CATEGORIES } from '../data/catalog';
import { Plus, Search } from 'lucide-react';

export default function FurniturePage() {
  const { addFurniture, getActive, setView } = useApp();
  const [cat, setCat] = useState<string>('all');
  const [q, setQ] = useState('');
  const project = getActive();

  const items = useMemo(() => {
    return CATALOG.filter(i => (cat === 'all' || i.category === cat) && (q.trim() === '' || (i.name + ' ' + i.tags.join(' ')).toLowerCase().includes(q.toLowerCase())));
  }, [cat, q]);

  const handleAdd = (id: string) => {
    if (!project) {
      // create a project then add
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
    <div className="h-full overflow-auto p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
          <div>
            <h1 className="text-2xl font-semibold">Furniture Library</h1>
            <p className="text-[var(--muted)] mt-1">Choose real 3D furniture and place it in your room. Click "Add to Room" to insert an item into the active project.</p>
            {!project && <p className="text-sm text-[#e8dcc5] mt-2">No project is open — adding an item will create a new room project automatically.</p>}
          </div>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search furniture..." className="pl-9 w-72" />
          </div>
        </div>

        <div className="flex gap-2 flex-wrap mb-5">
          <button className={`btn btn-sm ${cat === 'all' ? 'btn-primary' : ''}`} onClick={() => setCat('all')}>All</button>
          {CATALOG_CATEGORIES.map(c => (
            <button key={c.id} className={`btn btn-sm ${cat === c.id ? 'btn-primary' : ''}`} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {items.map(item => (
            <div key={item.id} className="panel p-4 flex flex-col">
              <div className="h-36 rounded-lg bg-gradient-to-b from-[#2a2f34] to-[#1a1d20] border border-[var(--line)] mb-3 flex items-center justify-center overflow-hidden">
                <FurniturePreview id={item.id} color={item.defaultColor} />
              </div>
              <div className="flex-1">
                <div className="font-medium">{item.name}</div>
                <div className="text-xs text-[var(--muted)] mt-1 capitalize">{item.category.replace('_',' & ')} · {item.material}</div>
                <div className="text-[11px] text-[#848c94] mt-1">{item.defaultSize.x.toFixed(2)}m × {item.defaultSize.z.toFixed(2)}m × {item.defaultSize.y.toFixed(2)}m</div>
              </div>
              <button className="btn btn-primary btn-sm mt-3 justify-center" onClick={() => handleAdd(item.id)}><Plus size={14} /> Add to Room</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function FurniturePreview({ id, color }: { id: string; color: string }) {
  // Simple SVG previews per category/type (visual only, real 3D is in editor)
  const c = color;
  const dark = '#00000033';
  return (
    <svg width="140" height="110" viewBox="0 0 140 110">
      {id.includes('sofa') || id === 'armchair' ? (
        <g>
          <rect x="20" y="50" width="100" height="30" rx="4" fill={c} />
          <rect x="20" y="35" width="100" height="22" rx="4" fill={c} />
          <rect x="22" y="52" width="10" height="25" rx="3" fill={dark} />
          <rect x="108" y="52" width="10" height="25" rx="3" fill={dark} />
          <rect x="25" y="78" width="8" height="10" rx="1" fill="#6b5a4a" />
          <rect x="107" y="78" width="8" height="10" rx="1" fill="#6b5a4a" />
        </g>
      ) : id.includes('bed') ? (
        <g>
          <rect x="20" y="40" width="100" height="45" rx="3" fill={c} />
          <rect x="20" y="28" width="100" height="18" rx="3" fill="#8a6a55" />
          <rect x="30" y="45" width="35" height="12" rx="4" fill="#f2f2f2" />
          <rect x="25" y="85" width="6" height="10" fill="#6b5a4a" />
          <rect x="109" y="85" width="6" height="10" fill="#6b5a4a" />
        </g>
      ) : id.includes('table') || id === 'desk' ? (
        <g>
          <rect x="20" y="40" width="100" height="8" rx="2" fill={c} />
          <rect x="28" y="48" width="6" height="40" fill="#8a6a4a" />
          <rect x="106" y="48" width="6" height="40" fill="#8a6a4a" />
        </g>
      ) : id.includes('chair') ? (
        <g>
          <rect x="45" y="50" width="50" height="8" rx="2" fill={c} />
          <rect x="45" y="25" width="50" height="30" rx="3" fill={c} />
          <rect x="48" y="58" width="5" height="30" fill="#8a6a4a" />
          <rect x="87" y="58" width="5" height="30" fill="#8a6a4a" />
        </g>
      ) : id === 'wardrobe' || id === 'cabinet' || id === 'tv-stand' ? (
        <g>
          <rect x="35" y="20" width="70" height="75" rx="3" fill={c} />
          <line x1="70" y1="20" x2="70" y2="95" stroke="#00000022" strokeWidth="2" />
          <rect x="60" y="58" width="6" height="3" rx="1" fill="#999" />
          <rect x="74" y="58" width="6" height="3" rx="1" fill="#999" />
        </g>
      ) : id === 'shelf' ? (
        <g>
          <rect x="35" y="15" width="70" height="85" rx="2" fill={c} />
          {[35,52,69,86].map(y => <line key={y} x1="38" y1={y} x2="102" y2={y} stroke="#00000025" strokeWidth="3" />)}
        </g>
      ) : id.includes('lamp') || id === 'ceiling-light' ? (
        <g>
          <ellipse cx="70" cy="90" rx="18" ry="5" fill="#666" />
          <rect x="68" y="35" width="4" height="55" fill="#777" />
          <path d="M50 38 L90 38 L82 15 L58 15 Z" fill={c} />
        </g>
      ) : id === 'door' || id === 'sliding-door' ? (
        <g>
          <rect x="45" y="15" width="50" height="85" rx="2" fill={c} />
          <circle cx="86" cy="60" r="3" fill="#d6c28b" />
          {id === 'sliding-door' && <rect x="52" y="25" width="18" height="65" rx="1" fill="#b9dced88" stroke="#fff" />}
        </g>
      ) : id === 'window' ? (
        <g>
          <rect x="30" y="25" width="80" height="60" rx="2" fill="#eef3f7" stroke="#cfd8e0" strokeWidth="3" />
          <rect x="35" y="30" width="32" height="50" fill="#b9dced88" />
          <rect x="73" y="30" width="32" height="50" fill="#b9dced88" />
        </g>
      ) : id === 'plant' ? (
        <g>
          <path d="M58 75 L82 75 L78 95 L62 95 Z" fill="#8a5a3a" />
          <circle cx="70" cy="50" r="20" fill={c} />
          <circle cx="58" cy="62" r="12" fill={c} opacity="0.9" />
          <circle cx="84" cy="60" r="13" fill={c} opacity="0.85" />
        </g>
      ) : id === 'rug' ? (
        <g>
          <ellipse cx="70" cy="60" rx="52" ry="28" fill={c} />
          <ellipse cx="70" cy="60" rx="40" ry="20" fill="none" stroke="#00000022" strokeWidth="2" />
        </g>
      ) : id === 'tv' ? (
        <g>
          <rect x="20" y="25" width="100" height="58" rx="3" fill="#1a1d21" />
          <rect x="26" y="31" width="88" height="46" rx="1" fill="#2a3a4a" />
          <rect x="62" y="83" width="16" height="8" fill="#333" />
        </g>
      ) : id === 'art' ? (
        <g>
          <rect x="30" y="20" width="80" height="65" rx="2" fill="#8a6a4a" />
          <rect x="36" y="26" width="68" height="53" fill={c} />
        </g>
      ) : (
        <g>
          <rect x="35" y="35" width="70" height="45" rx="4" fill={c} />
        </g>
      )}
    </svg>
  );
}
