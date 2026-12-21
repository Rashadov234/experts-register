import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { PageShell } from './PageShell.jsx';
import { AfterPrintPage } from './pages/AfterPrintPage.jsx';
import { ArchivePage } from './pages/ArchivePage.jsx';
import { FindPage } from './pages/FindPage.jsx';
import { HomePage } from './pages/HomePage.jsx';

/**
 * The site's pages:
 *   /              HomePage        hero, crowd, years, branches
 *   /after-print   AfterPrintPage  every change made to the register after it was printed
 *   /find          FindPage        search across every name
 *   /archive       ArchivePage     every decision, with its scanned pages
 * Any other address goes back to /.
 *
 * PageShell sits around the routes, so data.json loads once and the dialogs work on every page.
 * To add a page: create it in src/pages/, add a <Route> here, and link to it with <Link to="/…">.
 */
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTopOnPageChange />
      <PageShell>{({ register, loadState }) => <AppRoutes register={register} loadState={loadState} />}</PageShell>
    </BrowserRouter>
  );
}

function AppRoutes({ register, loadState }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // A click on a cluster in the dot field (home page) opens /find already filtered to that cluster.
  // The filter is kept here, not in the address, because some filters are functions.
  const [finderPreset, setFinderPreset] = useState(null); // { filter, version }

  const showClusterInFinder = useCallback(
    (filter) => {
      setFinderPreset((previous) => ({ filter, version: (previous?.version ?? 0) + 1 }));
      navigate('/find');
    },
    [navigate],
  );

  // Forget the cluster filter on leaving /find, so opening "Find a name" later starts unfiltered.
  useEffect(() => {
    if (pathname !== '/find') setFinderPreset(null);
  }, [pathname]);

  return (
    <Routes>
      <Route path="/" element={<HomePage register={register} onSelectCluster={showClusterInFinder} />} />
      <Route path="/after-print" element={<AfterPrintPage register={register} />} />
      <Route path="/find" element={<FindPage register={register} loadState={loadState} preset={finderPreset} />} />
      <Route path="/archive" element={<ArchivePage register={register} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/**
 * Opens each page at its top, as a normal link would, or at the #section named in the address
 * (for example /#years, the timeline). Jumps between sections of the same page are left to the browser.
 */
function ScrollToTopOnPageChange() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const section = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
    // Only on a page change: a new #hash on the same page is scrolled to by the browser itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
}
