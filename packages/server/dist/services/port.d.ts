import { type apiCreatePort, ports } from "../db/schema/index.js";
import type { z } from "zod";
export type Port = typeof ports.$inferSelect;
export declare const findPortsByApplicationId: (applicationId: string) => Promise<Port[]>;
export declare const createPort: (input: z.infer<typeof apiCreatePort>) => Promise<{
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
}>;
/**
 * Serializes port writes for one application with a transaction-scoped
 * advisory lock. Application-level validation alone is check-then-write: two
 * concurrent requests can both read the same mappings and both insert a
 * mapping Docker/Swarm will collapse, which is the lost-mapping bug #5509.
 * A unique index would be stronger but cannot be added safely on installations
 * that already contain duplicates, so the lock keeps existing data untouched.
 */
export declare const createPortChecked: (input: z.infer<typeof apiCreatePort>) => Promise<{
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
}>;
export declare const updatePortChecked: (portId: string, applicationId: string, input: Pick<Port, "publishedPort" | "targetPort" | "protocol" | "publishMode">) => Promise<{
    portId: string;
    publishedPort: number;
    publishMode: "host" | "ingress";
    targetPort: number;
    protocol: "tcp" | "udp";
    applicationId: string | null;
    gameServerId: string | null;
} | undefined>;
export declare const finPortById: (portId: string) => Promise<{
    application: {
        applicationId: string;
    } | null;
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
}>;
export declare const removePortById: (portId: string) => Promise<{
    applicationId: string | null;
    gameServerId: string | null;
    portId: string;
    protocol: "tcp" | "udp";
    publishMode: "host" | "ingress";
    publishedPort: number;
    targetPort: number;
} | undefined>;
export declare const updatePortById: (portId: string, portData: Partial<Port>) => Promise<{
    portId: string;
    publishedPort: number;
    publishMode: "host" | "ingress";
    targetPort: number;
    protocol: "tcp" | "udp";
    applicationId: string | null;
    gameServerId: string | null;
} | undefined>;
