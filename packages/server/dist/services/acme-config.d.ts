export type AcmeEmailState = "configured" | "missing" | "invalid" | "conflicting";
export interface ResolvedAcmeEmail {
    email: string | null;
    state: AcmeEmailState;
    source: "database" | "traefik" | "none";
    databaseEmail: string | null;
    traefikEmail: string | null;
    message?: string;
}
export declare const PLACEHOLDER_EMAILS: Set<string>;
export declare const inspectAcmeEmail: (value: string | null | undefined) => {
    email: string | null;
    state: "configured" | "missing" | "invalid";
};
export declare function resolveAcmeEmailFromValues(input: {
    dbEmail?: string | null;
    traefikEmail?: string | null;
}): ResolvedAcmeEmail;
export declare function resolveAcmeEmail(serverId: string | null, provided?: string | null): Promise<ResolvedAcmeEmail>;
export declare function requireAcmeEmail(serverId: string | null, provided?: string | null): Promise<string>;
