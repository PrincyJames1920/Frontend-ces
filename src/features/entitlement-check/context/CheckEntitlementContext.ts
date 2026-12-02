import { createContext, useContext } from 'react';
import type { CheckEntitlementTarget } from '../types/check.types';

export interface CheckEntitlementContextValue {
  open: (target: CheckEntitlementTarget, trigger: HTMLElement) => void;
  activeTarget: CheckEntitlementTarget | null;
}

export const CheckEntitlementContext = createContext<CheckEntitlementContextValue | null>(null);

/** Accesses the shared entitlement check modal. */
export function useCheckEntitlement(): CheckEntitlementContextValue {
  const context = useContext(CheckEntitlementContext);
  if (!context) {
    throw new Error('useCheckEntitlement must be used within CheckEntitlementProvider');
  }
  return context;
}
