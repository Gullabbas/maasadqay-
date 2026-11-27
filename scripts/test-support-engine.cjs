const { execSync } = require("child_process");
const path = require("path");

console.log("Starting Maa Sadqay Support Bot Automated Test Suite...");

try {
  const tsScript = path.resolve(__dirname, "test-support-engine.ts");
  execSync(`npx tsx "${tsScript}"`, {
    stdio: "inherit",
    shell: true,
  });
} catch (error) {
  console.error("Test execution failed:", error.message);
  process.exit(1);
}
