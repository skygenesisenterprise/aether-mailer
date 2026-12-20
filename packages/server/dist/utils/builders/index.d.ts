import type { InferResultType } from "../../types/with.js";
export type ApplicationNested = InferResultType<"applications", {
    mounts: true;
    security: true;
    redirects: true;
    ports: true;
    registry: {
        columns: {
            password: false;
        };
    };
    buildRegistry: {
        columns: {
            password: false;
        };
    };
    rollbackRegistry: {
        columns: {
            password: false;
        };
    };
    deployments: true;
    environment: {
        with: {
            project: true;
        };
    };
}>;
export declare const getBuildCommand: (rawApplication: ApplicationNested) => Promise<string>;
export declare const mechanizeDockerContainer: (rawApplication: ApplicationNested) => Promise<void>;
export declare const getAuthConfig: (application: ApplicationNested) => Promise<{
    password: string;
    username: string;
    serveraddress: string;
} | undefined>;
