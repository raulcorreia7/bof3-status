import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  on,
  onCleanup,
  useContext,
} from "solid-js";
import { createStore, reconcile, unwrap } from "solid-js/store";
import {
  currentHash,
  readRoute,
  scrollAfterDraw,
  watchRoute,
  watchViewport,
  writeHash,
} from "./browser.ts";
import { PAGE_STEP } from "./model/browse.ts";
import { hrefOf, type Route, step } from "./model/route.ts";
import { applyMode, type Mode, saveMode, storedMode, watchSystemScheme } from "./theme/apply.ts";
import type { Tokens } from "./theme/tokens.ts";
import type { Model } from "./types.ts";

type Navigate = (patch: Partial<Route>, replace?: boolean, section?: string) => void;

export interface Page {
  model: Model;
  route: Route;
  tokens: Tokens;
  limit: number;
  go: Navigate;
  href: (patch: Partial<Route>, section?: string) => string;
  mode: Mode;
  setMode: (mode: Mode) => void;
  showMore: () => void;
}

const PageContext = createContext<Page>();
export const PageProvider = PageContext.Provider;

export function usePage(): Page {
  const page = useContext(PageContext);
  if (!page) throw new Error("usePage needs a PageProvider");
  return page;
}

export function useViewport(): { width: () => number; narrow: () => boolean } {
  const [width, setWidth] = createSignal(window.innerWidth);
  onCleanup(watchViewport(setWidth));
  return { width, narrow: () => width() < 700 };
}

export function createPage(model: Model): Page {
  const [route, setRoute] = createStore<Route>(readRoute());
  onCleanup(watchRoute((next) => setRoute(reconcile(next))));

  const go: Navigate = (patch, replace = false, section) => {
    const next = step(unwrap(route), patch, section);
    if (next.hash !== currentHash()) {
      writeHash(next.hash, replace);
      setRoute(reconcile(next.route));
    }
    scrollAfterDraw(section, next.newPage);
  };

  const [mode, setModeSignal] = createSignal<Mode>(storedMode());
  const [tokens, setTokens] = createSignal(applyMode(mode()));
  createEffect(() => {
    const current = mode();
    setTokens(applyMode(current));
    if (current === "auto") onCleanup(watchSystemScheme(() => setTokens(applyMode("auto"))));
  });

  const filterKey = createMemo(() =>
    [route.q, route.st, route.part, route.image, route.sort, route.dir].join("|")
  );
  const [limit, setLimit] = createSignal(PAGE_STEP);
  createEffect(on(filterKey, () => setLimit(PAGE_STEP), { defer: true }));

  return {
    model,
    route,
    go,
    href: (patch, section) => hrefOf(route, patch, section),
    get tokens() {
      return tokens();
    },
    get mode() {
      return mode();
    },
    get limit() {
      return limit();
    },
    setMode: (next) => {
      saveMode(next);
      setModeSignal(next);
    },
    showMore: () => setLimit(limit() + PAGE_STEP),
  };
}
