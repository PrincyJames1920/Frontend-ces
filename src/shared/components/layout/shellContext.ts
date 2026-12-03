import { useOutletContext } from 'react-router-dom';

export interface ShellOutletContext {
  showComingSoon: () => void;
}

/**
 * Returns shell-level actions provided by `AppShell` to routed views.
 */
export function useShellContext(): ShellOutletContext {
  return useOutletContext<ShellOutletContext>();
}
