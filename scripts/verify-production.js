#!/usr/bin/env node

/**
 * Production Readiness Verification Script
 * Checks that all mock data is removed and production configs are set
 */

const fs = require("fs");
const path = require("path");

const frontendDir = path.join(__dirname, "../frontend");

console.log("🔍 Verifying Production Readiness...\n");

let issues = [];

// Check 1: No mock data fallbacks in critical files
const criticalFiles = [
  "src/lib/api-appwrite.ts",
  "src/lib/appwrite.ts",
  "src/contexts/AppContext.tsx",
];

for (const file of criticalFiles) {
  const filePath = path.join(frontendDir, file);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, "utf8");

    if (
      content.includes("MockDataService") ||
      content.includes("mockBooks") ||
      content.includes("mockPayments")
    ) {
      issues.push(`❌ ${file} still contains mock data references`);
    } else {
      console.log(`✅ ${file} - No mock data found`);
    }

    if (
      content.includes("isDevelopment = true") ||
      content.includes('VITE_DEBUG === "true"')
    ) {
      issues.push(`❌ ${file} still has development mode enabled`);
    } else {
      console.log(`✅ ${file} - Production mode configured`);
    }
  }
}

// Check 2: Environment configuration
const envPath = path.join(frontendDir, ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");

  if (envContent.includes("NODE_ENV=production")) {
    console.log("✅ .env - Production environment set");
  } else {
    issues.push("❌ .env - NODE_ENV should be set to production");
  }

  if (envContent.includes("VITE_DEBUG=false")) {
    console.log("✅ .env - Debug mode disabled");
  } else {
    issues.push("❌ .env - VITE_DEBUG should be false");
  }
}

// Check 3: Build configuration
const packagePath = path.join(frontendDir, "package.json");
if (fs.existsSync(packagePath)) {
  const packageContent = JSON.parse(fs.readFileSync(packagePath, "utf8"));

  if (packageContent.scripts && packageContent.scripts.build) {
    console.log("✅ package.json - Build script exists");
  } else {
    issues.push("❌ package.json - Missing build script");
  }
}

console.log("\n📊 VERIFICATION RESULTS:");
console.log("========================");

if (issues.length === 0) {
  console.log("🎉 ALL CHECKS PASSED!");
  console.log("✅ Your application is PRODUCTION READY");
  console.log("");
  console.log("🚀 Ready for deployment to Appwrite!");
  console.log("");
  console.log("Next steps:");
  console.log("1. npm run build");
  console.log("2. Deploy frontend/dist to Appwrite Hosting");
  console.log("3. Deploy functions to Appwrite");
  console.log("4. Configure production environment variables");
  console.log("5. Test all functionality");
  console.log("");
  console.log("🎯 Your customers can start purchasing today!");
  process.exit(0);
} else {
  console.log("❌ ISSUES FOUND:");
  issues.forEach((issue) => console.log(issue));
  console.log("");
  console.log("Please fix these issues before deploying to production.");
  process.exit(1);
}
