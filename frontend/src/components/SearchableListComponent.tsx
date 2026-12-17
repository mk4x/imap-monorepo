import type { ReactNode } from "react";
type SearchableListProps<T> = {
  title: string;
  items: T[] | undefined;
  query: string;
  onQueryChange: (value: string) => void;
  matches: (item: T, query: string) => boolean;
  renderItem: (item: T) => ReactNode;
  emptyText: string;
  noMatchText: string;
  loading?: boolean;
  error?: string | null;
  footer?: ReactNode;
  headerRight?: ReactNode;
};

export function SearchableListComponent<T>({
  title,
  items,
  query,
  onQueryChange,
  matches,
  renderItem,
  emptyText,
  noMatchText,
  loading,
  error,
  footer,
  headerRight,
}: SearchableListProps<T>) {
  const q = query.trim().toLowerCase();
  const filtered = items?.filter((item) => matches(item, q)) ?? [];

  return (
    <section className="rounded border border-gray-400 bg-gray-50 p-3">
      <h2 className="mb-2 text-center text-lg font-medium">{title}</h2>

      <div className="mb-2 flex items-center gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={`Search ${title.toLowerCase()}...`}
          className={
            "w-full rounded border border-gray-400 bg-white px-2 py-1 text-xs text-gray-700 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-gray-400"
          }
        />
        {headerRight}
      </div>

      {loading && <p className="text-xs text-gray-500">Loading…</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
      {!loading && !error && items && (
        <ul className="space-y-1 text-xs text-gray-700">
          {filtered.map(renderItem)}
          {filtered.length === 0 && (
            <li className="text-gray-500">{q ? noMatchText : emptyText}</li>
          )}
        </ul>
      )}
      {footer}
    </section>
  );
}
