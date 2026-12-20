import { type CertificateLifecycle } from "../utils/tls/lifecycle.js";
import type { TlsPlan } from "../utils/tls/strategy.js";
export declare const nativeStatus: (p: TlsPlan) => Promise<CertificateLifecycle | undefined>;
export declare function revokeNativeCertificate(plan: TlsPlan): Promise<void>;
/**
 * Per-plan scheduler. Each plan has its own cross-replica lease, so one slow
 * or unavailable DNS provider cannot block unrelated organizations. Cleanup
 * receipts are retried independently before the tick.
 */
export declare function reconcileCertificates(): Promise<void>;
