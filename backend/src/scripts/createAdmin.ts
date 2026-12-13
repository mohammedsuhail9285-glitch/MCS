import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, Role } from "@prisma/client";
import { z } from "zod";

const prisma = new PrismaClient();

const schema = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(10, "Admin password must be at least 10 characters")
    .regex(/[A-Za-z]/, "Include a letter")
    .regex(/[0-9]/, "Include a number"),
  name: z.string().min(2).default("Store Administrator"),
});

async function main() {
  const email = process.env.ADMIN_EMAIL || process.argv[2];
  const password = process.env.ADMIN_PASSWORD || process.argv[3];
  const name = process.env.ADMIN_NAME || process.argv[4] || "Store Administrator";

  if (!email || !password) {
    console.error(
      "Usage: ADMIN_EMAIL=you@shop.example ADMIN_PASSWORD='strong-password' npm run admin:create\n" +
        "   or: npm run admin:create -- you@shop.example 'strong-password' 'Your Name'",
    );
    process.exit(1);
  }

  const parsed = schema.safeParse({ email, password, name });
  if (!parsed.success) {
    console.error(parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const existing = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });

  const user = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: {
          role: Role.ADMIN,
          passwordHash,
          name: parsed.data.name,
          isActive: true,
          emailVerified: true,
        },
      })
    : await prisma.user.create({
        data: {
          email: parsed.data.email.toLowerCase(),
          passwordHash,
          name: parsed.data.name,
          role: Role.ADMIN,
          isActive: true,
          emailVerified: true,
        },
      });

  console.log(`Administrator ready: ${user.email} (${user.id})`);
  console.log("Store this password securely and rotate it if it is ever exposed.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
