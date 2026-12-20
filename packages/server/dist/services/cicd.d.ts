import { type apiCreateCicdDeployment, cicdDeployments } from "../db/schema/index.js";
import type { CicdProvider } from "../lib/cicd-scope.js";
import type { z } from "zod";
/**
 * CI/CD API services.
 *
 * The point of this module is that a CI client never has to know how Aether Mailer
 * stores projects: it sends names (or ids) plus the CI metadata and gets back a
 * deployment it can poll and link to. Everything touching the `cicd_deployment`
 * table lives here so the dashboard and the public API cannot drift apart.
 */
/**
 * GitHub deployment states, as accepted by the GitHub Deployments API. Kept
 * server-side so a client never has to guess the mapping.
 */
export declare const CICD_GITHUB_STATUSES: readonly ["queued", "in_progress", "success", "failure", "error", "inactive"];
export type CicdGithubStatus = (typeof CICD_GITHUB_STATUSES)[number];
/**
 * Maps a Aether Mailer deployment state onto a GitHub deployment state.
 *
 * - `done` → `success`: the container is up.
 * - `error` → `failure`: the build or the container startup failed. Aether Mailer has
 *   a single error state, so a request rejected by the API is reported by the
 *   client itself (no deployment is created) and never reaches this mapping.
 * - `cancelled` → `inactive`: the workflow was cancelled and the deployment was
 *   stopped, which GitHub models as a deployment that is no longer current.
 * - `running` → `in_progress`.
 */
export declare const toGithubDeploymentStatus: (status: "running" | "done" | "error" | "cancelled" | null | undefined) => CicdGithubStatus;
/**
 * Reported for a deployment that exists but has not been picked up by a worker
 * yet. Distinct from `toGithubDeploymentStatus` because a Aether Mailer deployment row
 * says `running` from the moment it is created.
 */
export declare const QUEUED_GITHUB_STATUS: CicdGithubStatus;
export interface CicdTarget {
    projectId: string;
    projectName: string;
    environmentId: string;
    environmentName: string;
    applicationId: string;
    applicationName: string;
    appName: string;
    applicationStatus: string | null;
    sourceType: string;
    branch: string | null;
    /** `owner/repository` of the application, when it is deployed from Git. */
    repository: string | null;
    serverId: string | null;
    /** Deep link to the application page in the Aether Mailer dashboard. */
    dashboardUrl: string;
    /** Public URL of the application, when it has a domain. */
    environmentUrl: string | null;
}
export declare const buildApplicationDashboardUrl: (input: {
    projectId: string;
    environmentId: string;
    applicationId: string;
}) => Promise<string>;
/**
 * Resolves the project / environment / application a CI request targets.
 *
 * Accepts ids or the names shown in the dashboard in any combination, and always
 * constrains the lookup to the caller's organization. That organization check
 * (plus the token scope checked by the caller) is what prevents a CI/CD token
 * limited to one project from reaching another project's services.
 */
export declare const resolveCicdTarget: (input: {
    organizationId: string;
    projectId: string;
    project?: string;
    environment?: string;
    application: string;
}) => Promise<CicdTarget>;
/**
 * Creates the `cicd_deployment` row that ties a Aether Mailer deployment to the CI run
 * that requested it.
 *
 * Idempotent on `(provider, externalId)`: a retried request returns the existing
 * row with `created: false` instead of a second deployment, so re-running a
 * workflow cannot spawn uncontrolled duplicate deployments.
 */
export declare const createCicdDeployment: (metadata: z.infer<typeof apiCreateCicdDeployment>) => Promise<{
    record: typeof cicdDeployments.$inferSelect;
    created: boolean;
}>;
export declare const findCicdDeploymentByExternalId: (provider: CicdProvider, externalId: string) => Promise<{
    actor: string | null;
    applicationId: string | null;
    cicdDeploymentId: string;
    commitSha: string;
    createdAt: string;
    deploymentId: string;
    environmentId: string | null;
    environmentUrl: string | null;
    externalDeploymentId: string | null;
    externalId: string;
    organizationId: string;
    projectId: string | null;
    provider: "bitbucket" | "generic" | "gitea" | "github" | "gitlab";
    ref: string | null;
    repository: string;
    runNumber: number | null;
    workflow: string | null;
    workflowRunId: string | null;
    workflowRunUrl: string | null;
} | undefined>;
export declare const findCicdDeploymentByDeploymentId: (deploymentId: string) => Promise<{
    actor: string | null;
    applicationId: string | null;
    cicdDeploymentId: string;
    commitSha: string;
    createdAt: string;
    deploymentId: string;
    environmentId: string | null;
    environmentUrl: string | null;
    externalDeploymentId: string | null;
    externalId: string;
    organizationId: string;
    projectId: string | null;
    provider: "bitbucket" | "generic" | "gitea" | "github" | "gitlab";
    ref: string | null;
    repository: string;
    runNumber: number | null;
    workflow: string | null;
    workflowRunId: string | null;
    workflowRunUrl: string | null;
} | undefined>;
export declare const findCicdDeploymentsByProject: (projectId: string, limit?: number) => Promise<{
    actor: string | null;
    applicationId: string | null;
    cicdDeploymentId: string;
    commitSha: string;
    createdAt: string;
    deployment: {
        application: {
            name: string;
        } | null;
        applicationId: string | null;
        createdAt: string;
        deploymentId: string;
        errorMessage: string | null;
        finishedAt: string | null;
        startedAt: string | null;
        status: "cancelled" | "done" | "error" | "running" | null;
        title: string;
    };
    deploymentId: string;
    environmentId: string | null;
    environmentUrl: string | null;
    externalDeploymentId: string | null;
    externalId: string;
    organizationId: string;
    projectId: string | null;
    provider: "bitbucket" | "generic" | "gitea" | "github" | "gitlab";
    ref: string | null;
    repository: string;
    runNumber: number | null;
    workflow: string | null;
    workflowRunId: string | null;
    workflowRunUrl: string | null;
}[]>;
/**
 * Everything a CI client needs to report on a deployment: the Aether Mailer state, the
 * GitHub state to publish, and the links between both systems.
 */
export declare const getCicdDeploymentView: (deploymentId: string) => Promise<{
    deploymentId: string;
    status: "cancelled" | "done" | "error" | "running";
    githubStatus: "error" | "failure" | "in_progress" | "inactive" | "queued" | "success";
    queued: boolean;
    title: string;
    description: string | null;
    errorMessage: string | null;
    createdAt: string;
    startedAt: string | null;
    finishedAt: string | null;
    logsAvailable: boolean;
    applicationId: string | null;
    projectId: string | null;
    environmentId: string | null;
    projectName: string | null;
    environmentName: string | null;
    applicationName: string | null;
    deploymentUrl: string | null;
    environmentUrl: string | null;
    cicd: {
        provider: "bitbucket" | "generic" | "gitea" | "github" | "gitlab";
        repository: string;
        commitSha: string;
        ref: string | null;
        workflow: string | null;
        workflowRunId: string | null;
        workflowRunUrl: string | null;
        runNumber: number | null;
        actor: string | null;
        externalDeploymentId: string | null;
        externalId: string;
    } | null;
}>;
