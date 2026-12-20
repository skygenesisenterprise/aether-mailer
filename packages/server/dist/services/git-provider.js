import { db } from "../db/index.js";
import { gitProvider, member } from "../db/schema/index.js";
import { classifyGitProviderFailure, getGitProviderAdapter, gitProviderAuthorizationMessages, gitProviderLabels, } from "../utils/providers/index.js";
import { TRPCError } from "@trpc/server";
import { and, eq, ne } from "drizzle-orm";
import { syncGithubOfficialConnection } from "./github-device-flow.js";
export const removeGitProvider = async (gitProviderId) => {
    const result = await db
        .delete(gitProvider)
        .where(eq(gitProvider.gitProviderId, gitProviderId))
        .returning();
    return result[0];
};
export const findGitProviderById = async (gitProviderId) => {
    const result = await db.query.gitProvider.findFirst({
        where: eq(gitProvider.gitProviderId, gitProviderId),
    });
    if (!result) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Git Provider not found",
        });
    }
    return result;
};
export const updateGitProvider = async (gitProviderId, input) => {
    return await db
        .update(gitProvider)
        .set({
        ...input,
    })
        .where(eq(gitProvider.gitProviderId, gitProviderId))
        .returning()
        .then((response) => response[0]);
};
// Returns true if the user can edit the git source configuration of an existing
// deploy that is connected to the given provider.
// Owner/admin: always yes.
// Member: only if they own the provider or it's shared with the org.
// Being in accessedGitProviders only grants permission to connect NEW deploys,
// not to modify the git config of an existing deploy owned by someone else.
export const canEditDeployGitSource = async (gitProviderId, session) => {
    const { userId, activeOrganizationId } = session;
    const memberRecord = await db.query.member.findFirst({
        where: and(eq(member.userId, userId), eq(member.organizationId, activeOrganizationId)),
        columns: { role: true },
    });
    if (memberRecord?.role === "owner")
        return true;
    const provider = await db.query.gitProvider.findFirst({
        where: eq(gitProvider.gitProviderId, gitProviderId),
        columns: {
            userId: true,
            sharedWithOrganization: true,
            sharedWithInstance: true,
        },
    });
    if (!provider)
        return false;
    // `Boolean` keeps the result a real boolean: a row read without the sharing
    // columns would otherwise make the expression `undefined`, and a caller that
    // compares with `=== false` would read that as "allowed".
    return Boolean(provider.userId === userId ||
        provider.sharedWithOrganization ||
        provider.sharedWithInstance);
};
export const getAccessibleGitProviderIds = async (session) => {
    const { userId, activeOrganizationId } = session;
    const allOrgProviders = await db.query.gitProvider.findMany({
        where: eq(gitProvider.organizationId, activeOrganizationId),
        columns: {
            gitProviderId: true,
            userId: true,
            sharedWithOrganization: true,
            sharedWithInstance: true,
        },
    });
    // A connection shared with the instance is usable from every organization,
    // so one GitHub install serves them all.
    const instanceProviders = await db.query.gitProvider.findMany({
        where: and(eq(gitProvider.sharedWithInstance, true), ne(gitProvider.organizationId, activeOrganizationId)),
        columns: { gitProviderId: true },
    });
    const memberRecord = await db.query.member.findFirst({
        where: and(eq(member.userId, userId), eq(member.organizationId, activeOrganizationId)),
        columns: { accessedGitProviders: true, role: true },
    });
    if (memberRecord?.role === "owner" || memberRecord?.role === "admin") {
        return new Set([
            ...allOrgProviders.map((p) => p.gitProviderId),
            ...instanceProviders.map((p) => p.gitProviderId),
        ]);
    }
    const assignedSet = new Set(memberRecord?.accessedGitProviders ?? []);
    const result = new Set(instanceProviders.map((p) => p.gitProviderId));
    for (const p of allOrgProviders) {
        if (p.userId === userId ||
            p.sharedWithOrganization ||
            p.sharedWithInstance ||
            assignedSet.has(p.gitProviderId)) {
            result.add(p.gitProviderId);
        }
    }
    return result;
};
/**
 * Authorizes read access to a specific git provider for the current session.
 * Throws if the provider belongs to a different organization (cross-org IDOR)
 * or if the caller is not entitled to it within the active organization.
 *
 * This only proves the caller may *use* the provider (e.g. pick it as a repo
 * source when creating a deploy) - it does NOT mean they may see its raw
 * credentials. Being able to use a shared provider and being able to read its
 * OAuth tokens / client secrets / private keys are different privileges; gate
 * the latter with canViewGitProviderSecrets before returning secret fields.
 */
export const assertGitProviderAccess = async (session, provider) => {
    const accessibleIds = await getAccessibleGitProviderIds(session);
    if (!accessibleIds.has(provider.gitProviderId)) {
        // A provider of another organization is reported as missing unless it is
        // shared with the whole instance.
        throw new TRPCError({
            code: provider.organizationId !== session.activeOrganizationId
                ? "NOT_FOUND"
                : "FORBIDDEN",
            message: provider.organizationId !== session.activeOrganizationId
                ? "Git provider not found"
                : "You don't have access to this git provider",
        });
    }
};
// Being allowed to use a shared provider (assertGitProviderAccess) must not
// imply being allowed to read its raw OAuth tokens / client secrets / private
// keys. Only the provider's owner or an org owner/admin gets those back.
export const canViewGitProviderSecrets = async (session, provider) => {
    if (provider.organizationId !== session.activeOrganizationId)
        return false;
    if (provider.userId === session.userId)
        return true;
    const memberRecord = await db.query.member.findFirst({
        where: and(eq(member.userId, session.userId), eq(member.organizationId, session.activeOrganizationId)),
        columns: { role: true },
    });
    return memberRecord?.role === "owner" || memberRecord?.role === "admin";
};
/**
 * Loads a provider with its credentials.
 *
 * Throws when the provider type has no credential row, which can only happen if
 * a provider was created without going through its own setup flow.
 */
