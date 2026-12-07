// autobyteus-77 API/E2E, cases API-08 (Lead Radar 1.0.1, AC-002) and API-09 (Proofline 0.2.2, AC-003, AC-004, QR-001) on the WEB surface:
// a scratch AutoByteus 1.5.15-beta.14 node (the released server image), the beta.14 web frontend served by `nuxt dev`, and a headless Chromium,
// which is how a remote-access browser reaches an application. Ticket-owned automation, not product code. Nothing here touches ~/.autobyteus,
// port 8000/8001, a running AutoByteus, a real key or a person's login: the keys are fakes, the model service and Tavily are stand-ins.
//
// The two built release files are installed on a fresh node (the folder they unpack to is imported, as Lead Radar's own harness does). Lead Radar's own
// scripted model and Tavily stand-in (tests/e2e/support) and Proofline's Token Factory stand-in are the only substitutes; the node has NO Codex login
// (DEC-010: the slot is moved to the node's native runtime). Opened tabs go to a stub page: nothing reaches the sites of the links.
//
// Run (from the Lead Radar worktree, as vite-node resolves its harness):  env -i … vite-node <this file>   — see the command in the evidence header.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";

const LR_SUPPORT = "/home/autobyteus/workspace/.codex/worktrees/lead-radar-sdk-links/tests/e2e/support";
const need = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}.`);
  return value;
};
const SERVER_DIR = need("A77_SERVER_DIR"); // <beta.14 squashfs-root>/resources/server
const WEB_DIR = need("A77_WEB_DIR"); // <scratch>/autobyteus-web at tag v1.5.15-beta.14
const LR_FILE = need("A77_LEAD_RADAR_FILE"); // the built lead-radar-1.0.1.tar.gz
const PL_FILE = need("A77_PROOFLINE_FILE"); // the built proofline-0.2.2.tar.gz
const STAND_IN = need("A77_PROOFLINE_STAND_IN"); // token-factory-stand-in.mjs
const PRELOAD = need("A77_PROOFLINE_PRELOAD"); // redirect-preload.mjs
const PMC_PRELOAD = path.join(path.dirname(new URL(import.meta.url).pathname), "api-77-pmc-preload.mjs"); // the full-text lookups go to the stand-in below
const OUT = need("A77_OUT"); // output folder (screenshots, observations)
const STAGE = process.env.A77_STAGE ?? "all"; // explore | all
const FAKE_PROOFLINE_KEY = "test-key-not-real";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async <T>(label: string, probe: () => Promise<T | null | undefined | false> | T | null | undefined | false, timeoutMs = 60_000, everyMs = 150): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last = "";
  while (Date.now() < deadline) {
    try {
      const value = await probe();
      if (value) return value as T;
    } catch (error) {
      last = String((error as Error).message).slice(0, 160);
    }
    await sleep(everyMs);
  }
  throw new Error(`Timed out waiting for ${label}${last ? `: ${last}` : ""}`);
};

const results: Record<string, { result: "Pass" | "Fail"; detail: string }> = {};
const observations: Record<string, unknown> = {};
const check = (id: string, condition: boolean, detail: string): void => {
  results[id] = { result: condition ? "Pass" : "Fail", detail };
  console.log(`${condition ? "PASS" : "FAIL"} ${id}: ${detail}`);
};
const observe = (id: string, value: unknown): void => {
  observations[id] = value;
  console.log(`OBS  ${id}: ${JSON.stringify(value).slice(0, 400)}`);
};

const main = async (): Promise<void> => {
  fs.mkdirSync(OUT, { recursive: true });
  const { startStudioNode, TAVILY_REDIRECT } = (await import(`${LR_SUPPORT}/studio-node.js`)) as Json;
  const { startScriptedModel, scriptedModelIdentifier } = (await import(`${LR_SUPPORT}/scripted-model.js`)) as Json;
  const { startTavilyStub, answerFromCorpus } = (await import(`${LR_SUPPORT}/tavily-stub.js`)) as Json;
  const { ALL_POSTS, POSTS } = (await import(`${LR_SUPPORT}/corpus.js`)) as Json;
  const { callTool, closing, playSteps, PROFILE_WITH_SITE, SLOT_KEY, reserveLoopbackPort } = (await import(`${LR_SUPPORT}/harness.js`).then(async (h) => ({ ...h, ...(await import(`${LR_SUPPORT}/studio-web.js`)) }))) as Json;

  const workdir = fs.realpathSync(fs.mkdtempSync(path.join("/tmp/a77", "w-")));
  const spawned: ChildProcess[] = [];
  let node: Json; let model: Json; let tavily: Json; let browser: Json; let web: { child: ChildProcess } | null = null; let activePage: Json = null; let pmcStandInServer: http.Server | null = null;
  const shot = async (page: Json, name: string): Promise<void> => page.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => undefined);
  try {
    // ---- stand-ins ----
    model = await startScriptedModel(() => ({ kind: "text", text: "No script is set." }));
    tavily = await startTavilyStub(ALL_POSTS);
    const standInPort = await reserveLoopbackPort();
    const standIn = spawn(process.execPath, [STAND_IN, `--port=${standInPort}`, `--records=${path.join(OUT, "proofline-stand-in-records.jsonl")}`, `--key=${FAKE_PROOFLINE_KEY}`], { stdio: "ignore" });
    spawned.push(standIn);
    await waitFor("the Proofline stand-in", async () => fetch(`http://127.0.0.1:${standInPort}/health`).then((r) => r.ok).catch(() => false), 20_000);

    // ---- the node (released server image), the web frontend, the browser ----
    const webPort = await reserveLoopbackPort();
    // The full-text stand-in (ids PMC9 + 8 digits: the page accepts PMC + at most 9 digits): Europe PMC's search and fullTextXML for any PMID, and an empty NCBI elink (see api-77-pmc-preload.mjs for why).
    const pmcPort = await reserveLoopbackPort();
    const pmcStandIn = http.createServer((req, res) => {
      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (url.pathname.startsWith("/eutils/elink.fcgi")) { res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ linksets: [] })); return; }
      if (url.pathname === "/europepmc/search") {
        const pmid = /EXT_ID:(\d+)/.exec(url.searchParams.get("query") ?? "")?.[1] ?? "0";
        res.setHeader("content-type", "application/json"); res.end(JSON.stringify({ resultList: { result: [{ pmcid: `PMC9${pmid.slice(-8).padStart(8, "0")}` }] } })); return;
      }
      const paper = /^\/europepmc\/(PMC9\d{8})\/fullTextXML$/.exec(url.pathname);
      if (paper) {
        const para = (n: number): string => `<p>Passage ${n} of the stand-in paper ${paper[1]}: the open-access text is written by the test, so that the page has a full paper to list. KRAS is discussed here with pancreatic cancer so that the passages are about the dossier. This sentence only fills the passage to a usual length of text. Another sentence follows to reach a usual length. And one more.</p>`;
        res.setHeader("content-type", "application/xml");
        res.end(`<?xml version="1.0"?><article><front><article-meta><title-group><article-title>Stand-in open-access paper ${paper[1]}</article-title></title-group><permissions><license license-type="open-access" xlink:href="https://creativecommons.org/licenses/by/4.0/"/></permissions></article-meta></front><body><sec><title>Results</title>${[1, 2, 3, 4, 5, 6, 7, 8].map(para).join("")}</sec></body></article>`);
        return;
      }
      res.statusCode = 404; res.end("not found");
    });
    pmcStandInServer = pmcStandIn;
    await new Promise<void>((resolve) => pmcStandIn.listen(pmcPort, "127.0.0.1", () => resolve()));
    const webOrigin = `http://127.0.0.1:${webPort}`;
    const codexHome = path.join(workdir, "codex-home-empty"); // no login at all (DEC-010)
    fs.mkdirSync(codexHome);
    node = await startStudioNode({
      serverDir: SERVER_DIR, dataDir: path.join(workdir, "node-data"), codexHome, modelOrigin: model.origin, tavilyUrl: tavily.url, allowedOrigin: webOrigin,
      environment: { NODE_OPTIONS: `--import ${TAVILY_REDIRECT} --import ${PRELOAD} --import ${PMC_PRELOAD}`, PROOFLINE_STAND_IN_URL: `http://127.0.0.1:${standInPort}/v1`, A77_PMC_STAND_IN_URL: `http://127.0.0.1:${pmcPort}` },
    });
    observe("node", { version: "1.5.15-beta.14 server image", baseUrl: node.baseUrl.replace(/:\d+$/, ":<port>") });

    const webLog: string[] = [];
    const frontend = spawn("corepack", ["pnpm", "dev", "--host", "127.0.0.1", "--port", String(webPort)], {
      cwd: WEB_DIR, detached: true, stdio: "pipe",
      env: { ...process.env, NODE_ENV: "development", BACKEND_NODE_BASE_URL: node.baseUrl, AUTOBYTEUS_DEVELOPMENT_OWNER_CREDENTIAL: node.credential, AUTOBYTEUS_DEVELOPMENT_FRONTEND_URL: webOrigin },
    });
    frontend.stdout?.on("data", (d) => webLog.push(String(d)));
    frontend.stderr?.on("data", (d) => webLog.push(String(d)));
    web = { child: frontend };
    await waitFor("the web frontend", async () => {
      if (frontend.exitCode !== null) throw new Error(`the web frontend exited ${frontend.exitCode}: ${webLog.join("").slice(-800)}`);
      return fetch(`${webOrigin}/applications`).then((r) => r.ok).catch(() => false);
    }, 300_000, 500);

    const requireFromWeb = createRequire(path.join(WEB_DIR, "package.json"));
    const { chromium } = requireFromWeb("playwright-core") as Json;
    browser = await chromium.launch({ headless: true, executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-US", timezoneId: "UTC" });
    await context.setExtraHTTPHeaders({ authorization: `Bearer ${node.credential}` });
    const LOOPBACK = /^(?:https?|wss?):\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\//;
    const stubbedNavigations: string[] = [];
    await context.route((url: URL) => !LOOPBACK.test(url.href), (route: Json) => {
      const request = route.request();
      if (request.isNavigationRequest()) {
        stubbedNavigations.push(request.url());
        return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>link target stub</title><p>stub</p>" });
      }
      const headers = { ...request.headers() };
      delete headers.authorization; // the node's credential never leaves loopback
      return route.fallback({ headers });
    });
    await context.addInitScript(() => {
      try { localStorage.setItem("autobyteus.localization.preference-mode", "en"); } catch { /* a sandboxed frame has no storage */ }
      if (window !== window.top) return;
      const open = window.open;
      (window as Json).__opens = [];
      window.open = function (...args: Json[]) {
        const before = navigator.userActivation.isActive;
        const opened = open.apply(this, args as Json);
        (window as Json).__opens.push({ url: String(args[0]), target: args[1] ?? null, features: args[2] ?? null, before });
        return opened;
      } as typeof window.open;
    });
    const openedTabs: Json[] = [];
    context.on("page", (tab: Json) => openedTabs.push(tab));
    const page = await context.newPage();
    activePage = page;
    openedTabs.splice(0); // the first page is the host's own window
    const consoleLines: string[] = [];
    const browserErrors: string[] = [];
    page.on("console", (message: Json) => { consoleLines.push(message.text()); if (message.type() === "error") browserErrors.push(message.text()); });
    page.on("pageerror", (error: Error) => browserErrors.push(`pageerror: ${error.message}`));

    // ---- the node: install both built files, configure both apps ----
    const importFile = async (file: string, localId: string): Promise<string> => {
      const into = path.join(workdir, `unpacked-${localId}`);
      fs.mkdirSync(into);
      execFileSync("tar", ["-xzf", file, "-C", into]);
      const imported = await node.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`, { input: { sourceKind: "LOCAL_PATH", source: into } });
      if (imported.errors?.length) throw new Error(`Import of ${localId} failed: ${JSON.stringify(imported.errors).slice(0, 300)}`);
      const apps = await node.graphql(`{ listApplications { id localApplicationId name } }`);
      const found = (apps.data.listApplications as Json[]).find((app) => app.localApplicationId === localId);
      if (!found) throw new Error(`${localId} was not listed after the import.`);
      return found.id as string;
    };
    await node.graphql(`mutation { setApplicationsEnabled(enabled: true) { __typename } }`);
    const leadRadarId = await importFile(LR_FILE, "lead-radar");
    const prooflineId = await importFile(PL_FILE, "proofline");
    observe("installed", { leadRadar: leadRadarId, proofline: prooflineId });

    const catalog = await node.graphql(`mutation { reloadProviderModelCatalog(providerId: "LMSTUDIO", runtimeKind: "autobyteus") { llmModels { modelIdentifier } } }`);
    const modelIdentifier = scriptedModelIdentifier(model.origin);
    check("setup.model-in-catalog", !!(catalog.data?.reloadProviderModelCatalog?.llmModels as Json[] | undefined)?.some((entry) => entry.modelIdentifier === modelIdentifier), `the scripted model is in the node's LM Studio catalog`);
    const workspace = path.join(workdir, "workspace");
    fs.mkdirSync(workspace);
    const slot = await node.rest("PUT", `/applications/${encodeURIComponent(leadRadarId)}/execution-resource-configurations/${SLOT_KEY}`, {
      executionResourceRef: { source: "bundle", kind: "AGENT", localId: "lead-radar" },
      launchOverride: { kind: "AGENT", runtimeKind: "autobyteus", llmModelIdentifier: modelIdentifier, workspaceRootPath: workspace },
    });
    check("setup.slot-without-codex-login", slot.status === 200, `the slot moves to the native runtime with no Codex login at all: HTTP ${slot.status}${slot.status === 200 ? "" : ` ${JSON.stringify(slot.body).slice(0, 200)}`}`);
    const leadRadarKey = `tvly-dev-e2e-${Math.random().toString(16).slice(2, 26)}`; // a generated fake
    const setLr = await node.rest("PUT", `/applications/${encodeURIComponent(leadRadarId)}/configuration`, { changes: [{ key: "tavilyApiKey", action: "SET_SECRET", secret: leadRadarKey }] });
    const setPl = await node.rest("PUT", `/applications/${encodeURIComponent(prooflineId)}/configuration`, { changes: [{ key: "nebiusApiKey", action: "SET_SECRET", secret: FAKE_PROOFLINE_KEY }] });
    check("setup.keys-set", setLr.status === 200 && setPl.status === 200, `fake keys set through the configuration route (HTTP ${setLr.status}, ${setPl.status})`);

    const box = '[data-testid="application-link-confirm"]';
    const visible = async (selector: string): Promise<boolean> => page.locator(selector).first().isVisible().catch(() => false);
    const appFrame = (id: string): Json => page.frames().find((frame: Json) => frame.url().includes(`/application-pages/${encodeURIComponent(id)}/`) || frame.url().includes(`/application-pages/${id}/`));
    const enter = async (id: string): Promise<Json> => {
      await page.goto(`${webOrigin}/applications/${encodeURIComponent(id)}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
      await page.waitForSelector('[data-testid="application-configuration-section"]', { timeout: 120_000 });
      const enterButton = page.locator('[data-testid="application-page-enter"]'); // the label is "Enter" (not "Enter application"): found in the explore run
      await waitFor("Enter enabled", async () => enterButton.isEnabled(), 60_000);
      await enterButton.click();
      await page.waitForSelector('[data-testid="application-full-mode"]', { timeout: 120_000 });
      const frame = await waitFor("the application's frame", async () => appFrame(id), 60_000);
      await waitFor("the page ready", async () => frame.evaluate(() => document.body.dataset.ready === "1" || !!document.querySelector("#app, #app-root, main")), 60_000);
      return frame;
    };
    const pageSignature = async (frame: Json): Promise<Json> => frame.evaluate(() => ({ url: location.href, title: document.title, textLength: document.body.innerText.length, text: document.body.innerText }));
    const linkSettings = async (id: string): Promise<Json> => (await node.rest("GET", `/applications/${encodeURIComponent(id)}/link-settings`)).body;
    const dumpBox = async (): Promise<Json> => ({
      text: ((await page.locator(box).innerText()) as string).replace(/\s+/g, " ").trim(),
      address: (await page.locator('[data-testid="application-link-address"]').innerText().catch(() => null)),
      host: (await page.locator('[data-testid="application-link-host"]').innerText().catch(() => null)),
      controls: await page.locator(`${box} button, ${box} input, ${box} [role="checkbox"], ${box} [role="switch"]`).evaluateAll((els: Element[]) => els.map((el) => ({ tag: el.tagName, testid: (el as HTMLElement).dataset.testid ?? null, text: (el.textContent ?? "").trim().slice(0, 40), type: el.getAttribute("type"), disabled: (el as HTMLButtonElement).disabled ?? null }))),
    });
    /** A real click inside the application's page, then what came of it. */
    const clickLink = async (frame: Json, selector: string, settleMs = 1200): Promise<{ box: boolean; tabs: number }> => {
      const tabsBefore = openedTabs.length;
      await frame.locator(selector).first().click();
      await sleep(settleMs);
      return { box: await visible(box), tabs: openedTabs.length - tabsBefore };
    };
    const hrefOf = (frame: Json, selector: string): Promise<string | null> => frame.locator(selector).first().getAttribute("href");
    const cancelBox = async (): Promise<void> => { await page.locator('[data-testid="application-link-cancel"]').click(); await waitFor("the box to close", async () => !(await visible(box)), 10_000); };
    /** Open after the box's own 500 ms guard; returns the tab that opened. */
    const openBox = async (): Promise<Json> => {
      await sleep(700);
      const tabsBefore = openedTabs.length;
      await page.locator('[data-testid="application-link-open"]').click();
      await waitFor("one tab", async () => openedTabs.length === tabsBefore + 1, 15_000);
      await waitFor("the box to close", async () => !(await visible(box)), 10_000);
      await sleep(400);
      const tab = openedTabs[openedTabs.length - 1];
      await tab.waitForLoadState("domcontentloaded").catch(() => undefined);
      return tab;
    };
    const hostOpens = (): Promise<Json[]> => page.evaluate(() => (window as Json).__opens as Json[]);

    // =============================== API-08: Lead Radar (AC-002) ===============================
    if (STAGE !== "proofline") { // stage "proofline" skips this block, to rerun only the Proofline part
      tavily.setBehavior(answerFromCorpus);
      const leads = [
        { url: POSTS.redditAsk.url, platform: "reddit", title: POSTS.redditAsk.title, quote: POSTS.redditAsk.content.split(/\s+/).slice(5, 17).join(" "), reason: "Asks for exactly this", score: 9, kind: "asking" },
        { url: POSTS.hnAsk.url, platform: "hackernews", title: POSTS.hnAsk.title, quote: POSTS.hnAsk.content.split(/\s+/).slice(4, 16).join(" "), reason: "Wants self hosting", score: 7, kind: "asking" },
      ];
      model.setScript(playSteps([
        () => callTool("read_web_page", { url: "https://cal.com/" }),
        () => callTool("submit_profile", PROFILE_WITH_SITE),
        () => callTool("search_tavily", { query: "scheduling tool double booking", scope: "posts" }),
        () => callTool("submit_leads", { queriesRun: ["scheduling tool double booking"], leads }),
        () => callTool("submit_companies", { companies: [{ name: "Northwind Studio", reason: "Hiring a customer success lead to own onboarding calls", signal: "hiring", sourceUrl: POSTS.companyHiring.url, website: "https://northwind.example" }] }),
        () => callTool("submit_drafts", { drafts: leads.map((lead, index) => ({ leadUrl: lead.url, text: `Reply ${index + 1}. disclosure: I'm Ryan and I work on Cal.com` })) }),
        () => closing,
      ]));
      let frame = await enter(leadRadarId);
      await shot(page, "API-08-01-entered");
      await frame.locator("#target").fill("cal.com");
      await frame.locator("#start-button").click();
      await frame.locator(".pill-success", { hasText: "Done" }).first().waitFor({ timeout: 180_000 });
      await shot(page, "API-08-02-search-done");
      const leadCount = await frame.locator("article.lead").count();
      const companyCount = await frame.locator("article.company").count();
      check("LR.leads-and-company", leadCount === 2 && companyCount === 1, `the search produced ${leadCount} leads and ${companyCount} company`);
      observe("LR.frame", { sandbox: await page.locator("iframe").first().getAttribute("sandbox") });
      check("LR.sandbox-unchanged", !/allow-popups|allow-top-navigation|allow-same-origin/.test((await page.locator("iframe").first().getAttribute("sandbox")) ?? "x"), `the frame's sandbox attribute: ${await page.locator("iframe").first().getAttribute("sandbox")}`);

      const before = await pageSignature(frame);
      const leadHref = await hrefOf(frame, "article.lead a.lead-title");
      const lr0 = await linkSettings(leadRadarId);
      observe("LR.link-settings-initial", lr0);
      // L1: a click on a lead title asks first
      const asked = await clickLink(frame, "article.lead a.lead-title");
      check("LR.L1-box-shown", asked.box && asked.tabs === 0, `a click on the first lead title shows the box and opens nothing (box=${asked.box}, tabs=${asked.tabs})`);
      const dump1 = await dumpBox();
      observe("LR.L1-box", dump1);
      await shot(page, "API-08-03-box");
      check("LR.L1-box-text", dump1.text.includes("Lead Radar") && dump1.address === leadHref, `the box names Lead Radar and shows the lead's address (${dump1.address === leadHref ? "equal to the link's href" : `box says ${dump1.address}, href ${leadHref}`})`);
      // L2: Cancel opens nothing
      await cancelBox();
      await sleep(300);
      check("LR.L2-cancel-opens-nothing", openedTabs.length === 0 && (await hostOpens()).length === 0, `after Cancel: ${openedTabs.length} tabs, ${(await hostOpens()).length} host window.open calls`);
      await sleep(3300); // the host refuses for 3 s after a Cancel
      // L3: Open opens it once
      const askedAgain = await clickLink(frame, "article.lead a.lead-title", 600);
      check("LR.L3-box-again", askedAgain.box, `after the quiet period the box returns (box=${askedAgain.box})`);
      const tab1 = await openBox();
      const opens1 = await hostOpens();
      observe("LR.L3-open", { tabs: openedTabs.length, tabUrl: tab1.url(), hostOpens: opens1 });
      check("LR.L3-open-once", openedTabs.length === 1 && tab1.url() === leadHref && opens1.length === 1 && opens1[0].features === "noopener,noreferrer" && opens1[0].url === leadHref, `Open opened ${openedTabs.length} tab to the lead's address; the host called window.open once with '${opens1[0]?.features}'`);
      await tab1.close().catch(() => undefined);
      openedTabs.splice(0);
      // L4: "Don't ask again for Lead Radar"
      const second = await clickLink(frame, "article.lead:nth-of-type(2) a.lead-title, article.lead >> nth=1 >> a.lead-title", 600);
      check("LR.L4-box-second-lead", second.box, `the second lead asks too (box=${second.box})`);
      const dump2 = await dumpBox();
      check("LR.L4-dont-ask-label", /Don.t ask again for Lead Radar/.test(dump2.text), `the box offers "Don't ask again for Lead Radar" (${dump2.text.slice(0, 140)})`);
      await page.locator('[data-testid="application-link-dont-ask"]').click();
      await shot(page, "API-08-04-dont-ask-checked");
      const tab2 = await openBox();
      const lr1 = await linkSettings(leadRadarId);
      observe("LR.link-settings-after", lr1);
      check("LR.L4-trusted-saved", lr1?.askBeforeOpening === false && openedTabs.length === 1, `Open with the box ticked opened one tab and the node now says askBeforeOpening=${lr1?.askBeforeOpening}`);
      await tab2.close().catch(() => undefined);
      openedTabs.splice(0);
      // L5: a company's Source opens at once, with no box
      const sourceHref = await hrefOf(frame, "article.company a.source-link");
      const trusted = await clickLink(frame, "article.company a.source-link", 1500);
      check("LR.L5-source-opens-without-box", !trusted.box && trusted.tabs === 1 && openedTabs[0] && openedTabs[0].url() === sourceHref, `the company's Source opened ${trusted.tabs} tab at once (box=${trusted.box}); tab URL ${openedTabs[0]?.url() === sourceHref ? "equals" : "differs from"} the Source address`);
      await shot(page, "API-08-05-trusted-open");
      openedTabs.splice(0);
      // L6: the page stays as it was
      const after = await pageSignature(frame);
      check("LR.L6-page-unchanged", after.url === before.url && after.text === before.text, `the application's frame URL and text are as before the clicks (url equal: ${after.url === before.url}, text equal: ${after.text === before.text})`);
      const sameFrame = appFrame(leadRadarId);
      check("LR.L6-same-frame", sameFrame === frame, "the frame is the same frame object (no reload, no navigation)");
      // the page's response header
      const pageResponse = await fetch(frame.url(), { headers: { authorization: `Bearer ${node.credential}` } }); // the frame's own document
      observe("LR.page-csp", { status: pageResponse.status, csp: pageResponse.headers.get("content-security-policy") });
      check("LR.csp-sandbox", /sandbox allow-scripts allow-forms allow-modals/.test(pageResponse.headers.get("content-security-policy") ?? ""), `the node serves the page with: ${pageResponse.headers.get("content-security-policy")}`);
      const urlsInLog = [leadHref, sourceHref].filter((u) => u && (consoleLines.some((l) => l.includes(u!)) || node.output().includes(u!)));
      observe("LR.link-urls-in-logs", urlsInLog);
    }

    if (STAGE === "explore") return;

    // =============================== API-09: Proofline (AC-003, AC-004) ===============================
    {
      let frame = await enter(prooflineId);
      await shot(page, "API-09-01-entered");
      check("PL.sandbox-unchanged", !/allow-popups|allow-top-navigation|allow-same-origin/.test((await page.locator("iframe").first().getAttribute("sandbox")) ?? "x"), `the frame's sandbox attribute: ${await page.locator("iframe").first().getAttribute("sandbox")}`);
      await frame.locator("#examples .chip").first().click();
      await frame.locator("#sections .claim").first().waitFor({ timeout: 60_000 });
      await shot(page, "API-09-02-saved-example");
      const before = await pageSignature(frame);
      const pl0 = await linkSettings(prooflineId);
      observe("PL.link-settings-initial", pl0);

      const confirmed: Record<string, Json> = {};
      const linkCase = async (name: string, selector: string): Promise<void> => {
        const href = await hrefOf(frame, selector);
        const asked = await clickLink(frame, selector, 900);
        const dump = asked.box ? await dumpBox() : null;
        check(`PL.${name}-box`, asked.box && asked.tabs === 0 && dump?.address === href && /Proofline/.test(dump?.text ?? ""), `${name}: a click shows the box with the link's address (${dump?.address === href ? "equal to the href" : `box ${dump?.address}, href ${href}`}), opens nothing (tabs=${asked.tabs})`);
        if (name === "claim") await shot(page, "API-09-03-box-claim");
        await cancelBox();
        await sleep(300);
        check(`PL.${name}-cancel`, openedTabs.length === 0, `${name}: Cancel opens nothing (${openedTabs.length} tabs)`);
        await sleep(3300);
        const again = await clickLink(frame, selector, 600);
        const tab = await openBox();
        confirmed[name] = { href, tabUrl: tab.url(), boxAgain: again.box };
        check(`PL.${name}-open-once`, again.box && openedTabs.length === 1 && tab.url() === href, `${name}: Open opened ${openedTabs.length} tab at the link's address`);
        await tab.close().catch(() => undefined);
        openedTabs.splice(0);
      };
      // a claim's source title
      await linkCase("claim", "#sections .src a");
      // a sources-list entry
      await frame.evaluate(() => { (document.getElementById("sources") as HTMLDetailsElement).open = true; });
      await linkCase("sources-list", "#source-list li a");
      // a full-text paper (a real full-text read through the node's worker, the model stand-in answers)
      // A saved example has no open-access papers to read ("No open-access full text found"), so a full-text paper link needs a live dossier,
      // as the earlier ticket's probe did: KRAS / pancreatic cancer, the model and embeddings answered by the stand-in, the papers read from the public PMC.
      await frame.evaluate(() => { (document.getElementById("target") as HTMLInputElement).value = "KRAS"; (document.getElementById("disease") as HTMLInputElement).value = "pancreatic cancer"; (document.getElementById("form") as HTMLFormElement).requestSubmit(); });
      await waitFor("the live dossier", async () => frame.evaluate(() => document.querySelectorAll("#sections .claim").length > 0 && !(document.getElementById("go") as HTMLButtonElement).disabled), 240_000);
      await frame.locator("#ask-open").click();
      await waitFor("the full-text status", async () => frame.evaluate(() => { const t = document.getElementById("ft-status")?.textContent ?? ""; return t !== "" && !/^Reading/.test(t); }), 240_000);
      await shot(page, "API-09-04-full-text-status");
      await frame.evaluate(() => { (document.getElementById("ft-papers") as HTMLDetailsElement).open = true; });
      observe("PL.ft-status", await frame.evaluate(() => document.getElementById("ft-status")?.textContent));
      const paperCount = await frame.locator("#ft-list li a").count();
      check("PL.full-text-papers-listed", paperCount > 0, `the full-text read listed ${paperCount} paper link(s)`);
      await shot(page, "API-09-04-full-text");
      await linkCase("full-text-paper", "#ft-list li a");
      // a citation: it leads to its claim card, no box, no tab
      await frame.locator(".chat-chip").first().click();
      await frame.locator("#ask-out .answer-card a.cite").first().waitFor({ timeout: 120_000 });
      const citeHref = await hrefOf(frame, "#ask-out a.cite");
      const urlBefore = (await pageSignature(frame)).url;
      const cite = await clickLink(frame, "#ask-out a.cite", 1000);
      const targetVisible = await frame.evaluate((href: string) => { const el = document.querySelector(href); if (!el) return null; const r = el.getBoundingClientRect(); return { id: (el as HTMLElement).id, inView: r.top < innerHeight && r.bottom > 0 }; }, citeHref ?? "#");
      await shot(page, "API-09-05-citation");
      check("PL.citation-no-box", !cite.box && cite.tabs === 0 && citeHref?.startsWith("#ask-claim-") === true && !!targetVisible?.inView, `a citation number leads to its claim card (${citeHref} in view: ${targetVisible?.inView}) and shows no box (box=${cite.box}, tabs=${cite.tabs})`);
      check("PL.citation-stays", (await pageSignature(frame)).url.split("#")[0] === urlBefore.split("#")[0] && (await hostOpens()).length === Object.keys(confirmed).length, `the citation left the page where it was and made no further window.open call (${(await hostOpens()).length} calls, ${Object.keys(confirmed).length} expected from the opened links)`);
      // the evaluation footer link
      await frame.locator("#ask-close").click();
      await frame.locator("#nav-view").click();
      await frame.locator(".e-foot.proof a").first().waitFor({ timeout: 60_000 });
      await linkCase("footer", ".e-foot.proof a");
      // no Copy link, no URL text, no notice
      const noCopy = await frame.evaluate(() => ({ copy: document.querySelectorAll(".copy").length, urlText: document.querySelectorAll("#view-app code").length, shownUrls: (document.getElementById("app-root")?.textContent ?? "").includes("https://"), notice: (document.getElementById("app-root")?.textContent ?? "").includes("Links can't open"), copyWord: /copy link/i.test(document.body.innerText) }));
      check("PL.no-copy-no-url-no-notice", noCopy.copy === 0 && noCopy.urlText === 0 && !noCopy.shownUrls && !noCopy.notice && !noCopy.copyWord, `on the live node page: ${JSON.stringify(noCopy)}`);
      // "Don't ask again for Proofline": one more click on a claim, tick, Open; then a sources-list entry opens at once
      await frame.locator("#nav-view").click() // the same link goes back ("← Back to the app");
      await frame.locator("#sections .src a").first().waitFor({ timeout: 30_000 });
      await sleep(500);
      const ask2 = await clickLink(frame, "#sections .src a", 800);
      const dump = ask2.box ? await dumpBox() : null;
      check("PL.dont-ask-label", ask2.box && /Don.t ask again for Proofline/.test(dump?.text ?? ""), `the box offers "Don't ask again for Proofline" (${(dump?.text ?? "").slice(0, 120)})`);
      await page.locator('[data-testid="application-link-dont-ask"]').click();
      const tab = await openBox();
      await tab.close().catch(() => undefined);
      openedTabs.splice(0);
      const pl1 = await linkSettings(prooflineId);
      check("PL.trusted-saved", pl1?.askBeforeOpening === false, `the node says askBeforeOpening=${pl1?.askBeforeOpening} for Proofline`);
      await frame.evaluate(() => { (document.getElementById("sources") as HTMLDetailsElement).open = true; });
      const listHref = await hrefOf(frame, "#source-list li a");
      const trusted = await clickLink(frame, "#source-list li a", 1500);
      check("PL.trusted-opens-without-box", !trusted.box && trusted.tabs === 1 && openedTabs[0]?.url() === listHref, `after "Don't ask again" a sources-list entry opens at once (box=${trusted.box}, tabs=${trusted.tabs})`);
      await shot(page, "API-09-06-trusted-open");
      openedTabs.splice(0);
      // the page as it was
      const after = await pageSignature(frame);
      check("PL.page-stays", appFrame(prooflineId) === frame && after.url.split("#")[0] === before.url.split("#")[0], "the application's frame is the same frame at the same address after every open and cancel");
      const pageResponse = await fetch(frame.url(), { headers: { authorization: `Bearer ${node.credential}` } }); // the frame's own document
      check("PL.csp-sandbox", /sandbox allow-scripts allow-forms allow-modals/.test(pageResponse.headers.get("content-security-policy") ?? ""), `the node serves the page with: ${pageResponse.headers.get("content-security-policy")}`);
      observe("PL.confirmed", confirmed);
    }

    // =============================== the keys leave no trace ===============================
    const everything = [...node.captured, node.output(), ...consoleLines, fs.readFileSync(path.join(OUT, "proofline-stand-in-records.jsonl"), "utf8")].join("\n");
    check("KEYS.not-in-node-output-or-browser", !everything.includes(leadRadarKey) && !everything.includes(FAKE_PROOFLINE_KEY), "neither fake key appears in what the node printed or answered, the browser console or the stand-in's records");
    observe("browser-errors", browserErrors.slice(0, 10));
    observe("stubbed-navigations", stubbedNavigations);
  } catch (error) {
    check("PROBE.completed", false, `the probe stopped: ${String((error as Error).stack ?? error).slice(0, 900)}`);
    if (activePage) { // what the page showed when the probe stopped, so the next change is made from the page and not from a guess
      await shot(activePage, "failure-page");
      observe("failure-frame", await Promise.all(activePage.frames().map((f: Json) => f.evaluate(() => ({ url: location.href.slice(0, 80), ftStatus: document.getElementById("ft-status")?.textContent ?? null, error: document.getElementById("error")?.textContent ?? null })).catch(() => null))));
      observe("failure-page", await activePage.evaluate(() => ({ url: location.href, text: document.body.innerText.slice(0, 1500), frames: Array.from(document.querySelectorAll("iframe")).map((f) => f.src.slice(0, 160)), testids: Array.from(document.querySelectorAll("[data-testid]")).map((el) => el.getAttribute("data-testid")).slice(0, 60), buttons: Array.from(document.querySelectorAll("button")).map((el) => (el.textContent ?? "").trim().slice(0, 40)).slice(0, 30) })).catch((e: Error) => String(e)));
    }
  } finally {
    fs.writeFileSync(path.join(OUT, "api-77-web-results.json"), JSON.stringify({ stage: STAGE, finishedAt: new Date().toISOString(), results, observations }, null, 2));
    await browser?.close().catch(() => undefined);
    if (web) { try { process.kill(-web.child.pid!, "SIGTERM"); } catch { /* gone */ } await sleep(1500); try { process.kill(-web.child.pid!, "SIGKILL"); } catch { /* gone */ } }
    for (const child of spawned) { try { child.kill("SIGTERM"); } catch { /* gone */ } }
    await node?.stop().catch(() => undefined);
    pmcStandInServer?.close();
    await model?.stop().catch(() => undefined);
    await tavily?.stop().catch(() => undefined);
    fs.rmSync(workdir, { recursive: true, force: true });
    const failed = Object.entries(results).filter(([, value]) => value.result === "Fail");
    console.log(`RESULT ${failed.length === 0 ? "ALL PASS" : `${failed.length} FAIL`}: ${Object.keys(results).length} checks`);
    process.exit(failed.length === 0 ? 0 : 1);
  }
};
void main();
