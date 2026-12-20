export const networkCapabilities = [
    "networks",
    "bridge",
    "overlay",
    "ipam",
    "internal",
    "attachable",
    "peers",
    "subnets",
    "mesh",
    "multiServer",
    "encrypted",
    "remoteAccess",
    "natTraversal",
    "healthChecks",
    "automaticSync",
    "connectivityTest",
];
export const networkCapabilityLabels = {
    networks: "Networks",
    bridge: "Bridge",
    overlay: "Overlay",
    ipam: "IPAM",
    internal: "Internal",
    attachable: "Attachable",
    peers: "Peers",
    subnets: "Subnets",
    mesh: "Mesh",
    multiServer: "Multi-server",
    encrypted: "Encrypted",
    remoteAccess: "Remote access",
    natTraversal: "NAT traversal",
    healthChecks: "Health checks",
    automaticSync: "Automatic sync",
    connectivityTest: "Connectivity test",
};
const allCapabilities = (value) => Object.fromEntries(networkCapabilities.map((capability) => [capability, value]));
/** Every capability disabled — the safe default for unknown adapters. */
export const noNetworkCapabilities = allCapabilities(false);
/** Every capability enabled — used by adapters that support the full model. */
export const fullNetworkCapabilities = allCapabilities(true);
export const networkProviderCategory = {
    docker: "native",
    wireguard: "vpn",
    tailscale: "vpn",
    openvpn: "vpn",
    custom: "byo",
};
