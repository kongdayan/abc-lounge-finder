import { useEffect, useMemo, useState } from "react";
import type { FilterKey, Lounge } from "./types";
import { PAGE_SIZE } from "./lib/constants";
import { emptyFilters, filterKeys, getOptions, matchesFilter, selectKeys } from "./lib/filters";
import { loadFavorites, saveFavorites, toggleInSet } from "./lib/favorites";
import { readInitialState, writeStateToUrl } from "./lib/url-state";
import { FeedbackDialog } from "./components/FeedbackDialog";
import { LoungeList } from "./components/LoungeList";
import { ReleaseNotesDialog } from "./components/ReleaseNotesDialog";
import { SearchPanel } from "./components/SearchPanel";
import { TopBar } from "./components/TopBar";

type DialogName = "none" | "feedback" | "releases";

export function App() {
  const [initial] = useState(readInitialState);
  const [lounges, setLounges] = useState<Lounge[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState(initial.query);
  const [filters, setFilters] = useState<Record<FilterKey, string>>(initial.filters);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(loadFavorites);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [dialog, setDialog] = useState<DialogName>("none");

  useEffect(() => {
    let alive = true;

    fetch("/lounges.json")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<Lounge[]>;
      })
      .then((items) => {
        if (!alive) return;
        setLounges(items);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoadError("数据加载失败，请稍后重试。");
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [reloadKey]);

  // URL 与查询状态双向同步：筛选/搜索变化写回 URL，便于分享链接
  useEffect(() => {
    writeStateToUrl(query, filters);
  }, [query, filters]);

  // 收藏持久化到本地（个人设备，不随 URL 分享）
  useEffect(() => {
    saveFavorites(favoriteIds);
  }, [favoriteIds]);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return lounges.filter((item) => {
      const textMatch = !normalizedQuery || item.searchText.includes(normalizedQuery);
      const favoriteMatch = !favoritesOnly || favoriteIds.has(item.id);
      return (
        textMatch &&
        favoriteMatch &&
        filterKeys.every((key) => matchesFilter(item, key, filters[key]))
      );
    });
  }, [filters, lounges, normalizedQuery, favoritesOnly, favoriteIds]);

  const options = useMemo(() => {
    const acc: Record<FilterKey, string[]> = {
      continent: [],
      country: [],
      city: [],
      code: [],
      departureType: [],
      securityType: [],
    };
    selectKeys.forEach((key) => {
      const source = lounges.filter((item) =>
        selectKeys.filter((k) => k !== key).every((k) => matchesFilter(item, k, filters[k])),
      );
      acc[key] = getOptions(key, source);
    });
    return acc;
  }, [filters, lounges]);

  const activeFilterCount =
    Object.values(filters).filter((value) => value.trim()).length +
    (query.trim() ? 1 : 0) +
    (favoritesOnly ? 1 : 0);
  const countries = new Set(lounges.map((item) => item.country)).size;
  const cities = new Set(lounges.map((item) => item.city)).size;

  const visible = filtered.slice(0, visibleCount);

  function changeQuery(value: string) {
    setQuery(value);
    setVisibleCount(PAGE_SIZE);
  }

  function updateFilter(key: FilterKey, value: string) {
    setFilters((current) => {
      const next = { ...current, [key]: value };
      if (key === "continent") {
        next.country = "";
        next.city = "";
      } else if (key === "country") {
        next.city = "";
      }
      return next;
    });
    setVisibleCount(PAGE_SIZE);
  }

  function clearAll() {
    setQuery("");
    setFilters(emptyFilters);
    setFavoritesOnly(false);
    setVisibleCount(PAGE_SIZE);
  }

  function toggleFavoritesOnly() {
    setFavoritesOnly((value) => !value);
    setVisibleCount(PAGE_SIZE);
  }

  function toggleExpand(id: number) {
    setExpandedIds((current) => toggleInSet(current, id));
  }

  function toggleFavorite(id: number) {
    setFavoriteIds((current) => toggleInSet(current, id));
  }

  function collapseAll() {
    setExpandedIds(new Set());
  }

  function retryLoad() {
    setLoading(true);
    setLoadError("");
    setReloadKey((key) => key + 1);
  }

  return (
    <main className="app-shell">
      <TopBar
        total={lounges.length}
        countries={countries}
        cities={cities}
        onOpenReleaseNotes={() => setDialog("releases")}
        onOpenFeedback={() => setDialog("feedback")}
      />
      <SearchPanel
        query={query}
        onQueryChange={changeQuery}
        filters={filters}
        options={options}
        onFilterChange={updateFilter}
        activeFilterCount={activeFilterCount}
        resultCount={filtered.length}
        favoritesOnly={favoritesOnly}
        favoriteCount={favoriteIds.size}
        onToggleFavoritesOnly={toggleFavoritesOnly}
        expandedCount={expandedIds.size}
        onCollapseAll={collapseAll}
        onClear={clearAll}
      />
      <section className="content-grid">
        <LoungeList
          loading={loading}
          error={loadError}
          onRetry={retryLoad}
          lounges={visible}
          totalCount={filtered.length}
          hasData={lounges.length > 0}
          favoritesOnly={favoritesOnly}
          query={query}
          expandedIds={expandedIds}
          favoriteIds={favoriteIds}
          onToggleExpand={toggleExpand}
          onToggleFavorite={toggleFavorite}
          onShowMore={() => setVisibleCount((count) => count + PAGE_SIZE)}
        />
      </section>
      <FeedbackDialog open={dialog === "feedback"} onClose={() => setDialog("none")} />
      <ReleaseNotesDialog open={dialog === "releases"} onClose={() => setDialog("none")} />
    </main>
  );
}
