import { join } from "node:path";
import { paths } from "../constants/index.js";
import { TRPCError } from "@trpc/server";
import { quote } from "shell-quote";
import { execAsync, execAsyncRemote } from "../utils/process/execAsync.js";
import { cloneBitbucketRepository } from "../utils/providers/bitbucket.js";
import { cloneGitRepository } from "../utils/providers/git.js";
import { cloneGiteaRepository } from "../utils/providers/gitea.js";
import { cloneGithubRepository } from "../utils/providers/github.js";
import { cloneGitlabRepository } from "../utils/providers/gitlab.js";
import { findApplicationById } from "./application.js";
import { findComposeById } from "./compose.js";
/**
 * Ensure patch repo exists and is up-to-date
 * Returns path to the repo
 */
export const ensurePatchRepo = async ({ type, id, }) => {
    let serverId = null;
    if (type === "application") {
        const application = await findApplicationById(id);
        serverId = application.buildServerId || application.serverId;
    }
    else {
        const compose = await findComposeById(id);
        serverId = compose.serverId;
    }
    const application = type === "application"
        ? await findApplicationById(id)
        : await findComposeById(id);
    const { PATCH_REPOS_PATH } = paths(!!serverId);
    const repoPath = join(PATCH_REPOS_PATH, type, application.appName);
    const applicationEntity = {
        ...application,
        type,
        serverId: serverId,
        outputPathOverride: repoPath,
    };
    let command = "set -e;";
    if (application.sourceType === "github") {
        command += await cloneGithubRepository(applicationEntity);
    }
    else if (application.sourceType === "gitlab") {
        command += await cloneGitlabRepository(applicationEntity);
    }
    else if (application.sourceType === "gitea") {
        command += await cloneGiteaRepository(applicationEntity);
    }
    else if (application.sourceType === "bitbucket") {
        command += await cloneBitbucketRepository(applicationEntity);
    }
    else if (application.sourceType === "git") {
        command += await cloneGitRepository(applicationEntity);
    }
    if (serverId) {
        await execAsyncRemote(serverId, command);
    }
    else {
        await execAsync(command);
    }
    return repoPath;
};
/**
 * Read directory tree of the patch repo
 */
export const readPatchRepoDirectory = async (repoPath, serverId) => {
    // Use git ls-tree to get tracked files only
    const command = `cd ${quote([repoPath])} && git ls-tree -r --name-only HEAD`;
    let stdout;
    try {
        if (serverId) {
            const result = await execAsyncRemote(serverId, command);
            stdout = result.stdout;
        }
        else {
            const result = await execAsync(command);
            stdout = result.stdout;
        }
    }
    catch (error) {
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: `Failed to read repository: ${error}`,
        });
    }
    const files = stdout.trim().split("\n").filter(Boolean);
    // Build tree structure
    const root = [];
    const dirMap = new Map();
    for (const filePath of files) {
        const parts = filePath.split("/");
        let currentPath = "";
        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            if (!part)
                continue;
            const isFile = i === parts.length - 1;
            const parentPath = currentPath;
            currentPath = currentPath ? `${currentPath}/${part}` : part;
            if (!dirMap.has(currentPath)) {
                const entry = {
                    name: part,
                    path: currentPath,
                    type: isFile ? "file" : "directory",
                    children: isFile ? undefined : [],
                };
                dirMap.set(currentPath, entry);
                if (parentPath) {
                    const parent = dirMap.get(parentPath);
                    parent?.children?.push(entry);
                }
                else {
                    root.push(entry);
                }
            }
        }
    }
    return root;
};
export const readPatchRepoFile = async (id, type, filePath) => {
    let serverId = null;
    if (type === "application") {
        const application = await findApplicationById(id);
        serverId = application.buildServerId || application.serverId;
    }
    else {
        const compose = await findComposeById(id);
        serverId = compose.serverId;
    }
    const { PATCH_REPOS_PATH } = paths(!!serverId);
    const application = type === "application"
        ? await findApplicationById(id)
        : await findComposeById(id);
    const repoPath = join(PATCH_REPOS_PATH, type, application.appName);
    const fullPath = join(repoPath, filePath);
    const command = `cat ${quote([fullPath])}`;
    if (serverId) {
        const result = await execAsyncRemote(serverId, command);
        return result.stdout;
    }
    const result = await execAsync(command);
    return result.stdout;
};
/**
 * Clean all patch repos
 */
export const cleanPatchRepos = async (serverId) => {
    const { PATCH_REPOS_PATH } = paths(!!serverId);
    const command = `rm -rf "${PATCH_REPOS_PATH}"/* 2>/dev/null || true`;
    if (serverId) {
        await execAsyncRemote(serverId, command);
    }
    else {
        await execAsync(command);
    }
};
