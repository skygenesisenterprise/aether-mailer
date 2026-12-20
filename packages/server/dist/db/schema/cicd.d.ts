import { z } from "zod";
/**
 * External systems allowed to drive a deployment.
 *
 * The CI/CD API is provider agnostic on purpose: only the metadata carried on
 * `cicdDeployments` and the deep links built from it differ per provider, so a
 * new one is a value here rather than a new code path.
 *
 * The list is shared with the token scope parser so a provider cannot be
 * accepted by a token and then rejected by the database enum (or worse, the
 * reverse).
 */
export declare const CICD_PROVIDERS: readonly ["github", "gitlab", "bitbucket", "gitea", "generic"];
export declare const cicdProvider: import("drizzle-orm/pg-core").PgEnum<["github", "gitlab", "bitbucket", "gitea", "generic"]>;
/** Zod mirror of the `cicdProvider` enum. */
export declare const cicdProviderSchema: z.ZodEnum<{
    bitbucket: "bitbucket";
    generic: "generic";
    gitea: "gitea";
    github: "github";
    gitlab: "gitlab";
}>;
/**
 * External deployment metadata for a Aether Mailer deployment.
 *
 * A row exists only when the deployment was requested through the CI/CD API
 * (see `packages/server/src/services/cicd.ts`), which is what lets the dashboard
 * and the API link a Aether Mailer deployment back to the GitHub Actions run that
 * created it, and the workflow back to the deployment.
 *
 * `externalId` is the idempotency key. CI clients retry requests (a workflow
 * re-run, a flaky connection) and the unique index on
 * `(provider, externalId)` turns the second attempt into the first deployment
 * instead of a duplicate build.
 */
