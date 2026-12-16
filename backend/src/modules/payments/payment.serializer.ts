import { Payment } from "@prisma/client";
import { toNumber } from "../../utils/money";

export function serializePayment(payment: Payment) {
  return {
    id: payment.id,
    provider: payment.provider,
    providerOrderId: payment.providerOrderId,
    providerPaymentId: payment.providerPaymentId,
    amount: toNumber(payment.amount),
    currency: payment.currency,
    status: payment.status,
    method: payment.method,
    failureReason: payment.failureReason,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}
