import type { NetworkProviderConfig } from "../../db/schema/index.js";
import { type NetworkCapabilityMatrix } from "./types.js";
export declare const getNetworkCapabilities: (providerType: NetworkProviderConfig["providerType"]) => NetworkCapabilityMatrix;
export declare const getNetworkProviderCategory: (providerType: NetworkProviderConfig["providerType"]) => import("./types.js").NetworkProviderCategory;
export * from "./cidr.js";
export * from "./ports.js";
export * from "./types.js";
