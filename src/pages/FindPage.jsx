import { FinderSection } from '../components/FinderSection.jsx';
import { SubpageHeader } from '../components/Header.jsx';

/**
 * The "Find a name" page (/find): search across every name.
 * `preset` is set when a cluster in the dot field was clicked: { filter, version }.
 */
export function FindPage({ register, loadState, preset }) {
  return (
    <>
      <SubpageHeader title="Find a name" />
      <FinderSection register={register} loadState={loadState} preset={preset} />
    </>
  );
}
