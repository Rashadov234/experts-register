import { createContext, useContext } from 'react';

/**
 * Lets any component open the two dialogs without passing callbacks down by hand:
 *   openDecision(decisionId, page?)  -> Gazette page viewer
 *   openPerson(personIndex)          -> "Where this name was printed"
 */
export const DialogContext = createContext({
  openDecision: () => {},
  openPerson: () => {},
});

export function useDialogs() {
  return useContext(DialogContext);
}
