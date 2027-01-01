import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invoiceKeys } from '@/src/shared/query/queryKeys';
import { changeInvoice, createFreeCode, createInvoice, getSeller, listFreeCodes, listInvoices, saveSeller, sendFreeCode, type Body, type InvoiceStep } from '../../data/invoiceApi';
import type { InvoiceFilter } from '../../domain/invoice';

export const useInvoices = (filter: InvoiceFilter) =>
  useQuery({ queryKey: invoiceKeys.list(filter), queryFn: () => listInvoices(filter), placeholderData: keepPreviousData });

export const useFreeCodes = (page: number) =>
  useQuery({ queryKey: invoiceKeys.freeCodes(page), queryFn: () => listFreeCodes(page), placeholderData: keepPreviousData });

/** Null when the company details were never filled in. */
export const useSeller = () => useQuery({ queryKey: invoiceKeys.seller(), queryFn: getSeller });

/** Every change to invoices, codes and company details; the lists refresh after each. */
export function useInvoiceActions() {
  const queryClient = useQueryClient();
  const onSettled = () => queryClient.invalidateQueries({ queryKey: invoiceKeys.all });
  const create = useMutation({ mutationFn: createInvoice, onSettled });
  const change = useMutation({ mutationFn: ({ id, step, body }: { id: string; step: InvoiceStep; body?: Body }) => changeInvoice(id, step, body), onSettled });
  const createCode = useMutation({ mutationFn: createFreeCode, onSettled });
  const sendCode = useMutation({ mutationFn: sendFreeCode, onSettled });
  const seller = useMutation({ mutationFn: saveSeller, onSuccess: (saved) => { queryClient.setQueryData(invoiceKeys.seller(), saved); } });
  return { create: create.mutateAsync, change: change.mutateAsync, createCode: createCode.mutateAsync, sendCode: sendCode.mutateAsync, saveSeller: seller.mutateAsync };
}
