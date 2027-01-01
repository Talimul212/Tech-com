import type { Gateway } from "@/generated/prisma/enums";

export type PaymentInput = {
  /** Our payment id, used as the transaction number at the gateway. */
  id: string;
  amount: number;
  title: string;
  customer: { name: string; email: string; phone: string; address: string };
  returnUrl: string;
  notifyUrl: string;
};

export type Created = { redirectUrl: string; gatewayRef: string | null };

export type Verified = {
  /** OPEN means the gateway has no final answer yet. */
  state: "PAID" | "FAILED" | "CANCELLED" | "OPEN";
  trxId?: string;
  gatewayRef?: string;
  note?: string;
};

export type VerifyInput = {
  id: string;
  amount: number;
  gatewayRef: string | null;
  /** Values from the browser or webhook. Hints only: anyone can forge them. */
  params: Record<string, string>;
  /** False once the order is closed. Gateways that take money on our command must then not do so. */
  mayCapture: boolean;
};

/** Records a request or response for the admin payment log. */
export type Log = (step: string, data: unknown) => void;

export interface GatewayAdapter {
  id: Gateway;
  name: string;
  methods: string;
  /** Largest amount in taka this gateway accepts. */
  maxAmount?: number;
  /** How to finish a payment in test mode. */
  testHelp: string;
  configured(): boolean;
  create(input: PaymentInput, log: Log): Promise<Created>;
  verify(input: VerifyInput, log: Log): Promise<Verified>;
}
