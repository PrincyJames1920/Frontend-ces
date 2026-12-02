import { useMutation } from '@tanstack/react-query';
import { ProblemDetailError } from '../../../shared/api/httpClient';
import { getEntitlementById } from '../../entitlements/api/entitlementsApi';
import { checkEntitlement } from '../api/checkApi';
import type {
  CheckEntitlementRequest,
  CheckEntitlementResponse,
  CheckEntitlementTarget,
} from '../types/check.types';

interface CheckVariables {
  accountNumber: string;
  amount: number;
  target: CheckEntitlementTarget;
  signal: AbortSignal;
}

/** Resolves the selected account's channel before submitting a check. */
export function useCheckMutation() {
  return useMutation({
    retry: false,
    mutationFn: async ({
      accountNumber,
      amount,
      target,
      signal,
    }: CheckVariables): Promise<CheckEntitlementResponse> => {
      let channel = target.channel;
      if (accountNumber !== target.accountNumber) {
        try {
          const entitlement = await getEntitlementById(`${accountNumber}-RTP`, signal);
          channel = entitlement.channel;
        } catch (error) {
          if (!(error instanceof ProblemDetailError && [403, 404].includes(error.status))) {
            throw error;
          }
        }
      }

      signal.throwIfAborted();
      const request: CheckEntitlementRequest = {
        accountNumber,
        channel,
        paymentType: 'RTP',
        amount,
      };
      return checkEntitlement(request, signal);
    },
  });
}
