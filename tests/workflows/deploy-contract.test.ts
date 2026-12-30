import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const workflow = (name: string): string => readFileSync(resolve(".github/workflows", name), "utf8");

describe("GitHub Pages deployment contracts", () => {
  it("keeps only content sync and Pages deployment workflows", () => {
    const workflowNames = readdirSync(".github/workflows")
      .filter((name) => name.endsWith(".yml"))
      .sort();

    expect(workflowNames).toEqual(["deploy.yml", "fetch-notion.yml"]);
  });

  it("builds committed static content without fetching Notion", () => {
    const deploy = workflow("deploy.yml");
    const buildJobStart = deploy.indexOf("  build:");
    const deployJobStart = deploy.indexOf("\n  deploy:");
    const buildJob = deployJobStart > buildJobStart ? deploy.slice(buildJobStart, deployJobStart) : "";
    const deployJob = deployJobStart > -1 ? deploy.slice(deployJobStart) : "";
    const resolvePosition = buildJob.indexOf("node scripts/deploy/resolve-pages-path.mjs");
    const buildPosition = buildJob.indexOf("npm run build:no-fetch");
    const uploadPosition = buildJob.indexOf("uses: actions/upload-pages-artifact@v5");
    const configurePosition = deployJob.indexOf("uses: actions/configure-pages@v6");
    const deployPosition = deployJob.indexOf("uses: actions/deploy-pages@v5");

    expect(deploy).toContain('branches: ["main"]');
    expect(deploy).toContain("workflow_dispatch:");
    expect(deploy).not.toMatch(/workflow_run|Fetch Notion content/);
    expect(buildJobStart).toBeGreaterThan(-1);
    expect(deployJobStart).toBeGreaterThan(buildJobStart);
    expect(buildJob).toContain("ref: main");
    expect(buildJob).toContain("name: github-pages");
    expect(buildJob).toContain("deployment: false");
    expect(buildJob).toContain("node-version-file: .nvmrc");
    expect(buildJob).not.toContain("actions/deploy-pages@");
    expect(deploy).toContain("group: pages-production");
    expect(deploy).toContain("cancel-in-progress: true");
    expect(deploy).not.toMatch(/fetch-notion|NOTION_TOKEN|NOTION_DATA_SOURCE_ID/);
    expect(deploy).not.toMatch(
      /validate:content|lint:ci|typecheck|test:unit|validate:export|test:e2e|test:lighthouse|audit:react|audit:prod/,
    );
    expect(resolvePosition).toBeGreaterThan(-1);
    expect(buildPosition).toBeGreaterThan(-1);
    expect(buildPosition).toBeGreaterThan(resolvePosition);
    expect(deploy).not.toContain("node scripts/deploy/publish-ads-txt.mjs");
    expect(uploadPosition).toBeGreaterThan(buildPosition);
    expect(deployJob).toContain("needs: build");
    expect(deployJob).toContain("timeout-minutes: 30");
    expect(deployJob).toContain("name: github-pages");
    expect(deployJob).toContain("contents: read");
    expect(deployJob).toContain("id-token: write");
    expect(deployJob).toContain("pages: write");
    expect(configurePosition).toBeGreaterThan(-1);
    expect(deployPosition).toBeGreaterThan(configurePosition);
  });

  it("passes public build configuration through repository variables", () => {
    for (const name of ["deploy.yml", "fetch-notion.yml"]) {
      const content = workflow(name);
      const buildStart = content.indexOf("- name: Build static export");
      const buildEnd = content.indexOf("- name: Upload verified Pages artifact", buildStart);
      const buildStep = content.slice(buildStart, buildEnd);

      expect(buildStart).toBeGreaterThan(-1);
      expect(buildEnd).toBeGreaterThan(buildStart);
      expect(buildStep).toContain("ADSENSE_ACCOUNT: \${{ vars.ADSENSE_ACCOUNT }}");
      expect(buildStep).toContain("ADSENSE_SLOT_SIDEBAR: \${{ vars.ADSENSE_SLOT_SIDEBAR }}");
      expect(buildStep).toContain("ADSENSE_SLOT_IN_ARTICLE: \${{ vars.ADSENSE_SLOT_IN_ARTICLE }}");
      expect(buildStep).toContain("ADSENSE_SLOT_BOTTOM: \${{ vars.ADSENSE_SLOT_BOTTOM }}");
      expect(buildStep).toContain("GA4_PROPERTY_ID: \${{ vars.GA4_PROPERTY_ID }}");
      expect(buildStep).toContain("SEARCH_CONSOLE_VERIFICATION: \${{ vars.SEARCH_CONSOLE_VERIFICATION }}");
      expect(buildStep).toContain("GISCUS_INFO: \${{ vars.GISCUS_INFO }}");
    }
  });

  it("uses only metadata for Search Console verification", () => {
    const deploy = workflow("deploy.yml");

    expect(deploy).toContain("SEARCH_CONSOLE_VERIFICATION: \${{ vars.SEARCH_CONSOLE_VERIFICATION }}");
    expect(deploy).not.toMatch(/SEARCH_CONSOLE_VERIFICATION_(?:FILE|CONTENT)/u);
  });

  it("fetches Notion once at midnight and noon Korea time", () => {
    const fetchNotion = workflow("fetch-notion.yml");

    expect(fetchNotion).toContain('cron: "0 3,15 * * *"');
    expect(fetchNotion.match(/run: npm run fetch-notion/g)).toHaveLength(1);
    expect(fetchNotion).toContain("name: github-pages");
    expect(fetchNotion).toContain("NOTION_TOKEN: \${{ secrets.NOTION_TOKEN }}");
    expect(fetchNotion).toContain("NOTION_DATA_SOURCE_ID_JOURNAL: \${{ secrets.NOTION_PAGE_ID_JOURNAL }}");
    expect(fetchNotion).toContain("NOTION_DATA_SOURCE_ID_DEVLOG: \${{ secrets.NOTION_PAGE_ID_DEVLOG }}");
    expect(fetchNotion).toContain("NOTION_DATA_SOURCE_ID_PROJECT: \${{ secrets.NOTION_PAGE_ID_PROJECT }}");
    expect(fetchNotion).not.toContain("npm run validate:content");
  });

  it("builds and deploys fetched Notion content directly, without committing it to git", () => {
    const fetchNotion = workflow("fetch-notion.yml");
    const fetchJobStart = fetchNotion.indexOf("  fetch:");
    const deployJobStart = fetchNotion.indexOf("\n  deploy:");
    const fetchJob = deployJobStart > fetchJobStart ? fetchNotion.slice(fetchJobStart, deployJobStart) : "";
    const deployJob = deployJobStart > -1 ? fetchNotion.slice(deployJobStart) : "";
    const fetchPosition = fetchJob.indexOf("run: npm run fetch-notion");
    const buildPosition = fetchJob.indexOf("npm run build:no-fetch");
    const uploadPosition = fetchJob.indexOf("uses: actions/upload-pages-artifact@v5");
    const configurePosition = deployJob.indexOf("uses: actions/configure-pages@v6");
    const deployPosition = deployJob.indexOf("uses: actions/deploy-pages@v5");

    expect(fetchNotion).not.toMatch(/commit-sync|git push|git commit/);
    expect(fetchNotion).toContain("group: pages-production");
    expect(fetchJobStart).toBeGreaterThan(-1);
    expect(deployJobStart).toBeGreaterThan(fetchJobStart);
    expect(fetchJob).toContain("name: github-pages");
    expect(fetchJob).toContain("deployment: false");
    expect(fetchJob).not.toContain("actions/deploy-pages@");
    expect(fetchPosition).toBeGreaterThan(-1);
    expect(buildPosition).toBeGreaterThan(fetchPosition);
    expect(uploadPosition).toBeGreaterThan(buildPosition);
    expect(deployJob).toContain("needs: fetch");
    expect(deployJob).toContain("timeout-minutes: 30");
    expect(deployJob).toContain("name: github-pages");
    expect(deployJob).toContain("contents: read");
    expect(deployJob).toContain("id-token: write");
    expect(deployJob).toContain("pages: write");
    expect(configurePosition).toBeGreaterThan(-1);
    expect(deployPosition).toBeGreaterThan(configurePosition);
  });

  it("uses Node 24-compatible GitHub Actions major versions across workflows", () => {
    for (const name of ["deploy.yml", "fetch-notion.yml"]) {
      const content = workflow(name);

      expect(content).toContain("uses: actions/checkout@v7");
      expect(content).toContain("uses: actions/setup-node@v7");
      expect(content).toContain("uses: actions/configure-pages@v6");
      expect(content).toContain("uses: actions/upload-pages-artifact@v5");
      expect(content).toContain("uses: actions/deploy-pages@v5");
      expect(content).not.toMatch(
        /actions\/(?:checkout@v4|setup-node@v4|configure-pages@v5|upload-pages-artifact@v3|deploy-pages@v4)/,
      );
    }
  });
});
