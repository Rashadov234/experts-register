import { useState } from 'react';
import { ArchiveSection } from '../components/ArchiveSection.jsx';
import { BranchesSection } from '../components/BranchesSection.jsx';
import { CrowdSection } from '../components/crowd/CrowdSection.jsx';
import { FinderSection } from '../components/FinderSection.jsx';
import { Hero, KeyFigures } from '../components/Header.jsx';
import { YearsSection } from '../components/YearsSection.jsx';

/**
 * The main page (/), top to bottom:
 *   Hero (with links to the sections and to the "After print" page) · KeyFigures
 *   Crowd (dot field) · Years (timeline) · Branches (mosaic) · Finder (name search) · Archive (all decisions)
 */
export function HomePage({ register, loadState }) {
  const [finderPreset, setFinderPreset] = useState(null); // { filter, version } from a click on the dot field

  // A click on a cluster in the dot field lists its names in "Find a name".
  function showClusterInFinder(filter) {
    setFinderPreset((previous) => ({ filter, version: (previous?.version ?? 0) + 1 }));
    document.getElementById('find').scrollIntoView();
  }

  return (
    <>
      <Hero register={register} />
      <KeyFigures register={register} />

      <CrowdSection register={register} onSelectCluster={showClusterInFinder} />
      <YearsSection register={register} />
      <BranchesSection register={register} />
      <FinderSection register={register} loadState={loadState} preset={finderPreset} />
      <ArchiveSection register={register} />
    </>
  );
}
