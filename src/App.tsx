import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import type { FilterKey, Lounge, LoungesMeta, ProgramFilters } from "./types";
import { PAGE_SIZE } from "./lib/constants";
import {
  emptyFilters,
  filterKeys,
  getOptions,
  matchesFilter,
  matchesProgram,
  emptyPrograms,
  selectKeys,
  validateFilters,
  withSearchText,
  type LoungeData,
} from "./lib/filters";
import {
  loadFavorites,
  loadLegacyNumericIds,
  migrateLegacyFavorites,
  saveFavorites,
  toggleInSet,
} from "./lib/favorites";
import { loadCaredServices, saveCaredServices, type ServiceFilterKey } from "./lib/facilities";
import { loadPinyinIndex, matchPinyin, type PinyinIndex } from "./lib/pinyin-index";
import { saveCardPreference } from "./lib/card-preference";
import { readInitialState, writeStateToUrl } from "./lib/url-state";
import { FeedbackDialog } from "./components/FeedbackDialog";
import { Footer } from "./components/Footer";
import { LoungeList } from "./components/LoungeList";
import { ReleaseNotesDialog } from "./components/ReleaseNotesDialog";
import { SearchPanel } from "./components/SearchPanel";
import { TopBar } from "./components/TopBar";

type DialogName = "none" | "feedback" | "releases";