export const loadConnectedGitProvider = async (gitProviderId) => {
    const provider = await db.query.gitProvider.findFirst({
        where: eq(gitProvider.gitProviderId, gitProviderId),
        with: {
            github: true,
            gitlab: true,
            bitbucket: true,
            gitea: true,
            forge: true,
        },
    });
    if (!provider) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Git Provider not found",
        });
    }
    const config = provider.github ??
        provider.gitlab ??
        provider.bitbucket ??
        provider.gitea ??
        provider.forge ??
        null;
    if (!config) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: `This ${provider.providerType} connection has no credentials stored`,
        });
    }
    return {
        gitProvider: provider,
        type: provider.providerType,
        config: config,
    };
};
/** Adapter bound to a stored connection. */
export const getGitProviderAdapterFor = (connected) => getGitProviderAdapter(connected.type);
/**
 * Reports whether a connection is usable for repository based deployments.
 *
 * `connected` is deliberately stricter than "the API answered 200": the probe
 * lists repositories through the adapter, so a connection that authenticates but
 * cannot see any repository (a GitHub App installed on the wrong account, a
 * revoked token) is reported with the status that matches the fix.
 */
export const getGitProviderHealth = async (gitProviderId) => {
    const checkedAt = new Date().toISOString();
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    const capabilities = adapter.getCapabilities();
    if (!adapter.hasRequirements(connected.config)) {
        return {
            status: "needsAuthorization",
            checkedAt,
            latencyMs: null,
            message: `This ${connected.type} connection has no credentials yet`,
            remediation: gitProviderAuthorizationMessages[connected.type],
            capabilities,
        };
    }
    const startedAt = Date.now();
    try {
        const { repositoryCount } = await adapter.testConnection(connected.config);
        const latencyMs = Date.now() - startedAt;
        let identity = null;
        try {
            // The identity is a nice-to-have: a provider that lists repositories
            // but not `/user` is still usable, so a failure here must not flip the
            // status to broken.
            identity = await adapter.getIdentity(connected.config);
        }
        catch {
            identity = null;
        }
        // Backfill the linked account label of a connection created before it
        // was stored. Best effort: the check result does not depend on it.
        const githubConfig = connected.config;
        if (connected.type === "github" &&
            githubConfig.githubAppMode === "official" &&
            (!githubConfig.githubOfficialAccountName ||
                !githubConfig.githubOfficialAccountType)) {
            await syncGithubOfficialConnection(connected.config).catch(() => undefined);
        }
        return {
            status: "connected",
            checkedAt,
            latencyMs,
            message: null,
            remediation: null,
            repositoryCount,
            identity,
            capabilities,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "The provider is unreachable";
        return {
            status: classifyGitProviderFailure(message),
            checkedAt,
            latencyMs: null,
            message,
            // Both remaining failures are fixed by reconnecting; the provider host
            // itself is either refusing the credentials or not answering.
            remediation: gitProviderAuthorizationMessages[connected.type],
            capabilities,
        };
    }
};
/** Repositories the connection can deploy from. */
export const listGitProviderRepositories = async (gitProviderId, options) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    return adapter.getRepositories(connected.config, options);
};
/** Server-side repository search, when the provider supports it. */
export const searchGitProviderRepositories = async (gitProviderId, query, options) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    if (!adapter.searchRepositories) {
        // Falling back to filtering the full list keeps the selector usable on
        // providers without a search endpoint.
        const repositories = await adapter.getRepositories(connected.config, options);
        const needle = query.toLowerCase();
        return repositories.filter((repository) => repository.fullName.toLowerCase().includes(needle) ||
            repository.name.toLowerCase().includes(needle));
    }
    return adapter.searchRepositories(connected.config, query, options);
};
/** Branches of a repository, in the normalized shape. */
export const listGitProviderBranches = async (gitProviderId, repository) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    return adapter.getBranches(connected.config, repository);
};
/**
 * Tags of a repository, in the normalized shape.
 *
 * A provider that cannot list tags reports an empty list instead of an error:
 * the ref selector then shows branches only, which is the behaviour that
 * existed before tags were part of the contract.
 */
export const listGitProviderTags = async (gitProviderId, repository) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    if (!adapter.getTags)
        return [];
    return adapter.getTags(connected.config, repository);
};
/** Identity the connection acts as. */
export const getGitProviderIdentity = async (gitProviderId) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    return adapter.getIdentity(connected.config);
};
/**
 * Resolves a ref (branch, tag or short sha) to a commit.
 *
 * Returns `null` when the provider cannot answer or does not know the ref, so a
 * caller can decide between "not found" and "not supported".
 */
export const getGitProviderCommit = async (gitProviderId, repository, ref) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    if (!adapter.getCommit)
        return null;
    return adapter.getCommit(connected.config, repository, ref);
};
/** Whether the connection may read / write a repository. */
export const getGitProviderRepositoryPermissions = async (gitProviderId, repository) => {
    const connected = await loadConnectedGitProvider(gitProviderId);
    const adapter = getGitProviderAdapterFor(connected);
    assertGitProviderAuthorized(connected, adapter);
    if (!adapter.getRepositoryPermissions)
        return null;
    return adapter.getRepositoryPermissions(connected.config, repository);
};
const assertGitProviderAuthorized = (connected, adapter) => {
    if (!adapter.hasRequirements(connected.config)) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: `${gitProviderLabels[connected.type]} is not authorized yet. ${gitProviderAuthorizationMessages[connected.type]}`,
        });
    }
};
