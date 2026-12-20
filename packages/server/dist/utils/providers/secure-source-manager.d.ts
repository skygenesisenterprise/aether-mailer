import { type GitForgeConnectionConfig, type GitProviderAdapter } from "./types.js";
/**
 * Google Cloud Secure Source Manager adapter — repository discovery only.
 *
 * The instance is addressed by its own host and by Google Cloud project plus
 * location, and authentication is a Google Cloud access token.
 *
 * Only the repository listing is enabled. Branch, tag and commit endpoints and
 * the clone URL depend on the instance version and on the git credential
 * helper; they are reported as unsupported (`false`) instead of guessed. The
 * issue requires validating them against the official documentation before
 * advertising them, so this adapter must not be offered as a deployment source.
 */
export declare const secureSourceManagerGitProviderAdapter: GitProviderAdapter<GitForgeConnectionConfig>;
