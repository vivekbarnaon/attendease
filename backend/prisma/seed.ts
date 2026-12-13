import "dotenv/config";
import { z } from "zod";
import { disconnectDatabase, prisma } from "../src/config/prisma.js";
import { hashPassword } from "../src/utils/crypto.js";

const seedEnvSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2, "ADMIN_NAME is required in backend/.env"),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .email("Valid ADMIN_EMAIL is required in backend/.env")
    .transform((val) => val.toLowerCase()),
  ADMIN_PASSWORD: z
    .string()
    .min(8, "ADMIN_PASSWORD must be at least 8 characters in backend/.env"),
});

async function seedInitialAdmin(): Promise<void> {
  const parsed = seedEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error(
      "Admin seed configuration invalid:",
      parsed.error.flatten().fieldErrors
    );
    process.exitCode = 1;
    return;
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = parsed.data;

  const existingAdmin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    select: { id: true, email: true },
  });

  if (existingAdmin) {
    console.log(
      "Initial Admin account already exists. Skipping duplicate creation."
    );
    return;
  }

  const existingEmail = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
    select: { id: true },
  });

  if (existingEmail) {
    console.error(
      "Cannot seed initial Admin: a non-Admin account already uses ADMIN_EMAIL."
    );
    process.exitCode = 1;
    return;
  }

  const hashedPassword = await hashPassword(ADMIN_PASSWORD);

  await prisma.user.create({
    data: {
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "ADMIN",
      designation: "System Administrator",
      isActive: true,
      isEmailVerified: true,
      mustChangePassword: false,
    },
  });

  console.log("Initial Admin account seeded successfully.");
}

seedInitialAdmin()
  .catch((error) => {
    console.error(
      "Admin seed failed:",
      error instanceof Error ? error.message : "Unknown error"
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
