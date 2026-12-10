import { useMemo, useState } from 'react';
import { Search, MapPin, Calendar, Filter, Sparkles, Tag, User } from 'lucide-react';
import { CATEGORIES } from '../data/demoData';

export default function ItemFeed({ items, matches, onSelectMatch, onReportNew }) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const getBestMatchForItem = (itemId) => {
    const related = matches.filter((m) => m.lostItemId === itemId || m.foundItemId === itemId);
    if (related.length === 0) return null;
    return related.sort((a, b) => b.score - a.score)[0];
  };

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          const hay = `${item.title} ${item.description} ${item.location} ${item.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [items, typeFilter, categoryFilter, statusFilter, query]);

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Search & Filter Controls */}
      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items by title, description, brand, or location..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {['all', 'lost', 'found'].map((t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                  typeFilter === t
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {t === 'all' ? 'All Items' : `${t} Only`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-400 font-medium">
            <Filter className="w-3.5 h-3.5 text-sky-400" /> Filters:
          </span>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 focus:border-sky-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="matched">Matched</option>
            <option value="recovered">Recovered</option>
          </select>

          <span className="ml-auto text-slate-400">
            Showing <strong className="text-white">{filteredItems.length}</strong> of {items.length} items
          </span>
        </div>
      </div>

      {/* Item Grid */}
      {filteredItems.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-slate-300 font-medium">No items match your current search or filters.</p>
          <button
            onClick={() => {
              setQuery('');
              setTypeFilter('all');
              setCategoryFilter('all');
              setStatusFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredItems.map((item) => {
            const bestMatch = getBestMatchForItem(item.id);
            return (
              <div key={item.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                <div className="relative h-44 bg-slate-950">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                        item.type === 'lost'
                          ? 'bg-rose-500/90 text-white'
                          : 'bg-sky-500/90 text-slate-950'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-950/85 text-slate-200 border border-slate-700 capitalize">
                      {item.status}
                    </span>
                  </div>

                  {bestMatch && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/90 text-slate-950 shadow-md flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> {bestMatch.score}% Match
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-sky-400 font-medium">
                      <Tag className="w-3 h-3" /> {item.category}
                    </div>
                    <h3 className="font-display font-semibold text-white text-base leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-400" />
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        {item.reporterName}
                      </span>
                    </div>
                  </div>

                  {bestMatch ? (
                    <button
                      onClick={() => onSelectMatch(bestMatch)}
                      className="w-full py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/35 text-sky-300 text-xs font-semibold transition cursor-pointer"
                    >
                      View {bestMatch.score}% Match &amp; Verify →
                    </button>
                  ) : (
                    <button
                      onClick={() => onReportNew(item.type === 'lost' ? 'report-found' : 'report-lost')}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium transition cursor-pointer"
                    >
                      {item.type === 'lost' ? 'Report If You Found This' : 'Report Matching Lost Item'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
