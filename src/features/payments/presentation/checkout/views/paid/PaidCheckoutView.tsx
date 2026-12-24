import React from 'react';
import Modal from '@/src/shared/components/classic/Modal';
import type { PaymentWindowModel } from '../../hooks/usePaymentWindow';
import CheckoutErrorView from './CheckoutErrorView';
import CheckoutSuccessView from './CheckoutSuccessView';
import CheckoutForm from './CheckoutForm';

/** After payments launch: the checkout, or the error or success that followed it. */
const PaidCheckoutView: React.FC<{ m: PaymentWindowModel }> = ({ m }) => (
  <Modal isOpen={m.isOpen} onClose={m.onClose} title="" fullScreenOnMobile>
    <div className="max-w-md mx-auto">
      {m.showError ? <CheckoutErrorView m={m} /> : m.showSuccess ? <CheckoutSuccessView m={m} /> : <CheckoutForm m={m} />}
    </div>
  </Modal>
);

export default PaidCheckoutView;