export declare const cicdDeployments: import("drizzle-orm/pg-core").PgTableWithColumns<{
    name: "cicd_deployment";
    schema: undefined;
    columns: {
        cicdDeploymentId: import("drizzle-orm/pg-core").PgColumn<{
            name: "cicdDeploymentId";
            tableName: "cicd_deployment";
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
            tableName: "cicd_deployment";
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
        organizationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "organizationId";
            tableName: "cicd_deployment";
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
        projectId: import("drizzle-orm/pg-core").PgColumn<{
            name: "projectId";
            tableName: "cicd_deployment";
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
        environmentId: import("drizzle-orm/pg-core").PgColumn<{
            name: "environmentId";
            tableName: "cicd_deployment";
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
        applicationId: import("drizzle-orm/pg-core").PgColumn<{
            name: "applicationId";
            tableName: "cicd_deployment";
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
        provider: import("drizzle-orm/pg-core").PgColumn<{
            name: "provider";
            tableName: "cicd_deployment";
            dataType: "string";
            columnType: "PgEnumColumn";
            data: "bitbucket" | "generic" | "gitea" | "github" | "gitlab";
            driverParam: string;
            notNull: true;
            hasDefault: true;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: ["github", "gitlab", "bitbucket", "gitea", "generic"];
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        repository: import("drizzle-orm/pg-core").PgColumn<{
            name: "repository";
            tableName: "cicd_deployment";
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
        commitSha: import("drizzle-orm/pg-core").PgColumn<{
            name: "commitSha";
            tableName: "cicd_deployment";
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
        ref: import("drizzle-orm/pg-core").PgColumn<{
            name: "ref";
            tableName: "cicd_deployment";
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
        workflow: import("drizzle-orm/pg-core").PgColumn<{
            name: "workflow";
            tableName: "cicd_deployment";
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
        workflowRunId: import("drizzle-orm/pg-core").PgColumn<{
            name: "workflowRunId";
            tableName: "cicd_deployment";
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
        workflowRunUrl: import("drizzle-orm/pg-core").PgColumn<{
            name: "workflowRunUrl";
            tableName: "cicd_deployment";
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
        runNumber: import("drizzle-orm/pg-core").PgColumn<{
            name: "runNumber";
            tableName: "cicd_deployment";
            dataType: "number";
            columnType: "PgInteger";
            data: number;
            driverParam: string | number;
            notNull: false;
            hasDefault: false;
            isPrimaryKey: false;
            isAutoincrement: false;
            hasRuntimeDefault: false;
            enumValues: undefined;
            baseColumn: never;
            identity: undefined;
            generated: undefined;
        }, {}, {}>;
        actor: import("drizzle-orm/pg-core").PgColumn<{
            name: "actor";
            tableName: "cicd_deployment";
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
        externalDeploymentId: import("drizzle-orm/pg-core").PgColumn<{
            name: "externalDeploymentId";
            tableName: "cicd_deployment";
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
        externalId: import("drizzle-orm/pg-core").PgColumn<{
            name: "externalId";
            tableName: "cicd_deployment";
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
        environmentUrl: import("drizzle-orm/pg-core").PgColumn<{
            name: "environmentUrl";
            tableName: "cicd_deployment";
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
            tableName: "cicd_deployment";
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
    };
    dialect: 'pg';
}>;
export declare const cicdDeploymentsRelations: import("drizzle-orm").Relations<"cicd_deployment", {
    deployment: import("drizzle-orm").One<"deployment", true>;
    project: import("drizzle-orm").One<"project", false>;
    environment: import("drizzle-orm").One<"environment", false>;
    application: import("drizzle-orm").One<"application", false>;
}>;
export type CicdDeployment = typeof cicdDeployments.$inferSelect;
export type NewCicdDeployment = typeof cicdDeployments.$inferInsert;
/**
 * GitHub commit SHA (40 or 64 hex chars) or any other provider revision.
 *
 * Only the shape is enforced here; the clone step is what actually proves the
 * revision exists in the repository.
 */
export declare const cicdCommitShaRegex: RegExp;
export declare const apiCreateCicdDeployment: z.ZodObject<{
    deploymentId: z.ZodString;
    organizationId: z.ZodString;
    provider: z.ZodOptional<z.ZodEnum<{
        bitbucket: "bitbucket";
        generic: "generic";
        gitea: "gitea";
        github: "github";
        gitlab: "gitlab";
    }>>;
    repository: z.ZodString;
    commitSha: z.ZodString;
    externalId: z.ZodString;
    ref: z.ZodOptional<z.ZodString>;
    workflowRunId: z.ZodOptional<z.ZodString>;
    actor: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    applicationId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    environmentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    environmentUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    externalDeploymentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    projectId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    runNumber: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    workflow: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    workflowRunUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
/**
 * Metadata a CI client reports about itself.
 *
 * Kept as a nested object so the action can send whatever GitHub exposes
 * (`github.repository`, `github.run_id`, ...) in a single field, and so the
 * shape stays stable when another provider reports its own keys.
 */
export declare const cicdSourceMetadata: z.ZodObject<{
    provider: z.ZodDefault<z.ZodEnum<{
        bitbucket: "bitbucket";
        generic: "generic";
        gitea: "gitea";
        github: "github";
        gitlab: "gitlab";
    }>>;
    repository: z.ZodString;
    commitSha: z.ZodString;
    ref: z.ZodOptional<z.ZodString>;
    workflow: z.ZodOptional<z.ZodString>;
    runId: z.ZodOptional<z.ZodString>;
    runUrl: z.ZodOptional<z.ZodString>;
    runNumber: z.ZodOptional<z.ZodNumber>;
    actor: z.ZodOptional<z.ZodString>;
    deploymentId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiCicdResolve: z.ZodObject<{
    project: z.ZodOptional<z.ZodString>;
    environment: z.ZodOptional<z.ZodString>;
    application: z.ZodString;
}, z.core.$strip>;
export declare const apiCicdDeploy: z.ZodObject<{
    project: z.ZodOptional<z.ZodString>;
    environment: z.ZodOptional<z.ZodString>;
    application: z.ZodString;
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    source: z.ZodObject<{
        provider: z.ZodDefault<z.ZodEnum<{
            bitbucket: "bitbucket";
            generic: "generic";
            gitea: "gitea";
            github: "github";
            gitlab: "gitlab";
        }>>;
        repository: z.ZodString;
        commitSha: z.ZodString;
        ref: z.ZodOptional<z.ZodString>;
        workflow: z.ZodOptional<z.ZodString>;
        runId: z.ZodOptional<z.ZodString>;
        runUrl: z.ZodOptional<z.ZodString>;
        runNumber: z.ZodOptional<z.ZodNumber>;
        actor: z.ZodOptional<z.ZodString>;
        deploymentId: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>;
    idempotencyKey: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const apiCicdDeploymentId: z.ZodObject<{
    deploymentId: z.ZodString;
}, z.core.$strip>;
export declare const apiCicdDeploymentLogs: z.ZodObject<{
    deploymentId: z.ZodString;
    tail: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const apiCicdList: z.ZodObject<{
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const apiCreateCicdToken: z.ZodObject<{
    name: z.ZodString;
    projectId: z.ZodString;
    actions: z.ZodArray<z.ZodEnum<{
        cancel: "cancel";
        deploy: "deploy";
        logs: "logs";
        redeploy: "redeploy";
        resolve: "resolve";
        status: "status";
    }>>;
    environmentIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    applicationIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    provider: z.ZodOptional<z.ZodEnum<{
        bitbucket: "bitbucket";
        generic: "generic";
        gitea: "gitea";
        github: "github";
        gitlab: "gitlab";
    }>>;
    repository: z.ZodOptional<z.ZodString>;
    expiresIn: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
