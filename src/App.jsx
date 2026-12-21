import { useCallback, useEffect, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useMatch,
  useNavigate,
  useParams,
} from 'react-router-dom';
import {
  DEFAULT_LANGUAGE,
  getI18n,
  I18nContext,
  isLanguage,
  pathWithoutLanguage,
  useI18n,
} from './i18n/i18n.js';
import { PageShell } from './PageShell.jsx';
import { AfterPrintPage } from './pages/AfterPrintPage.jsx';
import { ArchivePage } from './pages/ArchivePage.jsx';
import { FindPage } from './pages/FindPage.jsx';
import { HomePage } from './pages/HomePage.jsx';

/**
 * Every address starts with the language, en or ar:
 *   /en/               HomePage        hero, crowd, years, branches
 *   /en/after-print    AfterPrintPage  every change made to the register after it was printed
 *   /en/find           FindPage        search across every name
 *   /en/archive        ArchivePage     every decision, with its scanned pages
 * and the same under /ar/. An address without a language (/, /find, …) goes to its English page;
 * an unknown page goes to the main page.
 *
 * PageShell sits around the pages, so data.json loads once and the dialogs work on every page,
 * also when the language changes.
 * To add a page: create it in src/pages/, add a <Route> in PageRoutes, and link to it with
 * <Link to={path('/new-page')}>, where `path` comes from useI18n().
 */
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTopOnPageChange />
      <Routes>
        <Route path="/:lang/*" element={<LanguageRoot />} />
        <Route path="*" element={<AddDefaultLanguage />} />
      </Routes>
    </BrowserRouter>
  );
}

/** /find -> /en/find (keeping ?query and #section). */
function AddDefaultLanguage() {
  const { pathname, search, hash } = useLocation();
  return <Navigate replace to={`/${DEFAULT_LANGUAGE}${pathname}${search}${hash}`} />;
}

/** Reads the language from the address and provides it to every component below. */
function LanguageRoot() {
  const { lang } = useParams();
  if (!isLanguage(lang)) return <AddDefaultLanguage />;
  const i18n = getI18n(lang);

  return (
    <I18nContext.Provider value={i18n}>
      <DocumentLanguage />
      <PageShell>{({ register, loadState }) => <PageRoutes register={register} loadState={loadState} />}</PageShell>
    </I18nContext.Provider>
  );
}

/** Keeps <html lang dir>, the tab title and the search-engine description in the current language. */
function DocumentLanguage() {
  const { lang, dir, t } = useI18n();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    document.title = t('meta.title');
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  }, [lang, dir, t]);
  return null;
}

function PageRoutes({ register, loadState }) {
  const { path } = useI18n();
  const navigate = useNavigate();
  const isOnFinder = Boolean(useMatch('/:lang/find'));

  // A click on a cluster in the dot field (main page) opens "Find a name" already filtered to that cluster.
  // The filter is kept here, not in the address, because some filters are functions.
  const [finderPreset, setFinderPreset] = useState(null); // { filter, version }

  const showClusterInFinder = useCallback(
    (filter) => {
      setFinderPreset((previous) => ({ filter, version: (previous?.version ?? 0) + 1 }));
      navigate(path('/find'));
    },
    [navigate, path],
  );

  // Forget the cluster filter on leaving "Find a name", so opening it later starts unfiltered.
  useEffect(() => {
    if (!isOnFinder) setFinderPreset(null);
  }, [isOnFinder]);

  return (
    <Routes>
      <Route index element={<HomePage register={register} onSelectCluster={showClusterInFinder} />} />
      <Route path="after-print" element={<AfterPrintPage register={register} />} />
      <Route path="find" element={<FindPage register={register} loadState={loadState} preset={finderPreset} />} />
      <Route path="archive" element={<ArchivePage register={register} />} />
      <Route path="*" element={<Navigate to={path('/')} replace />} />
    </Routes>
  );
}

/**
 * Opens each page at its top, as a normal link would, or at the #section named in the address
 * (for example /en/#years, the timeline). Switching language keeps the scroll position, and jumps
 * between sections of the same page are left to the browser.
 */
function ScrollToTopOnPageChange() {
  const { pathname, hash } = useLocation();
  const page = pathWithoutLanguage(pathname);
  useEffect(() => {
    const section = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
    // Only on a page change: a new #hash on the same page is scrolled to by the browser itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);
  return null;
}
