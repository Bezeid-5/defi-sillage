import { PrismaClient } from "@prisma/client";

// Un seul client Prisma par processus : en développement, le rechargement
// à chaud réévalue les modules, on garde donc l'instance sur globalThis.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
