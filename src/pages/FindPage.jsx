import { FinderSection } from '../components/FinderSection.jsx';
import { SubpageHeader } from '../components/Header.jsx';
import { useI18n } from '../i18n/i18n.js';

/**
 * The "Find a name" page (/find): search across every name.
 * `preset` is set when a cluster in the dot field was clicked: { filter, version }.
 */
export function FindPage({ register, loadState, preset }) {
  const { t } = useI18n();
  return (
    <>
      <SubpageHeader title={t('header.pages.find.title')} />
      <FinderSection register={register} loadState={loadState} preset={preset} />
    </>
  );
}
