import { bindClient } from "./bind.js";
import { cloudflareClient } from "./cloudflare.js";
import { internalDnsClient, } from "./internal.js";
import { infomaniakClient } from "./infomaniak.js";
import { ovhClient } from "./ovh.js";
import { porkbunClient } from "./porkbun.js";
import { powerdnsClient } from "./powerdns.js";
import { route53Client } from "./route53.js";
import { technitiumClient } from "./technitium.js";
import { bunnyClient } from "./providers/bunny.js";
import { cloudnsClient } from "./providers/cloudns.js";
import { corednsClient } from "./providers/coredns.js";
import { customClient } from "./providers/custom.js";
import { desecClient } from "./providers/desec.js";
import { digitaloceanClient } from "./providers/digitalocean.js";
import { gandiClient } from "./providers/gandi.js";
import { godaddyClient } from "./providers/godaddy.js";
import { hetznerClient } from "./providers/hetzner.js";
import { linodeClient } from "./providers/linode.js";
import { namecheapClient } from "./providers/namecheap.js";
import { ns1Client } from "./providers/ns1.js";
import { unboundClient } from "./providers/unbound.js";
import { vultrClient } from "./providers/vultr.js";
import { dnsProviderCategory, fullDnsCapabilities, noDnsCapabilities, } from "./types.js";
const clients = {
    cloudflare: cloudflareClient,
    route53: route53Client,
    porkbun: porkbunClient,
    infomaniak: infomaniakClient,
    ovh: ovhClient,
    hetzner: hetznerClient,
    digitalocean: digitaloceanClient,
    gandi: gandiClient,
    vultr: vultrClient,
    linode: linodeClient,
    desec: desecClient,
    bunny: bunnyClient,
    ns1: ns1Client,
    godaddy: godaddyClient,
    namecheap: namecheapClient,
    cloudns: cloudnsClient,
    powerdns: powerdnsClient,
    bind: bindClient,
    technitium: technitiumClient,
    coredns: corednsClient,
    unbound: unboundClient,
    custom: customClient,
    "aether-mailer-internal": internalDnsClient,
};
export const getDnsClient = (providerType) => clients[providerType];
/**
 * Capability matrix per provider, surfaced in the UI so each connected provider
 * shows exactly what it supports. Keeping it in one place means the adapter
 * layer and the Console always agree.
 */
const managedCapabilities = {
    ...fullDnsCapabilities,
    healthChecks: true,
    automaticSync: true,
};
const selfHostedCapabilities = {
    ...fullDnsCapabilities,
    automaticSync: true,
};
const capabilityMatrix = {
    cloudflare: { ...managedCapabilities },
    route53: { ...managedCapabilities },
    porkbun: { ...managedCapabilities },
    infomaniak: { ...managedCapabilities },
    ovh: { ...managedCapabilities },
    hetzner: { ...managedCapabilities },
    digitalocean: { ...managedCapabilities },
    gandi: { ...managedCapabilities },
    vultr: { ...managedCapabilities },
    linode: { ...managedCapabilities },
    desec: { ...managedCapabilities },
    bunny: { ...managedCapabilities },
    ns1: { ...managedCapabilities },
    godaddy: { ...managedCapabilities },
    namecheap: { ...managedCapabilities },
    cloudns: { ...managedCapabilities },
    powerdns: { ...selfHostedCapabilities },
    technitium: { ...selfHostedCapabilities },
    bind: { ...selfHostedCapabilities },
    coredns: { ...selfHostedCapabilities },
    unbound: { ...selfHostedCapabilities },
    custom: { ...managedCapabilities },
    "aether-mailer-internal": {
        ...fullDnsCapabilities,
        // Internal DNS cannot satisfy a public ACME challenge, but the
        // abstraction still supports DNS-01 for private/internal issuers.
        dns01: false,
    },
};
export const getDnsCapabilities = (providerType) => capabilityMatrix[providerType] ?? noDnsCapabilities;
export const getDnsProviderCategory = (providerType) => dnsProviderCategory[providerType];
export * from "./types.js";
export * from "./http.js";
export * from "./zone-file.js";
