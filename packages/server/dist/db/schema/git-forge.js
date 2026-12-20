import { relations } from "drizzle-orm";
import { integer, pgTable, text } from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";
import { z } from "zod";
import { gitProvider } from "./git-provider.js";
/**
 * Credentials of a forge that has no setup flow of its own.
 *
 * GitHub, GitLab, Bitbucket Cloud and Gitea each keep their own table because
 * each has a different OAuth/App flow. The forges added by issue #165 share one
 * normalized table instead of one table per vendor: an operator-managed URL, a
 * namespace (organization, project, collection), an auth mode and the secrets
 * that mode needs. Adding a forge is then a value plus an adapter, not a new
 * table.
 *
 * Fields are stored as plain text, never logged. `text` columns are intentional:
 * an access token, an HTTP password and a PAT never leave the server, and the
 * API layer strips them before a response reaches the dashboard.
 */
export const gitForgeConnection = pgTable("git_forge_connection", {
    gitForgeConnectionId: text("gitForgeConnectionId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    gitProviderId: text("gitProviderId")
        .notNull()
        .references(() => gitProvider.gitProviderId, { onDelete: "cascade" }),
    /** SaaS endpoint or self-hosted base URL, without a trailing slash. */
    baseUrl: text("baseUrl"),
    /** Internal URL used from the Aether Mailer host (Docker service name, LAN). */
    internalUrl: text("internalUrl"),
    /**
     * Organization, workspace, project key or collection the connection acts in.
     * `null` when the forge scopes by token only (Codeberg, Forgejo personal).
     */
    namespace: text("namespace"),
    /** Cloud region (AWS CodeCommit). */
    region: text("region"),
    /** Cloud project (Azure DevOps project, Google Cloud project). */
    project: text("project"),
    /** Cloud location (Google Cloud Secure Source Manager location). */
    location: text("location"),
    /** `token`, `pat`, `oauth`, `app-password` or `iam`. */
    authMode: text("authMode").notNull().default("token"),
    username: text("username"),
    email: text("email"),
    /** Bearer token, PAT, HTTP password or IAM access key id, per auth mode. */
    accessToken: text("accessToken"),
    /** IAM secret access key or session token, when the forge needs two secrets. */
    refreshToken: text("refreshToken"),
    /** Client secret, HTTP password (Gerrit) or IAM secret access key. */
    clientSecret: text("clientSecret"),
    expiresAt: integer("expiresAt"),
    lastAuthenticatedAt: integer("lastAuthenticatedAt"),
});
export const gitForgeConnectionRelations = relations(gitForgeConnection, ({ one }) => ({
    gitProvider: one(gitProvider, {
        fields: [gitForgeConnection.gitProviderId],
        references: [gitProvider.gitProviderId],
    }),
}));
/** Auth modes a normalized forge connection accepts. */
export const gitForgeAuthModes = [
    "token",
    "pat",
    "oauth",
    "app-password",
    "iam",
];
const optionalText = z.string().trim().optional();
export const apiCreateGitForgeConnection = z.object({
    name: z.string().trim().min(1),
    baseUrl: optionalText,
    internalUrl: optionalText,
    namespace: optionalText,
    region: optionalText,
    project: optionalText,
    location: optionalText,
    authMode: z.enum(gitForgeAuthModes).default("token"),
    username: optionalText,
    email: optionalText,
    accessToken: optionalText,
    refreshToken: optionalText,
    clientSecret: optionalText,
});
export const apiFindOneGitForgeConnection = z.object({
    gitForgeConnectionId: z.string().min(1),
});
export const apiUpdateGitForgeConnection = apiCreateGitForgeConnection
    .partial()
    .extend({
    gitForgeConnectionId: z.string().min(1),
    name: z.string().trim().min(1),
});
