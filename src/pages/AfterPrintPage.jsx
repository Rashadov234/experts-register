import { SubpageHeader } from '../components/Header.jsx';
import { MovesSection } from '../components/MovesSection.jsx';
import { useI18n } from '../i18n/i18n.js';

/** The "After print" page (/after-print): every change made to the register after it was printed. */
export function AfterPrintPage({ register }) {
  const { t } = useI18n();
  return (
    <>
      <SubpageHeader title={t('header.pages.afterPrint.title')} />
      <MovesSection register={register} />
    </>
  );
}
