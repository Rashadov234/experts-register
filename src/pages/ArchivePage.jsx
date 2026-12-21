import { ArchiveSection } from '../components/ArchiveSection.jsx';
import { SubpageHeader } from '../components/Header.jsx';

/** The archive page (/archive): every decision the Gazette published about the register. */
export function ArchivePage({ register }) {
  return (
    <>
      <SubpageHeader title="The archive" />
      <ArchiveSection register={register} />
    </>
  );
}
