import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PageShell } from './PageShell.jsx';
import { AfterPrintPage } from './pages/AfterPrintPage.jsx';
import { HomePage } from './pages/HomePage.jsx';

/**
 * The site's pages:
 *   /              HomePage        hero, key figures, crowd, years, branches, finder, archive
 *   /after-print   AfterPrintPage  every change made to the register after it was printed
 * Any other address goes back to /.
 *
 * PageShell sits around the routes, so data.json loads once and the dialogs work on every page.
 * To add a page: create it in src/pages/, add a <Route> here, and link to it with <Link to="/…">.
 */
export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ScrollToTopOnPageChange />
      <PageShell>
        {({ register, loadState }) => (
          <Routes>
            <Route path="/" element={<HomePage register={register} loadState={loadState} />} />
            <Route path="/after-print" element={<AfterPrintPage register={register} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </PageShell>
    </BrowserRouter>
  );
}

/** Opens each page at its top, as a normal link would (jumps to a #section are left alone). */
function ScrollToTopOnPageChange() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}
