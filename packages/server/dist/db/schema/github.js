import { relations } from "drizzle-orm";
import { index, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";
import { z } from "zod";
import { gitProvider } from "./git-provider.js";
export const github = pgTable("github", {
    githubId: text("githubId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    githubAppName: text("githubAppName"),
    githubAppId: integer("githubAppId"),
    githubClientId: text("githubClientId"),
    githubClientSecret: text("githubClientSecret"),
    githubInstallationId: text("githubInstallationId"),
    githubPrivateKey: text("githubPrivateKey"),
    githubWebhookSecret: text("githubWebhookSecret"),
    /**
     * Set when GitHub reports the installation as suspended, cleared on
     * `unsuspend`. A suspended installation must not trigger deployments: the
     * App keeps its credentials but granted access is paused.
     */
    githubInstallationSuspendedAt: text("githubInstallationSuspendedAt"),
    githubUrl: text("githubUrl").default("https://github.com").notNull(),
    /**
     * `official` for the public Aether Mailer App, authorised through the device flow
     * with the user's own GitHub account. `custom` keeps the
     * bring-your-own-app manifest flow.
     */
    githubAppMode: text("githubAppMode").notNull().default("custom"),
    /** Account the verified official installation acts as. */
    githubOfficialAccountLogin: text("githubOfficialAccountLogin"),
    /** `Organization` or `User`, as reported by GitHub for that installation. */
    githubOfficialAccountType: text("githubOfficialAccountType"),
    /** Display name of that account, when GitHub exposes one. */
    githubOfficialAccountName: text("githubOfficialAccountName"),
    /**
     * Deprecated broker request columns, kept so rows written by the previous
     * release still load. Nothing reads or writes them anymore.
     */
    githubConnectionRequestId: text("githubConnectionRequestId"),
    githubConnectionRequestExpiresAt: integer("githubConnectionRequestExpiresAt"),
    /**
     * Official user access token, AES-256-GCM encrypted at rest. It is a *user*
     * token (limited by the user's access and the App permissions), never an
     * installation token.
     */
    githubUserAccessToken: text("githubUserAccessToken"),
    /** Encrypted refresh token; rotated on every refresh by GitHub. */
    githubUserRefreshToken: text("githubUserRefreshToken"),
    /** ISO date at which the access token stops working. */
    githubUserTokenExpiresAt: text("githubUserTokenExpiresAt"),
    /** GitHub login that authorised the connection. */
    githubUserLogin: text("githubUserLogin"),
    /** Set when a refresh or a request proved the grant is gone. */
    githubReauthorizationRequiredAt: text("githubReauthorizationRequiredAt"),
    gitProviderId: text("gitProviderId")
        .notNull()
        .references(() => gitProvider.gitProviderId, { onDelete: "cascade" }),
});
/**
 * One row per accepted GitHub webhook delivery (`X-GitHub-Delivery`).
 *
 * GitHub redelivers events and retries failed ones, so handling a delivery twice
 * must not create a second deployment. The composite primary key makes the
 * claim atomic: the insert either wins or reports that the delivery is already
 * known. `status` records how far processing got, which is what lets a failed
 * retryable delivery be retried while a processed one is ignored.
 */
export const githubWebhookDelivery = pgTable("github_webhook_delivery", {
    githubId: text("githubId")
        .notNull()
        .references(() => github.githubId, { onDelete: "cascade" }),
    deliveryId: text("deliveryId").notNull(),
    /** `X-GitHub-Event` value, for diagnostics. */
    event: text("event").notNull(),
    /** `received` | `processed` | `ignored` | `failed`. */
    status: text("status").notNull().default("received"),
    /** Number of processing attempts, so retries stay bounded. */
    attempts: integer("attempts").notNull().default(0),
    receivedAt: text("receivedAt")
        .notNull()
        .$defaultFn(() => new Date().toISOString()),
    processedAt: text("processedAt"),
    /** Safe, non-sensitive failure summary; never a payload or a token. */
    errorMessage: text("errorMessage"),
}, (t) => ({
    pk: primaryKey({ columns: [t.githubId, t.deliveryId] }),
    receivedIdx: index("github_webhook_delivery_receivedAt_idx").on(t.receivedAt),
}));
/**
 * One pending GitHub device authorization (RFC 8628) for an official
 * connection.
 *
 * The device code is a secret while it is alive, so it is stored encrypted and
 * never returned to a client. A session is bound to one provider, one
 * organization and one user: polling or completing it from anywhere else
 * fails closed.
 */
export const githubDeviceAuthorization = pgTable("github_device_authorization", {
    githubDeviceAuthorizationId: text("githubDeviceAuthorizationId")
        .notNull()
        .primaryKey()
        .$defaultFn(() => nanoid()),
    gitProviderId: text("gitProviderId")
        .notNull()
        .references(() => gitProvider.gitProviderId, { onDelete: "cascade" }),
    organizationId: text("organizationId").notNull(),
    userId: text("userId").notNull(),
    /** AES-256-GCM encrypted; short-lived and single-use. */
    deviceCode: text("deviceCode").notNull(),
    /** Code the user types on GitHub; not a secret of its own. */
    userCode: text("userCode").notNull(),
    verificationUri: text("verificationUri").notNull(),
    intervalSeconds: integer("intervalSeconds").notNull().default(5),
    /** `pending` | `authorized` | `denied` | `expired` | `cancelled`. */
    status: text("status").notNull().default("pending"),
    expiresAt: text("expiresAt").notNull(),
    lastPolledAt: text("lastPolledAt"),
    createdAt: text("createdAt")
        .notNull()
        .$defaultFn(() => new Date().toISOString()),
}, (t) => ({
    providerIdx: index("github_device_authorization_provider_idx").on(t.gitProviderId),
    statusIdx: index("github_device_authorization_status_idx").on(t.status),
}));
export const githubProviderRelations = relations(github, ({ one }) => ({
    gitProvider: one(gitProvider, {
        fields: [github.gitProviderId],
        references: [gitProvider.gitProviderId],
    }),
}));
export const apiCreateGithub = z.object({
    githubAppName: z.string().optional(),
    githubAppId: z.number().optional(),
    githubClientId: z.string().optional(),
    githubClientSecret: z.string().optional(),
    githubInstallationId: z.string().optional(),
    githubPrivateKey: z.string().optional(),
    githubWebhookSecret: z.string().nullable(),
    githubUrl: z
        .url()
        .startsWith("https://", "Only https is supported for GitHub instances")
        .optional(),
    gitProviderId: z.string().optional(),
    name: z.string().min(1),
    /** `official` installs the public Aether Mailer App; `custom` creates one. */
    githubAppMode: z.enum(["official", "custom"]).optional(),
});
export const apiFindGithubBranches = z.object({
    repo: z.string().min(1),
    owner: z.string().min(1),
    githubId: z.string().optional(),
});
export const apiFindOneGithub = z.object({
    githubId: z.string().min(1),
});
export const apiUpdateGithub = z.object({
    githubId: z.string().min(1),
    name: z.string().min(1),
    gitProviderId: z.string().min(1),
    githubAppName: z.string().min(1),
});
