import {
  disconnectDatabase,
  prisma,
  testDatabaseConnection,
} from "../config/prisma.js";

async function main(): Promise<void> {
  try {
    await testDatabaseConnection();

    const [departmentCount, userCount] = await Promise.all([
      prisma.department.count(),
      prisma.user.count(),
    ]);

    console.log("Database connection successful.");
    console.log(
      `Verified tables -> Department count: ${departmentCount}, User count: ${userCount}`
    );
  } catch (error) {
    console.error(
      "Database connectivity test failed:",
      error instanceof Error ? error.message : "Unknown error"
    );
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

void main();
