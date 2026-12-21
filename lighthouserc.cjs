module.exports = {
  ci: {
    collect: {
      startServerCommand: "npm run start -- -p 3181",
      startServerReadyPattern: "Ready in|Local:",
      url: ["http://localhost:3181/"],
      numberOfRuns: 3,
    },
    assert: {
      assertions: {
        "categories:accessibility": ["error", { minScore: 1 }],
        "categories:performance": ["warn", { minScore: 0.85 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
