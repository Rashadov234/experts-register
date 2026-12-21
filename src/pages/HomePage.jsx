import { BranchesSection } from '../components/BranchesSection.jsx';
import { CrowdSection } from '../components/crowd/CrowdSection.jsx';
import { ChartLinks, Hero } from '../components/Header.jsx';
import { YearsSection } from '../components/YearsSection.jsx';

/**
 * The main page (/), top to bottom:
 *   Hero (with cards linking to the other pages) · ChartLinks (shortcuts to the three charts)
 *   Crowd (dot field) · Years (timeline) · Branches (mosaic)
 * `onSelectCluster(filter)` opens "Find a name" filtered to a cluster clicked in the dot field.
 */
export function HomePage({ register, onSelectCluster }) {
  return (
    <>
      <Hero register={register} />
      <ChartLinks />

      <CrowdSection register={register} onSelectCluster={onSelectCluster} />
      <YearsSection register={register} />
      <BranchesSection register={register} />
    </>
  );
}
