/* What the pages show, shared with every component. `tools` exists only while
   a member of staff is editing (see staff/index.jsx). */
import { createContext, useContext } from 'react';

export const SiteContent = createContext(null);
export const useSite = () => useContext(SiteContent);
