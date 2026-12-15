import { useCallback, useMemo, useState } from 'react';
import { ArchiveSection } from './components/ArchiveSection.jsx';
import { BranchesSection } from './components/BranchesSection.jsx';
import { CrowdSection } from './components/crowd/CrowdSection.jsx';
import { GazetteViewer, PersonDialog } from './components/Dialogs.jsx';
import { FinderSection } from './components/FinderSection.jsx';
import { Hero, KeyFigures, NavBar } from './components/Header.jsx';
import { Footer, MethodSection } from './components/MethodSection.jsx';
import { MovesSection } from './components/MovesSection.jsx';
import { YearsSection } from './components/YearsSection.jsx';
import { DialogContext } from './context/DialogContext.jsx';
import { useClickRipple } from './hooks/usePageEffects.js';
import { useRegisterData } from './hooks/useRegisterData.js';

/**
 * Page layout, top to bottom:
 *   NavBar · Hero · KeyFigures
 *   Crowd (dot field) · Years (timeline) · Branches (mosaic) · Moves (changes after print)
 *   Finder (name search) · Archive (all decisions) · Method · Footer
 * plus two dialogs: the Gazette page viewer and the person details.
 *
 * Sections render immediately and fill in once data.json has loaded (`register` is null until then).
 */
export default function App() {
  const loadState = useRegisterData();
  const register = loadState.register;

  const [viewerTarget, setViewerTarget] = useState(null); // { decision, startPage }
  const [openPersonIndex, setOpenPersonIndex] = useState(null);
  const [finderPreset, setFinderPreset] = useState(null); // { filter, version } from a click on the dot field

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

  function showClusterInFinder(filter) {
    setFinderPreset((previous) => ({ filter, version: (previous?.version ?? 0) + 1 }));
    document.getElementById('find').scrollIntoView();
  }

  return (
    <DialogContext.Provider value={dialogs}>
      <NavBar />
      <Hero register={register} />
      <KeyFigures register={register} />

      <CrowdSection register={register} onSelectCluster={showClusterInFinder} />
      <YearsSection register={register} />
      <BranchesSection register={register} />
      <MovesSection register={register} />
      <FinderSection register={register} loadState={loadState} preset={finderPreset} />
      <ArchiveSection register={register} />
      <MethodSection snapshotDate={register?.snapshotDate} />
      <Footer />

      <GazetteViewer target={viewerTarget} sprites={register?.sprites} onClose={closeViewer} />
      <PersonDialog
        person={openPersonIndex != null ? register?.people[openPersonIndex] : null}
        register={register}
        onClose={closePerson}
        onOpenDecision={openDecision}
      />
    </DialogContext.Provider>
  );
}
