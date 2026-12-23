import type { ReactNode } from "react";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const MicIcon = () => (
  <Icon><rect x="23" y="6" width="18" height="33" rx="9" fill="currentColor" /><path d="M 13 30 q 0 19 19 19 t 19 -19 M 32 49 v 9" /></Icon>
);
export const MutedIcon = () => (
  <Icon><rect x="23" y="6" width="18" height="33" rx="9" fill="currentColor" /><path d="M 13 30 q 0 19 19 19 t 19 -19 M 32 49 v 9" /><path d="M 10 8 L 54 56" stroke="var(--cream)" strokeWidth="14" /><path d="M 10 8 L 54 56" /></Icon>
);
export const StopIcon = () => (
  <Icon><rect x="18" y="18" width="28" height="28" rx="5" fill="currentColor" /></Icon>
);
export const CloseIcon = () => (
  <Icon><path d="M 12 12 L 52 52 M 52 12 L 12 52" strokeWidth="9" /></Icon>
);
