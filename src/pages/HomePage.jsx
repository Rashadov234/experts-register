import { ArchiveSection } from '../components/ArchiveSection.jsx';
import { BranchesSection } from '../components/BranchesSection.jsx';
import { CrowdSection } from '../components/crowd/CrowdSection.jsx';
import { Hero, KeyFigures } from '../components/Header.jsx';
import { YearsSection } from '../components/YearsSection.jsx';

/**
 * The main page (/), top to bottom:
 *   Hero (with links to the sections and to the other pages) · KeyFigures
 *   Crowd (dot field) · Years (timeline) · Branches (mosaic) · Archive (all decisions)
 * `onSelectCluster(filter)` opens "Find a name" filtered to a cluster clicked in the dot field.
 */
export function HomePage({ register, onSelectCluster }) {
  return (
    <>
      <Hero register={register} />
      <KeyFigures register={register} />

      <CrowdSection register={register} onSelectCluster={onSelectCluster} />
      <YearsSection register={register} />
      <BranchesSection register={register} />
      <ArchiveSection register={register} />
    </>
  );
}
