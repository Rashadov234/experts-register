import { ArchiveSection } from '../components/ArchiveSection.jsx';
import { SubpageHeader } from '../components/Header.jsx';
import { useI18n } from '../i18n/i18n.js';

/** The archive page (/archive): every decision the Gazette published about the register. */
export function ArchivePage({ register }) {
  const { t } = useI18n();
  return (
    <>
      <SubpageHeader title={t('header.pages.archive.title')} />
      <ArchiveSection register={register} />
    </>
  );
}
