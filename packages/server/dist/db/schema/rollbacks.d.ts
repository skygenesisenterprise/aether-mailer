import type { Environment } from "../../services/environment.js";
import type { Mount } from "../../services/mount.js";
import type { Port } from "../../services/port.js";
import type { Project } from "../../services/project.js";
import type { Registry } from "../../services/registry.js";
import { z } from "zod";
export declare const rollbacks: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "rollback";
    schema: undefined;
    columns: {
        rollbackId: import("drizzle-orm/pg-core").PgColumn<{
            name: "rollbackId";
            tableName: "rollback";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: true;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        deploymentId: import("drizzle-orm/pg-core").PgColumn<{
            name: "deploymentId";
            tableName: "rollback";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        version: import("drizzle-orm/pg-core").PgColumn<{
            name: "version";
            tableName: "rollback";
            dataType: "number";
            columnType: "PgSerial";
            data: number;
            driverParam: number;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        image: import("drizzle-orm/pg-core").PgColumn<{
            name: "image";
            tableName: "rollback";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        createdAt: import("drizzle-orm/pg-core").PgColumn<{
            name: "createdAt";
            tableName: "rollback";
            dataType: "string";
            columnType: "PgText";
            data: string;
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: true;
            enumValues: [string, ...string[]];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        fullContext: import("drizzle-orm/pg-core").PgColumn<{
            name: "fullContext";
            tableName: "rollback";
            dataType: "json";
            columnType: "PgJsonb";
            data: {
                appName: string;
                applicationId: string;
                applicationStatus: "done" | "error" | "idle" | "running";
                args: string[] | null;
                autoDeploy: boolean | null;
                bitbucketBranch: string | null;
                bitbucketBuildPath: string | null;
                bitbucketId: string | null;
                bitbucketOwner: string | null;
                bitbucketRepository: string | null;
                bitbucketRepositorySlug: string | null;
                branch: string | null;
                buildArgs: string | null;
                buildPath: string | null;
                buildRegistryId: string | null;
                buildSecrets: string | null;
                buildServerId: string | null;
                buildType: "dockerfile" | "heroku_buildpacks" | "nixpacks" | "paketo_buildpacks" | "railpack" | "static";
                cleanCache: boolean | null;
                command: string | null;
                cpuLimit: string | null;
                cpuReservation: string | null;
                createEnvFile: boolean;
                createdAt: string;
                customGitBranch: string | null;
                customGitBuildPath: string | null;
                customGitSSHKeyId: string | null;
                customGitUrl: string | null;
                description: string | null;
                detachAetherMailerNetwork: boolean;
                dockerBuildStage: string | null;
                dockerContextPath: string | null;
                dockerImage: string | null;
                dockerfile: string | null;
                dropBuildPath: string | null;
                enableSubmodules: boolean;
                enabled: boolean | null;
                endpointSpecSwarm: import("./shared.js").EndpointSpecSwarm | null;
                env: string | null;
                environmentId: string;
                giteaBranch: string | null;
                giteaBuildPath: string | null;
                giteaId: string | null;
                giteaOwner: string | null;
                giteaRepository: string | null;
                githubId: string | null;
                gitlabBranch: string | null;
                gitlabBuildPath: string | null;
                gitlabId: string | null;
                gitlabOwner: string | null;
                gitlabPathNamespace: string | null;
                gitlabProjectId: number | null;
                gitlabRepository: string | null;
                healthCheckSwarm: import("./shared.js").HealthCheckSwarm | null;
                herokuVersion: string | null;
                icon: string | null;
                isPreviewDeploymentsActive: boolean | null;
                isStaticSpa: boolean | null;
                isolatedNetwork: boolean;
                labelsSwarm: import("./shared.js").LabelsSwarm | null;
                memoryLimit: string | null;
                memoryReservation: string | null;
                modeSwarm: import("./shared.js").ServiceModeSwarm | null;
                name: string;
                networkIds: string[] | null;
                networkSwarm: import("./shared.js").NetworkSwarm[] | null;
                owner: string | null;
                password: string | null;
                placementSwarm: import("./shared.js").PlacementSwarm | null;
                previewBuildArgs: string | null;
                previewBuildSecrets: string | null;
                previewCertificateType: "custom" | "letsencrypt" | "none";
                previewCustomCertResolver: string | null;
                previewEnv: string | null;
                previewHttps: boolean;
                previewLabels: string[] | null;
                previewLimit: number | null;
                previewPath: string | null;
                previewPort: number | null;
                previewRequireCollaboratorPermissions: boolean | null;
                previewWildcard: string | null;
                publishDirectory: string | null;
                railpackVersion: string | null;
                refreshToken: string | null;
                registryId: string | null;
                registryUrl: string | null;
                replicas: number;
                repository: string | null;
                restartPolicySwarm: import("./shared.js").RestartPolicySwarm | null;
                rollbackActive: boolean | null;
                rollbackConfigSwarm: import("./shared.js").UpdateConfigSwarm | null;
                rollbackRegistryId: string | null;
                serverId: string | null;
                sourceType: "bitbucket" | "docker" | "drop" | "git" | "gitea" | "github" | "gitlab";
                stopGracePeriodSwarm: number | null;
                subtitle: string | null;
                title: string | null;
                triggerType: "push" | "tag" | null;
                ulimitsSwarm: import("./shared.js").UlimitsSwarm | null;
                updateConfigSwarm: import("./shared.js").UpdateConfigSwarm | null;
                username: string | null;
                watchPaths: string[] | null;
            } & {
                environment: Environment & {
                    project: Project;
                };
                mounts: Mount[];
                ports: Port[];
                registry?: Registry | null;
            };
            driverParam: unknown;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {
            $type: {
                appName: string;
                applicationId: string;
                applicationStatus: "done" | "error" | "idle" | "running";
                args: string[] | null;
                autoDeploy: boolean | null;
                bitbucketBranch: string | null;
                bitbucketBuildPath: string | null;
                bitbucketId: string | null;
                bitbucketOwner: string | null;
                bitbucketRepository: string | null;
                bitbucketRepositorySlug: string | null;
                branch: string | null;
                buildArgs: string | null;
                buildPath: string | null;
                buildRegistryId: string | null;
                buildSecrets: string | null;
                buildServerId: string | null;
                buildType: "dockerfile" | "heroku_buildpacks" | "nixpacks" | "paketo_buildpacks" | "railpack" | "static";
                cleanCache: boolean | null;
                command: string | null;
                cpuLimit: string | null;
                cpuReservation: string | null;
                createEnvFile: boolean;
                createdAt: string;
                customGitBranch: string | null;
                customGitBuildPath: string | null;
                customGitSSHKeyId: string | null;
                customGitUrl: string | null;
                description: string | null;
                detachAetherMailerNetwork: boolean;
                dockerBuildStage: string | null;
                dockerContextPath: string | null;
                dockerImage: string | null;
                dockerfile: string | null;
                dropBuildPath: string | null;
                enableSubmodules: boolean;
                enabled: boolean | null;
                endpointSpecSwarm: import("./shared.js").EndpointSpecSwarm | null;
                env: string | null;
                environmentId: string;
                giteaBranch: string | null;
                giteaBuildPath: string | null;
                giteaId: string | null;
                giteaOwner: string | null;
                giteaRepository: string | null;
                githubId: string | null;
                gitlabBranch: string | null;
                gitlabBuildPath: string | null;
                gitlabId: string | null;
                gitlabOwner: string | null;
                gitlabPathNamespace: string | null;
                gitlabProjectId: number | null;
                gitlabRepository: string | null;
                healthCheckSwarm: import("./shared.js").HealthCheckSwarm | null;
                herokuVersion: string | null;
                icon: string | null;
                isPreviewDeploymentsActive: boolean | null;
                isStaticSpa: boolean | null;
                isolatedNetwork: boolean;
                labelsSwarm: import("./shared.js").LabelsSwarm | null;
                memoryLimit: string | null;
                memoryReservation: string | null;
                modeSwarm: import("./shared.js").ServiceModeSwarm | null;
                name: string;
                networkIds: string[] | null;
                networkSwarm: import("./shared.js").NetworkSwarm[] | null;
                owner: string | null;
                password: string | null;
                placementSwarm: import("./shared.js").PlacementSwarm | null;
                previewBuildArgs: string | null;
                previewBuildSecrets: string | null;
                previewCertificateType: "custom" | "letsencrypt" | "none";
                previewCustomCertResolver: string | null;
                previewEnv: string | null;
                previewHttps: boolean;
                previewLabels: string[] | null;
                previewLimit: number | null;
                previewPath: string | null;
                previewPort: number | null;
                previewRequireCollaboratorPermissions: boolean | null;
                previewWildcard: string | null;
                publishDirectory: string | null;
                railpackVersion: string | null;
                refreshToken: string | null;
                registryId: string | null;
                registryUrl: string | null;
                replicas: number;
                repository: string | null;
                restartPolicySwarm: import("./shared.js").RestartPolicySwarm | null;
                rollbackActive: boolean | null;
                rollbackConfigSwarm: import("./shared.js").UpdateConfigSwarm | null;
                rollbackRegistryId: string | null;
                serverId: string | null;
                sourceType: "bitbucket" | "docker" | "drop" | "git" | "gitea" | "github" | "gitlab";
                stopGracePeriodSwarm: number | null;
                subtitle: string | null;
                title: string | null;
                triggerType: "push" | "tag" | null;
                ulimitsSwarm: import("./shared.js").UlimitsSwarm | null;
                updateConfigSwarm: import("./shared.js").UpdateConfigSwarm | null;
                username: string | null;
                watchPaths: string[] | null;
            } & {
                environment: Environment & {
                    project: Project;
                };
                mounts: Mount[];
                ports: Port[];
                registry?: Registry | null;
            };
        }>;
    };
    dialect: 'pg';
}>;
export type Rollback = typeof rollbacks.$inferSelect;
export declare const rollbacksRelations: import("drizzle-orm").Relations<"rollback", {
    deployment: import("drizzle-orm").One<"deployment", true>;
}>;
export declare const createRollbackSchema: z.ZodObject<{
    appName: z.ZodString;
    createdAt: z.ZodOptional<z.ZodString>;
    deploymentId: z.ZodString;
    fullContext: z.ZodOptional<z.ZodNullable<z.ZodType<string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null, unknown, z.core.$ZodTypeInternals<string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | any | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null, unknown>>>>;
    image: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    rollbackId: z.ZodOptional<z.ZodString>;
    version: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const updateRollbackSchema: z.ZodObject<{
    appName: z.ZodString;
    rollbackId: z.ZodString;
    createdAt: z.ZodOptional<z.ZodString>;
    deploymentId: z.ZodString;
    fullContext: z.ZodOptional<z.ZodNullable<z.ZodType<string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | /*elided*/ any | {
        [key: string]: string | number | boolean | /*elided*/ any | /*elided*/ any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null, unknown, z.core.$ZodTypeInternals<string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | (string | number | boolean | any | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null)[] | {
        [key: string]: string | number | boolean | any | any | null;
    } | null, unknown>>>>;
    image: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    version: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const apiFindOneRollback: z.ZodObject<{
    rollbackId: z.ZodString;
}, z.core.$strip>;
