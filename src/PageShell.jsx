import { useCallback, useMemo, useState } from 'react';
import { GazetteViewer, PersonDialog } from './components/Dialogs.jsx';
import { DialogContext } from './context/DialogContext.jsx';
import { useClickRipple } from './hooks/usePageEffects.js';
import { useRegisterData } from './hooks/useRegisterData.js';

/**
 * What every page of the site shares. It wraps the routes in App.jsx, so it stays mounted from page to page:
 * it loads data.json once, adds the click ripple, and owns the two dialogs (the Gazette page viewer and
 * "Where this name was printed"), which any component can open with useDialogs().
 *
 * `children` is a function that receives the load state and returns the page's sections:
 *   <PageShell>{({ register, loadState }) => <MySection register={register} />}</PageShell>
 * `register` is null until data.json has loaded, so sections render at once and fill in later.
 */
export function PageShell({ children }) {
  const loadState = useRegisterData();
  const register = loadState.register;

  const [viewerTarget, setViewerTarget] = useState(null); // { decision, startPage }
  const [openPersonIndex, setOpenPersonIndex] = useState(null);

  useClickRipple();

  const openDecision = useCallback(
    (decisionId, startPage) => {
      const decision = register?.decisionsById.get(String(decisionId));
      if (decision) setViewerTarget({ decision, startPage });
    },
    [register],
  );
  const openPerson = useCallback((index) => setOpenPersonIndex(index), []);
  const closeViewer = useCallback(() => setViewerTarget(null), []);
  const closePerson = useCallback(() => setOpenPersonIndex(null), []);

  const dialogs = useMemo(() => ({ openDecision, openPerson }), [openDecision, openPerson]);

  return (
    <DialogContext.Provider value={dialogs}>
      {children({ register, loadState })}

      <GazetteViewer target={viewerTarget} onClose={closeViewer} />
      <PersonDialog
        person={openPersonIndex != null ? register?.people[openPersonIndex] : null}
        register={register}
        isUnderViewer={Boolean(viewerTarget)}
        onClose={closePerson}
      />
    </DialogContext.Provider>
  );
}
