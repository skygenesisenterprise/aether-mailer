import { type GitForgeConnectionConfig, type GitProviderAdapter } from "./types.js";
/**
 * Azure DevOps (Services and Server) adapter.
 *
 * Azure Repos is addressed by organization/collection in the URL and by an
 * immutable repository id in the API, so a repository reference accepts either
 * the id returned by the list or `project/name`. Authentication is a personal
 * access token sent as HTTP Basic, the only credential Azure accepts for both
 * hosted and on-premises deployments.
 */
export declare const DEFAULT_AZURE_DEVOPS_URL = "https://dev.azure.com";
export declare const azureDevOpsGitProviderAdapter: GitProviderAdapter<GitForgeConnectionConfig>;
