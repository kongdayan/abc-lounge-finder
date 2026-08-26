import {
  Building2,
  ChevronDown,
  ChevronsDownUp,
  Filter,
  FilterX,
  Heart,
  MapPin,
  Plane,
  RotateCw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { FilterKey, Lounge } from "./types";

const filterLabels: Record<FilterKey, string> = {
  continent: "区域",
  country: "国家/地区",
  city: "城市",
  code: "机场代码",
  departureType: "出发类型",
  securityType: "安检",
};

const filterKeys = Object.keys(filterLabels) as FilterKey[];
const selectKeys = filterKeys.filter((key) => key !== "code");

const emptyFilters: Record<FilterKey, string> = {
  continent: "",
  country: "",
  city: "",
  code: "",
  departureType: "",
  securityType: "",
};

const PAGE_SIZE = 50;
const FAVORITES_KEY = "abc-lounge-favorites-v1";

function splitValues(value: string) {
  return value
    .split(/[，,、/]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getOptions(key: FilterKey, source: Lounge[]) {
  const values = new Set<string>();
  source.forEach((item) => {
    if (key === "departureType") {
      splitValues(item.departureType).forEach((value) => values.add(value));
      return;
    }
    const value = item[key];
    if (value) values.add(value);
  });
  return Array.from(values).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
}

function matchesFilter(item: Lounge, key: FilterKey, value: string) {
  if (!value) return true;
  if (key === "departureType") return splitValues(item.departureType).includes(value);
  if (key === "code") {
    const needle = value.trim().toLowerCase();
    return needle ? item.code.toLowerCase().includes(needle) : true;
  }
  return item[key] === value;
}

function Highlight({ value, query }: { value: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed || !value) return <>{value}</>;
  const lower = value.toLowerCase();
  const needle = trimmed.toLowerCase();
  const parts: ReactNode[] = [];
  let start = 0;
  let index = lower.indexOf(needle);
  while (index >= 0) {
    if (index > start) parts.push(value.slice(start, index));
    parts.push(<mark key={index}>{value.slice(index, index + needle.length)}</mark>);
    start = index + needle.length;
    index = lower.indexOf(needle, start);
  }
  if (start < value.length) parts.push(value.slice(start));
  return <>{parts}</>;
}

function readInitialState() {
  const params = new URLSearchParams(window.location.search);
  const filters = { ...emptyFilters };
  filterKeys.forEach((key) => {
    filters[key] = params.get(key) ?? "";
  });
  return {
    query: params.get("q") ?? "",
    filters,
  };
}

function writeStateToUrl(query: string, filters: Record<FilterKey, string>) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  filterKeys.forEach((key) => {
    if (filters[key].trim()) params.set(key, filters[key].trim());
  });
  const search = params.toString();
  window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
}

function loadFavorites(): Set<number> {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((value): value is number => typeof value === "number"));
  } catch {
    return new Set();
  }
}

