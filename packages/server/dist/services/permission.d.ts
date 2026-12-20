import { statements } from "../lib/access-control.js";
type Statements = typeof statements;
type Resource = keyof Statements;
type Action<R extends Resource> = Statements[R][number];
type Permissions = {
    [R in Resource]?: Action<R>[];
};
export type PermissionCtx = {
    user: {
        id: string;
    };
    session: {
        activeOrganizationId: string;
    };
};
export type ResolvedPermissions = {
    [R in Resource]: {
        [A in Statements[R][number]]: boolean;
    };
};
export declare const checkPermission: (ctx: PermissionCtx, permissions: Permissions) => Promise<void>;
export declare const hasPermission: (ctx: PermissionCtx, permissions: Permissions) => Promise<boolean>;
export declare const resolvePermissions: (ctx: PermissionCtx) => Promise<ResolvedPermissions>;
export declare const checkProjectAccess: (ctx: PermissionCtx, action: "create" | "delete", projectId?: string) => Promise<void>;
export declare const checkServicePermissionAndAccess: (ctx: PermissionCtx, serviceId: string, permissions: Permissions) => Promise<void>;
/**
 * For `create`, `projectOrServiceId` is a **project id**: the caller is about
 * to create a service, so there is no service row to resolve yet. For
 * `read`/`delete` it is a service id and project inheritance applies.
 */
export declare const checkServiceAccess: (ctx: PermissionCtx, projectOrServiceId: string, action?: "create" | "read" | "delete") => Promise<void>;
export declare const checkEnvironmentAccess: (ctx: PermissionCtx, environmentId: string, action?: "read" | "create" | "delete") => Promise<void>;
export declare const checkEnvironmentCreationPermission: (ctx: PermissionCtx, projectId: string) => Promise<void>;
export declare const checkEnvironmentDeletionPermission: (ctx: PermissionCtx, projectId: string) => Promise<void>;
export declare const addNewProject: (ctx: PermissionCtx, projectId: string) => Promise<void>;
export declare const addNewEnvironment: (ctx: PermissionCtx, environmentId: string) => Promise<void>;
export declare const addNewService: (ctx: PermissionCtx, serviceId: string) => Promise<void>;
export declare const findMemberByUserId: (userId: string, organizationId: string) => Promise<{
    accessedEnvironments: string[];
    accessedGitProviders: string[];
    accessedProjects: string[];
    accessedServers: string[];
    accessedServices: string[];
    canAccessToAPI: boolean;
    canAccessToDocker: boolean;
    canAccessToGitProviders: boolean;
    canAccessToSSHKeys: boolean;
    canAccessToTraefikFiles: boolean;
    canCreateEnvironments: boolean;
    canCreateProjects: boolean;
    canCreateServices: boolean;
    canDeleteEnvironments: boolean;
    canDeleteProjects: boolean;
    canDeleteServices: boolean;
    createdAt: Date;
    id: string;
    isDefault: boolean;
    organizationId: string;
    role: "admin" | "member" | "owner" | (string & {});
    teamId: string | null;
    user: {
        allowImpersonation: boolean;
        banExpires: Date | null;
        banReason: string | null;
        banned: boolean | null;
        bookmarkedTemplates: string[] | null;
        createdAt: Date | null;
        createdAt2: string;
        email: string;
        emailVerified: boolean;
        enablePaidFeatures: boolean;
        expirationDate: string;
        firstName: string;
        id: string;
        image: string | null;
        isEnterpriseCloud: boolean;
        isRegistered: boolean;
        lastName: string;
        onboardingCompletedAt: Date | null;
        role: string;
        sendInvoiceNotifications: boolean;
        serversQuantity: number;
        stripeCustomerId: string | null;
        stripeSubscriptionId: string | null;
        trustedOrigins: string[] | null;
        twoFactorEnabled: boolean | null;
        twoFactorMethod: string | null;
        updatedAt: Date;
    };
    userId: string;
}>;
export {};
