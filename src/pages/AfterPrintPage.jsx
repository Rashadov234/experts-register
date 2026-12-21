import { SubpageHeader } from '../components/Header.jsx';
import { MovesSection } from '../components/MovesSection.jsx';

/** The "After print" page (/after-print): every change made to the register after it was printed. */
export function AfterPrintPage({ register }) {
  return (
    <>
      <SubpageHeader title="After print" />
      <MovesSection register={register} />
    </>
  );
}
