import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useAppContext } from '@/src/app/providers/AppContext';
import { sendResidenceInquiry } from '../../../../../data/developmentsApi';
import { useApiErrorText } from '../../../../hooks/useApiErrorText';
import type { ResidenceInquiryPayload } from '../../../../../domain/types';
import { validateInquiry, type InquiryErrors, type InquiryField } from '../../explorer/drawer/validateInquiry';

export type ResidenceInquiryField = InquiryField | 'bedrooms';

/** The form's values as typed: bedrooms stays '' until a type is picked. */
export interface ResidenceInquiryValues {
  name: string;
  email: string;
  phone: string;
  message: string;
  bedrooms: string;
}

const FIELDS: ResidenceInquiryField[] = ['name', 'email', 'phone', 'message', 'bedrooms'];

/**
 * The residence contact form's state: values prefilled from the signed-in
 * user, the client checks (the same as the server's), and a server refusal
 * placed next to its field or, without one, above the button.
 */
export function useResidenceInquiry(slug: string, defaultMessage: string) {
  const { state } = useAppContext();
  const describe = useApiErrorText().describe;
  const [values, setValues] = useState<ResidenceInquiryValues>({
    name: state.currentUser?.name ?? '',
    email: state.currentUser?.email ?? '',
    phone: state.currentUser?.phone ?? '',
    message: defaultMessage,
    bedrooms: '',
  });
  const [errors, setErrors] = useState<InquiryErrors>({});
  const mutation = useMutation({ mutationFn: (p: ResidenceInquiryPayload) => sendResidenceInquiry(slug, p) });

  const server = mutation.isError ? describe(mutation.error) : null;
  const serverField = server?.field && (FIELDS as string[]).includes(server.field) ? (server.field as ResidenceInquiryField) : null;

  const set = (field: ResidenceInquiryField, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (field !== 'bedrooms' && errors[field]) setErrors((e) => ({ ...e, [field]: undefined }));
    if (mutation.isError) mutation.reset();
  };

  const submit = () => {
    const found = validateInquiry(values);
    setErrors(found);
    if (Object.values(found).some(Boolean)) return false;
    mutation.mutate({
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || undefined,
      message: values.message.trim(),
      ...(values.bedrooms !== '' ? { bedrooms: Number(values.bedrooms) } : {}),
    });
    return true;
  };

  return {
    values,
    errors,
    set,
    submit,
    sending: mutation.isPending,
    sent: mutation.isSuccess,
    /** The server's refusal for one field, in the reader's language. */
    serverErrorFor: (field: ResidenceInquiryField) => (serverField === field ? server?.text : undefined),
    /** A refusal that belongs to no field (offline, too many requests, turned off…). */
    formError: server && !serverField ? server.text : undefined,
  };
}