function toggleInSet(set: Set<number>, id: number) {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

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
  const [filtersOpen, setFiltersOpen] = useState(false);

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
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(favoriteIds)));
    } catch {
      // 写入失败（如隐私模式）时静默忽略，收藏仍在本会话内有效
    }
  }, [favoriteIds]);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    return lounges.filter((item) => {
      const textMatch = !normalizedQuery || item.searchText.includes(normalizedQuery);
      const favoriteMatch = !favoritesOnly || favoriteIds.has(item.id);
      return (
        textMatch && favoriteMatch && filterKeys.every((key) => matchesFilter(item, key, filters[key]))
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
        selectKeys
          .filter((k) => k !== key)
          .every((k) => matchesFilter(item, k, filters[k])),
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
      <section className="topbar">
        <div>
          <p className="eyebrow">Agricultural Bank Lounge Finder</p>
          <h1>农行贵宾厅查询</h1>
        </div>
        <div className="summary-strip" aria-label="数据概览">
          <span>{lounges.length} 间贵宾厅</span>
          <span>{countries} 个国家/地区</span>
          <span>{cities} 个城市</span>
        </div>
      </section>

      <section className="search-panel" aria-label="查询条件">
        <div className="search-row">
          <label className="search-box">
            <Search aria-hidden="true" size={22} />
            <input
              value={query}
              onChange={(event) => changeQuery(event.target.value)}
              placeholder="搜索城市、机场、三字码、贵宾厅名称或位置指引"
              aria-label="搜索贵宾厅"
              autoComplete="off"
            />
          </label>
          <button
            type="button"
            className={`filter-toggle ${filtersOpen ? "open" : ""}`}
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
          >
            <Filter aria-hidden="true" size={17} />
            筛选
            {activeFilterCount > 0 && <span className="filter-badge">{activeFilterCount}</span>}
            <ChevronDown aria-hidden="true" size={15} className="toggle-chevron" />
          </button>
        </div>

        <div className={`filters-collapsible ${filtersOpen ? "open" : ""}`}>
          <div className="filters">
            {filterKeys.map((key) =>
              key === "code" ? (
                <label className="select-wrap" key={key}>
                  <span>{filterLabels[key]}</span>
                  <input
                    value={filters.code}
                    onChange={(event) => updateFilter("code", event.target.value.toUpperCase())}
                    placeholder="如 PEK"
                    aria-label="按机场三字码筛选"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
              ) : (
                <label className="select-wrap" key={key}>
                  <span>{filterLabels[key]}</span>
                  <select
                    value={filters[key]}
                    onChange={(event) => updateFilter(key, event.target.value)}
                  >
                    <option value="">全部</option>
                    {options[key].map((value) => (
                      <option value={value} key={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                  <ChevronDown aria-hidden="true" size={16} />
                </label>
              ),
            )}
          </div>
        </div>

        <div className="result-meta">
          <span>
            找到 <strong>{filtered.length}</strong> 条结果
            {favoritesOnly && <em className="fav-note">仅看收藏</em>}
          </span>
          <div className="result-meta-actions">
            <button
              type="button"
              className={`chip-button ${favoritesOnly ? "active" : ""}`}
              onClick={toggleFavoritesOnly}
              disabled={favoriteIds.size === 0}
              aria-pressed={favoritesOnly}
            >
              <Heart
                size={16}
                aria-hidden="true"
                fill={favoritesOnly ? "currentColor" : "none"}
              />
              收藏{favoriteIds.size > 0 ? ` ${favoriteIds.size}` : ""}
            </button>
            {expandedIds.size > 0 && (
              <button type="button" className="chip-button" onClick={collapseAll}>
                <ChevronsDownUp aria-hidden="true" size={16} />
                收起全部
              </button>
            )}
            <button type="button" className="chip-button" onClick={clearAll} disabled={activeFilterCount === 0}>
              <FilterX aria-hidden="true" size={17} />
              清空
            </button>
          </div>
        </div>
      </section>

      <section className="content-grid">
        <div className="results" aria-label="查询结果">
          {loadError && (
            <div className="empty-state">
              <Search aria-hidden="true" size={34} />
              <p>{loadError}</p>
              <button
                type="button"
                className="retry-button"
                onClick={retryLoad}
              >
                <RotateCw aria-hidden="true" size={16} />
                重试
              </button>
            </div>
          )}
          {!loadError && loading && (
            <div className="empty-state">
              <Search aria-hidden="true" size={34} />
              <p>正在加载贵宾厅数据</p>
            </div>
          )}
          {!loadError &&
            !loading &&
            visible.map((item) => {
              const expanded = expandedIds.has(item.id);
              const favorite = favoriteIds.has(item.id);
              return (
                <article className={`result-card ${expanded ? "expanded" : ""}`} key={item.id}>
                  <div className="result-card-row">
                    <button
                      type="button"
                      className="result-card-toggle"
                      aria-expanded={expanded}
                      onClick={() => toggleExpand(item.id)}
                    >
                      <span className="code">
                        <Highlight value={item.code} query={query} />
                      </span>
                      <span className="result-main">
                        <strong>
                          <Highlight value={item.name} query={query} />
                        </strong>
                        <small>
                          <Highlight value={item.city} query={query} /> ·{" "}
                          <Highlight value={item.airport} query={query} /> ·{" "}
                          <Highlight value={item.terminal} query={query} />
                        </small>
                      </span>
                      <span className="badge">{item.securityType}</span>
                      <ChevronDown
                        size={18}
                        aria-hidden="true"
                        className={`chevron ${expanded ? "open" : ""}`}
                      />
                    </button>
                    <button
                      type="button"
                      className={`fav-button ${favorite ? "on" : ""}`}
                      aria-pressed={favorite}
                      aria-label={favorite ? `取消收藏 ${item.name}` : `收藏 ${item.name}`}
                      onClick={() => toggleFavorite(item.id)}
                    >
                      <Heart
                        size={19}
                        aria-hidden="true"
                        fill={favorite ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                  <div className={`card-detail-wrap ${expanded ? "open" : ""}`}>
                    <div className="card-detail-clip">
                      <div className="card-detail">
                        <div className="info-list">
                          <div>
                            <Plane aria-hidden="true" size={18} />
                            <span>机场</span>
                            <strong>{item.airport}</strong>
                          </div>
                          <div>
                            <Building2 aria-hidden="true" size={18} />
                            <span>航站楼</span>
                            <strong>{item.terminal || "—"}</strong>
                          </div>
                          <div>
                            <ShieldCheck aria-hidden="true" size={18} />
                            <span>安检类型</span>
                            <strong>{item.securityType}</strong>
                          </div>
                          <div>
                            <MapPin aria-hidden="true" size={18} />
                            <span>出发类型</span>
                            <strong>{item.departureType}</strong>
                          </div>
                        </div>
                        <div className="directions">
                          <span>位置指引</span>
                          <p>{item.directions || "暂无位置指引"}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          {!loadError && !loading && filtered.length > visibleCount && (
            <button
              type="button"
              className="load-more"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              显示更多（还有 {filtered.length - visibleCount} 条）
            </button>
          )}
          {!loadError && !loading && lounges.length > 0 && filtered.length === 0 && (
            <div className="empty-state">
              <Search aria-hidden="true" size={34} />
              <p>
                {favoritesOnly ? "收藏里没有符合当前条件的贵宾厅" : "没有找到匹配的贵宾厅"}
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
