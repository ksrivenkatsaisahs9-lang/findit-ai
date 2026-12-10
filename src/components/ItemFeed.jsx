import { useMemo, useState } from 'react';
import { Search, MapPin, Calendar, Filter, Sparkles, Tag, User } from 'lucide-react';
import { CATEGORIES, CONFIG } from '../shared/constants.js';

export default function ItemFeed({ items, matches, onSelectMatch, onReportNew }) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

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

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / CONFIG.PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = filteredItems.slice((safePage - 1) * CONFIG.PAGE_SIZE, safePage * CONFIG.PAGE_SIZE);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="feed-search-input" className="sr-only">
              Search lost and found reports
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="feed-search-input"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search items by title, description, brand, or location..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by report type">
            {['all', 'lost', 'found'].map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={typeFilter === t}
                onClick={() => {
                  setTypeFilter(t);
                  setPage(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                  typeFilter === t
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {t === 'all' ? 'All Items' : `${t} Only`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-slate-300 font-medium">
            <Filter className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" /> Filters:
          </span>

          <div>
            <label htmlFor="feed-category-select" className="sr-only">
              Filter by category
            </label>
            <select
              id="feed-category-select"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="feed-status-select" className="sr-only">
              Filter by status
            </label>
            <select
              id="feed-status-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="matched">Matched</option>
              <option value="recovered">Recovered</option>
            </select>
          </div>

          <span className="ml-auto text-slate-300">
            Showing <strong className="text-white">{pagedItems.length}</strong> of {filteredItems.length} matching reports
          </span>
        </div>
      </div>

      {pagedItems.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-slate-300 font-medium">No items match your current search or filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setTypeFilter('all');
              setCategoryFilter('all');
              setStatusFilter('all');
              setPage(1);
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {pagedItems.map((item) => {
            const bestMatch = item.status !== 'recovered' ? getBestMatchForItem(item.id) : null;
            return (
              <article key={item.id} className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col">
                <div className="relative h-44 bg-slate-950">
                  <img
                    src={item.imageUrl}
                    alt={`${item.type} item: ${item.title}`}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${
                        item.type === 'lost'
                          ? 'bg-rose-500 text-white'
                          : 'bg-sky-400 text-slate-950'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-950/90 text-slate-200 border border-slate-700 capitalize">
                      {item.status}
                    </span>
                  </div>

                  {bestMatch && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-400 text-slate-950 shadow-md flex items-center gap-1">
                      <Sparkles className="w-3 h-3" aria-hidden="true" /> {bestMatch.score}% Score
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-[11px] text-sky-400 font-medium">
                      <Tag className="w-3 h-3" aria-hidden="true" /> {item.category}
                    </div>
                    <h2 className="font-display font-semibold text-white text-base leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs text-slate-300">
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.location}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                        {new Date(item.date || item.occurredAt).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <User className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {item.reporterName || 'Campus Member'}
                      </span>
                    </div>
                  </div>

                  {bestMatch ? (
                    <button
                      type="button"
                      onClick={() => onSelectMatch(bestMatch)}
                      className="w-full py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/35 text-sky-200 text-xs font-semibold transition cursor-pointer"
                    >
                      Inspect {bestMatch.score}% Match &amp; Verify →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReportNew(item.type === 'lost' ? 'report-found' : 'report-lost')}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer"
                    >
                      {item.type === 'lost' ? 'Report If You Found This' : 'Report Matching Lost Item'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-slate-300">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
