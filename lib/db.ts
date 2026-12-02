import { PrismaClient } from "@prisma/client";
import { runtimeDbUrl } from "./db-url";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db = globalForPrisma.prisma ?? new PrismaClient({ datasourceUrl: runtimeDbUrl() });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
