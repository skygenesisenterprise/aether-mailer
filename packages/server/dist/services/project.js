import { db } from "../db/index.js";
import { applications, gameServers, libsql, mariadb, mongo, mysql, postgres, projects, redis, } from "../db/schema/index.js";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { createProductionEnvironment } from "./environment.js";
import { assertProjectQuotaWithinUsage, hasResourceLimitChange, parseQuotaValue, } from "./project-quota.js";
export const createProject = async (input, organizationId) => {
    const newProject = await db
        .insert(projects)
        .values({
        ...input,
        organizationId: organizationId,
    })
        .returning()
        .then((value) => value[0]);
    if (!newProject) {
        throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Error creating the project",
        });
    }
    // Automatically create a production environment
    const newEnvironment = await createProductionEnvironment(newProject.projectId);
    return {
        project: newProject,
        environment: newEnvironment,
    };
};
export const serviceColumns = {
    name: true,
    description: true,
    appName: true,
    createdAt: true,
    serverId: true,
    applicationStatus: true,
};
export const findProjectById = async (projectId) => {
    const project = await db.query.projects.findFirst({
        where: eq(projects.projectId, projectId),
        with: {
            environments: {
                with: {
                    applications: {
                        columns: {
                            ...serviceColumns,
                            applicationId: true,
                            icon: true,
                        },
                        with: { server: { columns: { name: true } } },
                    },
                    compose: {
                        columns: {
                            ...serviceColumns,
                            composeId: true,
                            composeStatus: true,
                        },
                        with: { server: { columns: { name: true } } },
                    },
                    libsql: {
                        columns: { ...serviceColumns, libsqlId: true },
                        with: { server: { columns: { name: true } } },
                    },
                    gameServers: {
                        columns: {
                            ...serviceColumns,
                            gameServerId: true,
                            gameServerStatus: true,
                            gameType: true,
                            variant: true,
                        },
                        with: { server: { columns: { name: true } } },
                    },
                    mariadb: {
                        columns: { ...serviceColumns, mariadbId: true },
                        with: { server: { columns: { name: true } } },
                    },
                    mongo: {
                        columns: { ...serviceColumns, mongoId: true },
                        with: { server: { columns: { name: true } } },
                    },
                    mysql: {
                        columns: { ...serviceColumns, mysqlId: true },
                        with: { server: { columns: { name: true } } },
                    },
                    postgres: {
                        columns: { ...serviceColumns, postgresId: true },
                        with: { server: { columns: { name: true } } },
                    },
                    redis: {
                        columns: { ...serviceColumns, redisId: true },
                        with: { server: { columns: { name: true } } },
                    },
                },
            },
            projectTags: {
                with: {
                    tag: true,
                },
            },
        },
    });
    if (!project) {
        throw new TRPCError({
            code: "NOT_FOUND",
            message: "Project not found",
        });
    }
    return project;
};
export const deleteProject = async (projectId) => {
    const project = await db
        .delete(projects)
        .where(eq(projects.projectId, projectId))
        .returning()
        .then((value) => value[0]);
    return project;
};
export const updateProjectById = async (projectId, projectData) => {
    if (hasResourceLimitChange(projectData)) {
        const current = await db.query.projects.findFirst({
            columns: {
                projectId: true,
                cpuLimit: true,
                cpuReservation: true,
                memoryLimit: true,
                memoryReservation: true,
            },
            where: eq(projects.projectId, projectId),
        });
        if (!current) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Project not found",
            });
        }
        const quota = {
            cpuLimit: projectData.cpuLimit !== undefined
                ? projectData.cpuLimit
                : current.cpuLimit,
            cpuReservation: projectData.cpuReservation !== undefined
                ? projectData.cpuReservation
                : current.cpuReservation,
            memoryLimit: projectData.memoryLimit !== undefined
                ? projectData.memoryLimit
                : current.memoryLimit,
            memoryReservation: projectData.memoryReservation !== undefined
                ? projectData.memoryReservation
                : current.memoryReservation,
        };
        // A reservation larger than its limit is rejected before any write: Docker
        // would otherwise receive an incoherent resource specification.
        for (const [reservation, limit, label] of [
            ["cpuReservation", "cpuLimit", "CPU"],
            ["memoryReservation", "memoryLimit", "memory"],
        ]) {
            if (quota[reservation] !== null &&
                quota[limit] !== null &&
                parseQuotaValue(quota[reservation]) > parseQuotaValue(quota[limit])) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: `The project ${label} reservation cannot be greater than its ${label} limit.`,
                });
            }
        }
        await assertProjectQuotaWithinUsage({ projectId, quota });
    }
    const result = await db
        .update(projects)
        .set({
        ...projectData,
    })
        .where(eq(projects.projectId, projectId))
        .returning()
        .then((res) => res[0]);
    return result;
};
export const validUniqueServerAppName = async (appName) => {
    const query = await db.query.environments.findMany({
        columns: { environmentId: true },
        with: {
            applications: {
                where: eq(applications.appName, appName),
                columns: {
                    appName: true,
                },
            },
            libsql: {
                where: eq(libsql.appName, appName),
                columns: {
                    appName: true,
                },
            },
            gameServers: {
                where: eq(gameServers.appName, appName),
                columns: {
                    appName: true,
                },
            },
            mariadb: {
                where: eq(mariadb.appName, appName),
                columns: {
                    appName: true,
                },
            },
            mongo: {
                where: eq(mongo.appName, appName),
                columns: {
                    appName: true,
                },
            },
            mysql: {
                where: eq(mysql.appName, appName),
                columns: {
                    appName: true,
                },
            },
            postgres: {
                where: eq(postgres.appName, appName),
                columns: {
                    appName: true,
                },
            },
            redis: {
                where: eq(redis.appName, appName),
                columns: {
                    appName: true,
                },
            },
        },
    });
    // Filter out items with non-empty fields
    const nonEmptyProjects = query.filter((project) => project.applications.length > 0 ||
        project.libsql.length > 0 ||
        project.gameServers.length > 0 ||
        project.mariadb.length > 0 ||
        project.mongo.length > 0 ||
        project.mysql.length > 0 ||
        project.postgres.length > 0 ||
        project.redis.length > 0);
    return nonEmptyProjects.length === 0;
};
