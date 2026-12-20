import type { InferResultType } from "../../types/with.js";
export type LibsqlNested = InferResultType<"libsql", {
    mounts: true;
    environment: {
        with: {
            project: true;
        };
    };
}>;
export declare const buildLibsql: (rawLibsql: LibsqlNested) => Promise<void>;
