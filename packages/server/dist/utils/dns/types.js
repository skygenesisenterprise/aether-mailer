/**
 * Capability matrix exposed to the UI so each connected provider can show what
 * it actually supports. Providers are not required to implement every entry:
 * unsupported capabilities are reported as `false` rather than failing.
 */
export const dnsCapabilities = [
    "zones",
    "a",
    "aaaa",
    "cname",
    "mx",
    "txt",
    "ns",
    "srv",
    "caa",
    "ptr",
    "wildcard",
    "recordCrud",
    "dns01",
    "healthChecks",
    "automaticSync",
];
export const dnsCapabilityLabels = {
    zones: "Zones",
    a: "A",
    aaaa: "AAAA",
    cname: "CNAME",
    mx: "MX",
    txt: "TXT",
    ns: "NS",
    srv: "SRV",
    caa: "CAA",
    ptr: "PTR",
    wildcard: "Wildcard",
    recordCrud: "Record CRUD",
    dns01: "DNS-01",
    healthChecks: "Health checks",
    automaticSync: "Automatic sync",
};
const allCapabilities = (value) => Object.fromEntries(dnsCapabilities.map((capability) => [capability, value]));
/** Every capability disabled — used as the safe default for unknown adapters. */
export const noDnsCapabilities = allCapabilities(false);
/** Every capability enabled — used by adapters that manage records natively. */
export const fullDnsCapabilities = allCapabilities(true);
export const dnsProviderCategory = {
    cloudflare: "managed",
    route53: "managed",
    porkbun: "managed",
    infomaniak: "managed",
    ovh: "managed",
    hetzner: "managed",
    digitalocean: "managed",
    gandi: "managed",
    vultr: "managed",
    linode: "managed",
    desec: "managed",
    bunny: "managed",
    ns1: "managed",
    godaddy: "managed",
    namecheap: "managed",
    cloudns: "managed",
    powerdns: "self-hosted",
    bind: "self-hosted",
    technitium: "self-hosted",
    coredns: "self-hosted",
    unbound: "self-hosted",
    custom: "managed",
    "aether-mailer-internal": "internal",
};
export const DNS_REQUEST_TIMEOUT_MS = 15_000;
export const dnsFetch = async (url, init = {}) => {
    return await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(DNS_REQUEST_TIMEOUT_MS),
    });
};
