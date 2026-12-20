import { type DomainNetworkContext } from "../dns/resolution.js";
export type TlsRenewalOwner = "native-acme" | "traefik-acme" | "custom" | "manual";
export interface TlsPlan {
    strategy: "native-dns-01" | "existing-certificate" | "traefik-http-01";
    organizationId: string;
    serverId: string | null;
    hostname: string;
    /** Exactly one mechanism owns renewal for this certificate. */
    renewalOwner?: TlsRenewalOwner;
    certificateId?: string | null;
    certificatePath?: string | null;
    /** Routes whose labels/config changed and need an explicit redeploy. */
    redeployRequired?: boolean;
}
export interface RouteTls {
    host?: string | null;
    https?: boolean;
    certificateType?: string | null;
    customCertResolver?: string | null;
    tlsPlan?: TlsPlan | null;
}
export declare function routerTls(route: RouteTls): {
    certResolver?: string;
};
export declare function selectChallenge(context: DomainNetworkContext, http: "compatible" | "unavailable" | "unknown", hasPublicView: boolean): "native-dns-01" | "traefik-http-01";
export declare function hostRule(host: string): string;