export function App() {
  const [initial] = useState(readInitialState);
  const [lounges, setLounges] = useState<Lounge[]>([]);
  const [meta, setMeta] = useState<LoungesMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState(initial.query);
  const deferredQuery = useDeferredValue(query);
  const [{ filters, programs }, setSelection] = useState({
    filters: initial.filters,
    programs: initial.programs,
  });
  const [selectedServices, setSelectedServices] =
    useState<Set<ServiceFilterKey>>(loadCaredServices);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(loadFavorites);
  // 必须在首轮渲染时读取：数据尚未返回前不能让持久化 effect 覆盖旧的数字收藏。
  const [legacyFavoriteIds] = useState(loadLegacyNumericIds);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [dialog, setDialog] = useState<DialogName>("none");
  const [pinyinIndex, setPinyinIndex] = useState<PinyinIndex | null>(null);

  /** 拉取数据与元信息；完成后迁移旧收藏、校验分享链接里的筛选值 */
  const loadData = useCallback(
    (controller: { cancelled: boolean }) => {
      const base = import.meta.env.BASE_URL;
      Promise.all([
        // 与 head 中 crossorigin="anonymous" 的 fetch preload 保持一致，复用首屏请求。
        fetch(`${base}lounges.json`, { mode: "cors", credentials: "same-origin" }).then(
          (response) => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json() as Promise<LoungeData[]>;
          },
        ),
        // 元信息只用于展示数据时效，拉取失败不影响主流程
        fetch(`${base}lounges.meta.json`, { mode: "cors", credentials: "same-origin" })
          .then((response) => (response.ok ? (response.json() as Promise<LoungesMeta>) : null))
          .catch(() => null),
      ])
        .then(([data, metaInfo]) => {
          if (controller.cancelled) return;
          const items = data.map((row, index) =>
            withSearchText(row.scope ? row : { ...row, legacyId: index + 1 }),
          );
          setLounges(items);
          setMeta(metaInfo);
          setFavoriteIds((current) => migrateLegacyFavorites(items, current, legacyFavoriteIds));
          setSelection((current) => ({
            ...current,
            filters: validateFilters(
              current.filters,
              items.filter((item) => matchesProgram(item, current.programs)),
            ),
          }));
          setLoading(false);
        })
        .catch(() => {
          if (controller.cancelled) return;
          setLoadError("数据加载失败，请稍后重试。");
          setLoading(false);
        });
    },
    [legacyFavoriteIds],
  );

  useEffect(() => {
    const controller = { cancelled: false };
    loadData(controller);
    return () => {
      controller.cancelled = true;
    };
  }, [reloadKey, loadData]);

  // URL 与查询状态双向同步：筛选/搜索变化写回 URL，便于分享链接
  useEffect(() => {
    const timer = window.setTimeout(() => writeStateToUrl(query, filters, programs), 150);
    return () => window.clearTimeout(timer);
  }, [query, filters, programs]);

  // 收藏持久化到本地（个人设备，不随 URL 分享）
  useEffect(() => {
    // 旧版数字收藏需要等数据返回、完成映射后才能覆盖 localStorage。
    if (loading || loadError) return;
    saveFavorites(favoriteIds);
  }, [favoriteIds, loading, loadError]);

  // 关心服务偏好持久化到本地（仅用于高亮提示，不过滤结果）
  useEffect(() => {
    saveCaredServices(selectedServices);
  }, [selectedServices]);

  // 数据就绪后后台异步读取预生成索引，不阻塞首屏；失败则静默降级。
  useEffect(() => {
    if (loading || loadError || lounges.length === 0) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      loadPinyinIndex(import.meta.env.BASE_URL)
        .then((index) => {
          if (!cancelled) setPinyinIndex(index);
        })
        .catch(() => {
          // 拼音仅为搜索增强，加载失败时保持原有中英文搜索能力
        });
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [loading, loadError, lounges]);

  // 范围/卡种只预筛选一次，查询与级联选项共用同一数据集。
  const programLounges = useMemo(
    () => lounges.filter((item) => matchesProgram(item, programs)),
    [lounges, programs],
  );

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filtered = useMemo(() => {
    return programLounges.filter((item) => {
      const textMatch =
        !normalizedQuery ||
        item.searchText.includes(normalizedQuery) ||
        (pinyinIndex !== null && matchPinyin(pinyinIndex, item.id, normalizedQuery));
      const favoriteMatch = !favoritesOnly || favoriteIds.has(item.id);
      return (
        textMatch &&
        favoriteMatch &&
        filterKeys.every((key) => matchesFilter(item, key, filters[key]))
      );
    });
  }, [filters, programLounges, normalizedQuery, favoritesOnly, favoriteIds, pinyinIndex]);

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
      const source = programLounges.filter((item) =>
        selectKeys.filter((k) => k !== key).every((k) => matchesFilter(item, k, filters[k])),
      );
      acc[key] = getOptions(key, source);
    });
    return acc;
  }, [filters, programLounges]);

  const activeFilterCount =
    Object.values(filters).filter((value) => value.trim()).length +
    (query.trim() ? 1 : 0) +
    (favoritesOnly ? 1 : 0) +
    (programs.scope ? 1 : 0) +
    (programs.card ? 1 : 0);
  const { countries, cities } = useMemo(
    () => ({
      countries: new Set(lounges.map((item) => item.country)).size,
      cities: new Set(lounges.map((item) => item.city)).size,
    }),
    [lounges],
  );

  const visible = filtered.slice(0, visibleCount);

  function changeQuery(value: string) {
    setQuery(value);
    setVisibleCount(PAGE_SIZE);
  }

  function updateFilter(key: FilterKey, value: string) {
    setSelection((current) => {
      const next = { ...current.filters, [key]: value };
      if (key === "continent") {
        next.country = "";
        next.city = "";
      } else if (key === "country") {
        next.city = "";
      }
      return { ...current, filters: next };
    });
    setVisibleCount(PAGE_SIZE);
  }

  function changePrograms(next: ProgramFilters, key: keyof ProgramFilters) {
    if (key === "card") saveCardPreference(next.card);
    setSelection((current) => ({
      programs: next,
      filters: validateFilters(
        current.filters,
        lounges.filter((item) => matchesProgram(item, next)),
      ),
    }));
    setVisibleCount(PAGE_SIZE);
  }

  function clearAll() {
    setQuery("");
    setSelection({ filters: emptyFilters, programs: emptyPrograms });
    saveCardPreference("");
    setFavoritesOnly(false);
    setVisibleCount(PAGE_SIZE);
  }

  function toggleService(key: ServiceFilterKey) {
    setSelectedServices((current) => toggleInSet(current, key));
  }

  function clearServices() {
    setSelectedServices(new Set());
  }

  function toggleFavoritesOnly() {
    setFavoritesOnly((value) => !value);
    setVisibleCount(PAGE_SIZE);
  }

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((current) => toggleInSet(current, id));
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((current) => toggleInSet(current, id));
  }, []);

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
        programs={programs}
        onProgramsChange={changePrograms}
        query={query}
        onQueryChange={changeQuery}
        filters={filters}
        options={options}
        onFilterChange={updateFilter}
        selectedServices={selectedServices}
        onToggleService={toggleService}
        onClearServices={clearServices}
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
          query={deferredQuery}
          caredServices={selectedServices}
          expandedIds={expandedIds}
          favoriteIds={favoriteIds}
          onToggleExpand={toggleExpand}
          onToggleFavorite={toggleFavorite}
          onShowMore={() => setVisibleCount((count) => count + PAGE_SIZE)}
        />
      </section>
      <Footer meta={meta} />
      <FeedbackDialog open={dialog === "feedback"} onClose={() => setDialog("none")} />
      <ReleaseNotesDialog open={dialog === "releases"} onClose={() => setDialog("none")} />
    </main>
  );
}
