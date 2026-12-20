import { type Registry } from "../../services/registry.js";
import type { ApplicationNested } from "../builders/index.js";
export declare const uploadImageRemoteCommand: (application: ApplicationNested) => Promise<string>;
export declare const getRegistryTag: (registry: Registry, imageName: string) => string;
