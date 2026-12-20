import * as acme from "acme-client";
import type { Resolver } from "node:dns/promises";
export interface DnsChallengeAdapter {
    presentChallenge(hostname: string, value: string): Promise<void>;
    cleanupChallenge(hostname: string, value: string): Promise<void>;
}
export declare function waitForTxt(resolver: Pick<Resolver, "resolveTxt">, name: string, value: string, attempts?: number, additional?: Pick<Resolver, "resolveTxt">[]): Promise<void>;
export interface PendingOrder {
    privateKey: string;
    csr: string;
    order: acme.Order;
}
export declare function completeOrder(client: acme.Client, names: string[], adapter: DnsChallengeAdapter, pending: PendingOrder | undefined, save: (order?: PendingOrder) => Promise<void>): Promise<{
    privateKey: string;
    certificateData: string;
}>;
export declare function retryPolicy(error: unknown, failures: number, now?: number): {
    code: string;
    next: number;
};
