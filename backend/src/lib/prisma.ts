import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { env } from "../config/env.js";

function buildConnectionString(rawUrl: string): string {
  const url = new URL(rawUrl);

  if (
    env.NODE_ENV === "production" &&
    url.searchParams.get("sslmode") === "require" &&
    !url.searchParams.has("uselibpqcompat")
  ) {
    url.searchParams.set("uselibpqcompat", "true");
  }

  return url.toString();
}

const adapter = new PrismaPg({
  connectionString: buildConnectionString(env.DATABASE_URL),
});

export const prisma = new PrismaClient({ adapter });
