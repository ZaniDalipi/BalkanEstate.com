import { useQuery } from '@tanstack/react-query';
import { authKeys } from '../api/authKeys';
import { startSetup, type AppSetup } from './twoStepApi';

export interface DrawnSetup extends AppSetup { picture: string }

/** The secret for the app and its QR code. Asked for once: every call makes a new secret. */
export const useAppSetup = (ticket: string) =>
  useQuery({
    queryKey: authKeys.secondStepSetup(ticket),
    queryFn: async (): Promise<DrawnSetup> => {
      const [setup, { default: QRCode }] = await Promise.all([startSetup(ticket), import('qrcode')]);
      return { ...setup, picture: await QRCode.toDataURL(setup.otpauthUrl, { margin: 1, width: 400 }) };
    },
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
