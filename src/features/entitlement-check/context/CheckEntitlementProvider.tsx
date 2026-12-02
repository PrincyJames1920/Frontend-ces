import { useRef, useState, type ReactNode } from 'react';
import { CheckEntitlementModal } from '../components/CheckEntitlementModal';
import type { CheckEntitlementTarget } from '../types/check.types';
import { CheckEntitlementContext } from './CheckEntitlementContext';

/** Hosts one check modal for all views within the authenticated application shell. */
export function CheckEntitlementProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<CheckEntitlementTarget | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  function open(nextTarget: CheckEntitlementTarget, trigger: HTMLElement) {
    triggerRef.current = trigger;
    setTarget(nextTarget);
  }

  function close() {
    setTarget(null);
  }

  function restoreFocus() {
    if (triggerRef.current?.isConnected) {
      triggerRef.current.focus();
    }
    triggerRef.current = null;
  }

  return (
    <CheckEntitlementContext.Provider value={{ open, activeTarget: target }}>
      {children}
      <CheckEntitlementModal target={target} onClose={close} onExited={restoreFocus} />
    </CheckEntitlementContext.Provider>
  );
}
