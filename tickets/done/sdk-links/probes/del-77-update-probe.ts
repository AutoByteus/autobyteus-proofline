// autobyteus-77 delivery (DR-002), AC-008: after "Release the listing", the update of Lead Radar 1.0.0 -> 1.0.1 and Proofline 0.2.1 -> 0.2.2 THROUGH THE CATALOG
// on a scratch DESKTOP instance of AutoByteus 1.5.15-beta.14, then the link box, Open and "Don't ask again" with the released packages. Ticket-owned automation.
// Derived from api-77-desktop.ts (same instance, stand-ins, recording xdg-open and link journey) and del-59-update-probe.mjs (the two catalogs).
// The node offers Update only for an application installed from the list, and the real list no longer offers the old versions. Step 1 points the node at a
// TEST listing (the node's developer override) that offers the real, released old files under a throwaway key. Step 2 removes the override: the node then
// reads the REAL signed listing with its built-in key and downloads the REAL new files from the GitHub releases. Fake keys only; no browser is opened.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import https from "node:https";
import crypto from "node:crypto";
import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";

const LR_SUPPORT = "/tmp/ab77-del/lr/clone/tests/e2e/support";
const need = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name}.`);
  return value;
};
const APP = need("A77_APP"); // <unpacked beta.14>/autobyteus
const CLI = need("A77_LAUNCHER"); // autobyteus-web/scripts/isolated-app/cli.mjs (tag v1.5.15-beta.14)
const WEB_DIR = need("A77_WEB_DIR"); // for playwright-core
const LR_OLD = need("A77_LR_OLD"); // published lead-radar-1.0.0.tar.gz
const PL_OLD = need("A77_PL_OLD"); // published proofline-0.2.1.tar.gz
const CATALOG = need("A77_CATALOG"); // the published, signature-checked applications-listing.json
const STAND_IN = need("A77_PROOFLINE_STAND_IN");
const OUT = need("A77_OUT"); // evidence output (written by root)
const OWN = "/tmp/ab77-del/own"; // owned by UID 20393
const RECORDER = `${OWN}/out/xdg-open-calls.jsonl`;
const STAGE = process.env.A77_STAGE ?? "all"; // update | all
const FAKE_PROOFLINE_KEY = "test-key-not-real";
const NON_DEFAULT_MODEL = "stand-in/other-model";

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
  console.log(`OBS  ${id}: ${JSON.stringify(value).slice(0, 500)}`);
};
const recorded = (): Json[] => (fs.existsSync(RECORDER) ? fs.readFileSync(RECORDER, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : []);

const main = async (): Promise<void> => {
  fs.mkdirSync(OUT, { recursive: true });
  const { startScriptedModel, scriptedModelIdentifier } = (await import(`${LR_SUPPORT}/scripted-model.js`)) as Json;
  const { startTavilyStub, answerFromCorpus } = (await import(`${LR_SUPPORT}/tavily-stub.js`)) as Json;
  const { ALL_POSTS, POSTS } = (await import(`${LR_SUPPORT}/corpus.js`)) as Json;
  const harness = (await import(`${LR_SUPPORT}/harness.js`)) as Json;
  const { callTool, closing, playSteps, PROFILE_WITH_SITE, SLOT_KEY } = harness;
  const { reserveLoopbackPort } = (await import(`${LR_SUPPORT}/studio-web.js`)) as Json;

  const run = `run-${Date.now()}`;
  const runDir = path.join(OWN, run);
  const dataRoot = path.join(OWN, "data", run);
  fs.mkdirSync(runDir, { recursive: true });
  fs.mkdirSync(dataRoot, { recursive: true }); // the launcher needs the data root to exist (DATA_ROOT_INVALID otherwise)
  execOwn(`chown -R 20393:20393 ${OWN}/${run} ${OWN}/data`);
  let pmcServer: http.Server | null = null; let publisher: https.Server | null = null; let model: Json; let tavily: Json; let browser: Json; let instanceProc: ChildProcess | null = null; const spawned: ChildProcess[] = [];
  try {
    model = await startScriptedModel(() => ({ kind: "text", text: "No script is set." }));
    tavily = await startTavilyStub(ALL_POSTS);
    const standInPort = await reserveLoopbackPort();
    const standIn = spawn(process.execPath, [STAND_IN, `--port=${standInPort}`, `--records=${path.join(OUT, "proofline-stand-in-records.jsonl")}`, `--key=${FAKE_PROOFLINE_KEY}`], { stdio: "ignore" });
    spawned.push(standIn);
    await waitFor("the Proofline stand-in", async () => fetch(`http://127.0.0.1:${standInPort}/health`).then((r) => r.ok).catch(() => false), 20_000);
    // The full-text stand-in (the same as the web probe's; see api-77-pmc-preload.mjs for why): Europe PMC's search and fullTextXML for any PMID, and an empty NCBI elink.
    const pmcPort = await reserveLoopbackPort();
    pmcServer = http.createServer((req, res) => {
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
    await new Promise<void>((resolve) => pmcServer!.listen(pmcPort, "127.0.0.1", () => resolve()));
    fs.copyFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), "api-77-pmc-preload.mjs"), `${OWN}/in/api-77-pmc-preload.mjs`);
    execOwn(`chown 20393:20393 ${OWN}/in/api-77-pmc-preload.mjs`);

    // ---- the recorder's own control: called the way the desktop would call it, from the session's environment ----
    fs.writeFileSync(RECORDER, "");
    execOwn(`chown 20393:20393 ${RECORDER}`);
    execSession(`xdg-open http://127.0.0.1:9/recorder-control`);
    const control = recorded();
    check("D.recorder-control", control.length === 1 && control[0].argv[0] === "http://127.0.0.1:9/recorder-control", `a call to xdg-open from the instance's environment is recorded (${control.length} line, argv ${JSON.stringify(control[0]?.argv)})`);
    fs.writeFileSync(RECORDER, "");
    execOwn(`chown 20393:20393 ${RECORDER}`);

    // ---- the test listing (HTTPS on loopback, a throwaway signing key and certificate) with the two released OLD files ----
    const IDS = { lr: "autobyteus/lead-radar", pl: "autobyteus/proofline" };
    const tls = path.join(runDir, "tls");
    fs.mkdirSync(tls, { recursive: true });
    execOwn(`openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 2 -keyout ${tls}/key.pem -out ${tls}/cert.pem -subj /CN=127.0.0.1 -addext subjectAltName=IP:127.0.0.1,DNS:localhost`);
    fs.copyFileSync(`${tls}/cert.pem`, `${OWN}/in/cert.pem`);
    execOwn(`chown 20393:20393 ${OWN}/in/cert.pem`);
    const served = new Map<string, Buffer>();
    publisher = https.createServer({ key: fs.readFileSync(`${tls}/key.pem`), cert: fs.readFileSync(`${tls}/cert.pem`) }, (request, response) => {
      const body = served.get(request.url ?? "");
      if (!body) { response.writeHead(404).end(); return; }
      response.writeHead(200, { "content-length": body.length }).end(body);
    });
    await new Promise<void>((resolve) => publisher!.listen(0, "127.0.0.1", () => resolve()));
    const listingUrl = `https://127.0.0.1:${(publisher!.address() as Json).port}`;
    const realListing = JSON.parse(fs.readFileSync(CATALOG, "utf8")) as Json;
    const oldEntries = (realListing.applications as Json[]).filter((entry) => entry.id === IDS.lr || entry.id === IDS.pl).map((entry) => {
      const file = entry.id === IDS.lr ? LR_OLD : PL_OLD;
      const bytes = fs.readFileSync(file);
      served.set(`/${path.basename(file)}`, bytes);
      return { ...entry, version: entry.id === IDS.lr ? "1.0.0" : "0.2.1", packageUrl: `${listingUrl}/${path.basename(file)}`, sha256: crypto.createHash("sha256").update(bytes).digest("hex") };
    });
    const signing = crypto.generateKeyPairSync("ed25519");
    const listingBody = Buffer.from(JSON.stringify({ applications: oldEntries }));
    served.set("/applications-listing.json", listingBody);
    served.set("/applications-listing.json.sig", Buffer.from(crypto.sign(null, listingBody, signing.privateKey).toString("base64")));
    const testPublicKey = signing.publicKey.export({ type: "spki", format: "pem" }).toString();

    // ---- start the desktop instance (isolated launcher, own UID, own display) ----
    const instanceLog = fs.openSync(path.join(OUT, "instance-session.log"), "a");
    instanceProc = spawn("/tmp/ab77-del/bin/session.sh", ["/tmp/ab77-del/bin/api-77-desktop-instance.sh", CLI, APP, dataRoot, runDir], { stdio: ["ignore", instanceLog, instanceLog], detached: true });
    await waitFor("the instance to be ready", async () => {
      if (instanceProc!.exitCode !== null) throw new Error(`the session exited ${instanceProc!.exitCode}: ${fs.readFileSync(path.join(OUT, "instance-session.log"), "utf8").slice(-600)}`);
      if (fs.existsSync(path.join(runDir, "instance.start-exit")) && !fs.existsSync(path.join(runDir, "instance.ready"))) throw new Error(`the launcher failed: ${fs.readFileSync(path.join(runDir, "instance.json"), "utf8").slice(0, 500)} ${fs.readFileSync(path.join(runDir, "instance.err"), "utf8").slice(-500)}`);
      return fs.existsSync(path.join(runDir, "instance.ready"));
    }, 300_000, 500);
    const started = JSON.parse(fs.readFileSync(path.join(runDir, "instance.json"), "utf8")).result as Json;
    observe("instance", { id: started.instanceId, uid: 20393, controlEndpoint: started.controlEndpoint, backendUrl: started.backendUrl });
    const { chromium } = createRequire(path.join(WEB_DIR, "package.json"))("playwright-core") as Json;
    browser = await chromium.connectOverCDP(started.controlEndpoint);
    const context = browser.contexts()[0];
    let page: Json = await waitFor("the AutoByteus window", async () => {
      for (const candidate of context.pages()) if (await candidate.evaluate(() => Boolean(document.querySelector("#__nuxt"))).catch(() => false)) return candidate;
      return null;
    }, 180_000);
    page.setDefaultTimeout(30_000);
    const browserErrors: string[] = [];
    const consoleLines: string[] = [];
    page.on("console", (message: Json) => { consoleLines.push(message.text()); if (message.type() === "error") browserErrors.push(message.text()); });
    page.on("pageerror", (error: Error) => browserErrors.push(`pageerror: ${error.message}`));
    const httpErrors: string[] = []; // every answer with a status of 400 or more, with its address (the console line alone does not name it)
    page.on("response", (response: Json) => { if (response.status() >= 400) httpErrors.push(`${response.status()} ${response.request().method()} ${response.url().replace(/[?#].*$/, "").slice(0, 160)}`); });
    const openedTabs: Json[] = [];
    context.on("page", (tab: Json) => { if (tab !== page) openedTabs.push(tab); });
    const shot = async (name: string): Promise<void> => page.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => undefined);
    const backend: string = started.backendUrl;
    const nodeFetch = (method: string, route: string, body?: unknown): Promise<Json> => page.evaluate(async ({ method, route, body, base }: Json) => {
      const response = await fetch(`${base}${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
      return { status: response.status, body: await response.json().catch(() => null) };
    }, { method, route, body, base: backend });
    const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
      const answer = await nodeFetch("POST", "/graphql", { query, variables });
      if (answer.status !== 200 || answer.body?.errors?.length) throw new Error(`GraphQL: ${JSON.stringify(answer.body?.errors ?? answer.status).slice(0, 300)}`);
      return answer.body.data;
    };
    const rest = (method: string, route: string, body?: unknown): Promise<Json> => nodeFetch(method, `/rest${route}`, body);
    await waitFor("the node answers", async () => (await rest("GET", "/health")).status === 200, 60_000);
    observe("shell", await page.evaluate(() => ({ hasElectronApi: typeof (window as Json).electronAPI === "object", origin: location.origin })));

    // ---- node settings: Applications on; the stand-ins ----
    const setting = async (key: string, value: string): Promise<boolean> => (await graphql("mutation($k:String!,$v:String!){ updateServerSetting(key:$k,value:$v) }", { k: key, v: value })).updateServerSetting as boolean;
    await graphql("mutation { setApplicationsEnabled(enabled: true) { __typename } }");
    check("setup.settings", (await Promise.all([
      setting("LMSTUDIO_HOSTS", model.origin),
      setting("NODE_OPTIONS", `--import=file://${OWN}/in/tavily-redirect.mjs --import=file://${OWN}/in/redirect-preload.mjs --import=file://${OWN}/in/api-77-pmc-preload.mjs`),
      setting("A77_PMC_STAND_IN_URL", `http://127.0.0.1:${pmcPort}`),
      setting("LEAD_RADAR_E2E_TAVILY_URL", tavily.url),
      setting("PROOFLINE_STAND_IN_URL", `http://127.0.0.1:${standInPort}/v1`),
    ])).every(Boolean), "the node's server settings point the model service and Tavily at the stand-ins");

    // ---- UI helpers ----
    const text = async (selector: string): Promise<string> => ((await page.locator(selector).first().innerText()) as string).replace(/\s+/g, " ").trim();
    const applications = async (): Promise<Json[]> => (await graphql("{ listApplications { id localApplicationId name packageId } }")).listApplications as Json[];
    const sha = (file: string): string => execOwn(`sha256sum ${file}`).split(" ")[0]!.slice(0, 16);

    // =============================== STEP 1: the old released versions, installed from the (test) list ===============================
    const unsetting = async (key: string): Promise<unknown> => (await graphql("mutation($k:String!){ deleteServerSetting(key:$k) }", { k: key })).deleteServerSetting;
    const envPath = path.join(dataRoot, "server-data/.env");
    const restartNode = async (label: string): Promise<void> => {
      await page.evaluate(() => (window as Json).electronAPI.restartServer()).catch(() => undefined);
      await sleep(4000);
      page = await waitFor(`the window after the restart (${label})`, async () => {
        for (const candidate of context.pages()) if (await candidate.evaluate(() => Boolean(document.querySelector("#__nuxt"))).catch(() => false)) return candidate;
        return null;
      }, 120_000, 500);
      page.setDefaultTimeout(30_000);
      await waitFor(`the node to answer again (${label})`, () => fetch(`${backend}/rest/health`).then((r) => r.status < 500).catch(() => false), 180_000, 1000);
      await page.reload().catch(() => undefined);
      await waitFor(`the node answers the window (${label})`, async () => Array.isArray(await applications()), 120_000, 1000);
    };
    const listing = async (refresh: boolean): Promise<Json> => (await graphql("query($r:Boolean!){ applicationListing(refresh:$r){ status items { listingId name version installedVersion installedPackageId updateAvailable busy needsNewerAutoByteus } } }", { r: refresh })).applicationListing;
    const item = (l: Json, id: string): Json => (l?.items as Json[] | undefined)?.find((entry) => entry.listingId === id) ?? {};
    const openApplicationsSettings = async (): Promise<void> => {
      await page.evaluate(() => { location.hash = "#/settings?section=applications"; });
      await page.reload();
      for (const id of [IDS.lr, IDS.pl]) await page.waitForSelector(`[data-testid="application-card-${id}"]`, { timeout: 90_000 });
    };
    const optionalText = async (selector: string): Promise<string | null> => ((await page.locator(selector).count()) ? await text(selector) : null);
    const card = async (id: string): Promise<Json> => ({
      version: await optionalText(`[data-testid="application-version-${id}"]`),
      badge: await optionalText(`[data-testid="application-update-badge-${id}"]`),
      install: await page.locator(`[data-testid="application-install-${id}"]`).count(),
      update: await page.locator(`[data-testid="application-update-${id}"]`).count(),
      failed: await optionalText(`[data-testid="application-failed-${id}"]`),
    });

    check("U.listing-override-set", await setting("AUTOBYTEUS_APPLICATIONS_LISTING_URL", `${listingUrl}/applications-listing.json`), "step 1: the node's developer override points at the test listing");
    // The settings writer keeps one line per value, so the PEM goes into the data folder's .env as one quoted line with \n escapes (found in autobyteus-59 DR-002).
    const envLines = fs.readFileSync(envPath, "utf8").split("\n").filter((line) => !line.startsWith("AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY="));
    fs.writeFileSync(envPath, `${envLines.join("\n").replace(/\n+$/, "")}\nAUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY="${testPublicKey.trim().replace(/\n/g, "\\n")}"\n`);
    await restartNode("the test listing takes effect");
    await openApplicationsSettings();
    const offered = await listing(true);
    check("U.old-offered", offered?.status === "VERIFIED" && item(offered, IDS.lr).version === "1.0.0" && item(offered, IDS.pl).version === "0.2.1", `step 1: the node reads the test listing and offers Lead Radar ${item(offered, IDS.lr).version} and Proofline ${item(offered, IDS.pl).version}`);
    for (const id of [IDS.lr, IDS.pl]) {
      await openApplicationsSettings();
      await page.click(`[data-testid="application-install-${id}"]`);
      await waitFor(`${id} installed from the list`, async () => { const l = await listing(false); return item(l, id).installedVersion && !item(l, id).busy; }, 180_000, 1000);
    }
    await openApplicationsSettings();
    await shot("DEL-05-01-old-versions-installed-from-the-list");
    let apps = await applications();
    const lr = apps.find((a) => a.localApplicationId === "lead-radar");
    const pl = apps.find((a) => a.localApplicationId === "proofline");
    const installedOld = await listing(false);
    check("U.old-installed", lr?.packageId === `application-listing:${IDS.lr}` && pl?.packageId === `application-listing:${IDS.pl}` && item(installedOld, IDS.lr).installedVersion === "1.0.0" && item(installedOld, IDS.pl).installedVersion === "0.2.1",
      `Lead Radar ${item(installedOld, IDS.lr).installedVersion} and Proofline ${item(installedOld, IDS.pl).installedVersion} are installed from the list (${JSON.stringify(apps.map((a) => a.packageId))})`);
    const idsBefore = { lr: lr!.id, pl: pl!.id, lrPackage: lr!.packageId, plPackage: pl!.packageId };
    const bundleOf = async (id: string): Promise<string> => {
      const pageInfo = await rest("GET", `/applications/${encodeURIComponent(id)}/page`);
      return JSON.stringify(pageInfo.body).slice(0, 200);
    };
    void bundleOf;

    // the slot, the keys, a non-default setting in each
    const catalog = await graphql(`mutation { reloadProviderModelCatalog(providerId: "LMSTUDIO", runtimeKind: "autobyteus") { llmModels { modelIdentifier } } }`);
    const modelIdentifier = scriptedModelIdentifier(model.origin);
    check("U.model-in-catalog", !!(catalog.reloadProviderModelCatalog?.llmModels as Json[] | undefined)?.some((entry) => entry.modelIdentifier === modelIdentifier), "the scripted model is in the desktop node's LM Studio catalog");
    const workspace = path.join(OWN, "workspace");
    fs.mkdirSync(workspace, { recursive: true });
    execOwn(`chown -R 20393:20393 ${workspace}`);
    const slot = await rest("PUT", `/applications/${encodeURIComponent(lr!.id)}/execution-resource-configurations/${SLOT_KEY}`, {
      executionResourceRef: { source: "bundle", kind: "AGENT", localId: "lead-radar" },
      launchOverride: { kind: "AGENT", runtimeKind: "autobyteus", llmModelIdentifier: modelIdentifier, workspaceRootPath: workspace },
    });
    check("U.slot-without-codex-login", slot.status === 200, `the slot moves to the native runtime on the desktop node with no Codex login: HTTP ${slot.status}`);
    const lrKey = `tvly-dev-e2e-${Math.random().toString(16).slice(2, 26)}`; // a generated fake
    const cfgLr = await rest("PUT", `/applications/${encodeURIComponent(lr!.id)}/configuration`, { changes: [
      { key: "tavilyApiKey", action: "SET_SECRET", secret: lrKey }, { key: "draftTone", action: "SET_VALUE", value: "short" }, { key: "maxLeads", action: "SET_VALUE", value: 5 }, { key: "disclosureName", action: "SET_VALUE", value: "Ryan" },
    ] });
    const cfgPl = await rest("PUT", `/applications/${encodeURIComponent(pl!.id)}/configuration`, { changes: [
      { key: "nebiusApiKey", action: "SET_SECRET", secret: FAKE_PROOFLINE_KEY }, { key: "model", action: "SET_VALUE", value: NON_DEFAULT_MODEL },
    ] });
    check("U.configured", cfgLr.status === 200 && cfgPl.status === 200, `fake keys and one non-default setting saved in each (HTTP ${cfgLr.status}, ${cfgPl.status})`);
    const view = async (id: string): Promise<Json> => {
      const body = (await rest("GET", `/applications/${encodeURIComponent(id)}/configuration`)).body as Json;
      const fields: Json = {};
      for (const entry of body.fields as Json[]) fields[entry.field.key] = entry.state.kind === "SECRET" ? `secret:${entry.state.secretState}` : entry.state.value;
      return { readiness: body.readiness?.status, fields };
    };
    const lrViewBefore = await view(lr!.id);
    const plViewBefore = await view(pl!.id);
    observe("config-before", { lead: lrViewBefore, proofline: plViewBefore });

    // Lead Radar 1.0.0: one search that keeps its leads
    tavily.setBehavior(answerFromCorpus);
    const leadsOf = (n: number): Json[] => [
      { url: POSTS.redditAsk.url, platform: "reddit", title: POSTS.redditAsk.title, quote: POSTS.redditAsk.content.split(/\s+/).slice(5, 17).join(" "), reason: "Asks for exactly this", score: 9, kind: "asking" },
      { url: POSTS.hnAsk.url, platform: "hackernews", title: POSTS.hnAsk.title, quote: POSTS.hnAsk.content.split(/\s+/).slice(4, 16).join(" "), reason: "Wants self hosting", score: 7, kind: "asking" },
    ].slice(0, n);
    const searchScript = (): void => {
      const leads = leadsOf(2);
      model.setScript(playSteps([
        () => callTool("read_web_page", { url: "https://cal.com/" }),
        () => callTool("submit_profile", PROFILE_WITH_SITE),
        () => callTool("search_tavily", { query: "scheduling tool double booking", scope: "posts" }),
        () => callTool("submit_leads", { queriesRun: ["scheduling tool double booking"], leads }),
        () => callTool("submit_companies", { companies: [{ name: "Northwind Studio", reason: "Hiring a customer success lead to own onboarding calls", signal: "hiring", sourceUrl: POSTS.companyHiring.url, website: "https://northwind.example" }] }),
        () => callTool("submit_drafts", { drafts: leads.map((lead: Json, index: number) => ({ leadUrl: lead.url, text: `Reply ${index + 1}. disclosure: I'm Ryan and I work on Cal.com` })) }),
        () => closing,
      ]));
    };
    const appFrame = (id: string): Json => page.frames().find((frame: Json) => frame.url().includes(`/application-pages/${encodeURIComponent(id)}/`) || frame.url().includes(`/application-pages/${id}/`));
    const enter = async (id: string): Promise<Json> => {
      await page.evaluate(() => { location.hash = "#/agents"; });
      await sleep(600);
      await page.evaluate((target: string) => { location.hash = `#/applications/${target}`; }, encodeURIComponent(id));
      const enterButton = page.locator('[data-testid="application-page-enter"]');
      await waitFor("Enter enabled", async () => enterButton.isEnabled(), 60_000);
      await enterButton.click();
      return waitFor("the application's page", async () => {
        const candidate = appFrame(id);
        return candidate && (await candidate.evaluate(() => document.body.dataset.ready === "1" || !!document.querySelector("#app, #app-root, main")).catch(() => false)) && candidate;
      }, 120_000);
    };
    const runSearch = async (frame: Json): Promise<number> => {
      searchScript();
      await frame.locator("#target").fill("cal.com");
      await frame.locator("#start-button").click();
      await frame.locator(".pill-success", { hasText: "Done" }).first().waitFor({ timeout: 180_000 });
      return frame.locator("article.lead").count();
    };
    const queryLr = async (name: string): Promise<Json[]> => {
      const info = await rest("GET", `/applications/${encodeURIComponent(lr!.id)}/page`);
      for (let attempt = 0; ; attempt += 1) { // the node's own check of the application's database can meet a commit ("database is locked", the suite's FU-005): ask again
        const reply = await rest("POST", `${info.body.pagePath}/backend/queries/${name}`, { input: {} });
        if (reply.status === 500 && /database is locked/.test(JSON.stringify(reply.body)) && attempt < 80) { await sleep(40); continue; }
        if (reply.status !== 200) throw new Error(`Expected 200 from ${name}, got ${reply.status}: ${JSON.stringify(reply.body).slice(0, 300)}`);
        return (reply.body.result ?? reply.body) as Json[]; // the reply wraps the answer in "result"
      }
    };
    {
      const frame = await enter(lr!.id);
      const leadCount = await runSearch(frame);
      await shot("DEL-05-00-lead-radar-1.0.0-search");
      const searches = await queryLr("listSearches");
      check("U.old-search", leadCount === 2 && searches.length === 1, `Lead Radar 1.0.0 ran a search with ${leadCount} leads; ${searches.length} search kept`);
      observe("searches-before", searches.map((s: Json) => ({ id: s.searchId, target: s.target, status: s.status })));
    }
    const searchesBefore = (await queryLr("listSearches")).map((s: Json) => s.searchId);
    const vault = (): string[] => {
      const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as Json;
      const db = new DatabaseSync(path.join(dataRoot, "server-data/db/production.db"), { readOnly: true });
      try { return (db.prepare("SELECT secret_id FROM secret_entries ORDER BY secret_id").all() as Json[]).map((row) => String(row.secret_id)); } finally { db.close(); }
    };
    const slotView = async (): Promise<Json> => rest("GET", `/applications/${encodeURIComponent(lr!.id)}/execution-resource-configurations`);
    const vaultBefore = vault();
    const slotBefore = await slotView();
    const oldPageHasHandOff = await (await enter(lr!.id)).evaluate(async () => { const script = [...document.scripts].map((s) => s.src).find((s) => /app\.js/.test(s)); return script ? (await (await fetch(script)).text()).includes("autobyteus.application.ui.open-link") : null; });
    check("U.old-page-has-no-hand-off", oldPageHasHandOff === false, `before the update Lead Radar's page bundle has no link hand-off (${oldPageHasHandOff})`);

    // =============================== STEP 2: the real catalog, Update ===============================
    await unsetting("AUTOBYTEUS_APPLICATIONS_LISTING_URL");
    await unsetting("AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY");
    check("U.override-removed", !/AUTOBYTEUS_APPLICATIONS_LISTING/.test(fs.readFileSync(envPath, "utf8")), "step 2: the data folder's .env holds no listing override");
    await restartNode("the real catalog takes effect");
    await openApplicationsSettings();
    const real = await listing(true);
    await waitFor("both updates offered on the cards", async () => (await card(IDS.lr)).update === 1 && (await card(IDS.pl)).update === 1, 60_000, 500).catch(() => undefined);
    const cardsOffered = { lr: await card(IDS.lr), pl: await card(IDS.pl) };
    observe("real-listing", { status: real?.status, items: real?.items, cards: cardsOffered });
    check("U.real-list-offers-updates", real?.status === "VERIFIED" && item(real, IDS.lr).version === "1.0.1" && item(real, IDS.lr).updateAvailable === true && item(real, IDS.pl).version === "0.2.2" && item(real, IDS.pl).updateAvailable === true && cardsOffered.lr.update === 1 && cardsOffered.pl.update === 1,
      `AC-008 (1): the REAL signed listing (built-in key) offers both updates: Lead Radar ${JSON.stringify(cardsOffered.lr.badge)}, Proofline ${JSON.stringify(cardsOffered.pl.badge)}`);
    await shot("DEL-05-02-updates-offered-by-the-real-list");
    for (const [id, version] of [[IDS.lr, "1.0.1"], [IDS.pl, "0.2.2"]] as [string, string][]) {
      await openApplicationsSettings();
      await page.click(`[data-testid="application-update-${id}"]`);
      await waitFor(`${id} updated to ${version}`, async () => { const l = await listing(false); return item(l, id).installedVersion === version && !item(l, id).busy; }, 240_000, 1000);
    }
    await openApplicationsSettings();
    const afterListing = await listing(true);
    const cardsAfter = { lr: await card(IDS.lr), pl: await card(IDS.pl) };
    await shot("DEL-05-03-updated-from-the-list");
    check("U.updated", item(afterListing, IDS.lr).installedVersion === "1.0.1" && item(afterListing, IDS.pl).installedVersion === "0.2.2" && !item(afterListing, IDS.lr).updateAvailable && !item(afterListing, IDS.pl).updateAvailable && cardsAfter.lr.failed === null && cardsAfter.pl.failed === null && !cardsAfter.lr.update && !cardsAfter.pl.update,
      `AC-008 (2): after Update the installed versions are Lead Radar ${item(afterListing, IDS.lr).installedVersion} and Proofline ${item(afterListing, IDS.pl).installedVersion}; no update is offered and no failure is shown`);
    apps = await applications();
    const lr2 = apps.find((a) => a.localApplicationId === "lead-radar");
    const pl2 = apps.find((a) => a.localApplicationId === "proofline");
    check("U.same-identity", apps.length === 2 && lr2?.id === idsBefore.lr && pl2?.id === idsBefore.pl && lr2?.packageId === idsBefore.lrPackage && pl2?.packageId === idsBefore.plPackage,
      `after the update there are ${apps.length} applications with the same ids and package ids (${JSON.stringify(apps.map((a) => a.packageId))})`);
    const vaultAfter = vault();
    check("U.same-vault-entries", vaultBefore.length === 2 && JSON.stringify(vaultAfter) === JSON.stringify(vaultBefore), `the node's vault holds the same ${vaultAfter.length} entries by id as before the update`);
    const slotAfter = await slotView();
    check("U.slot-kept", slotBefore.status === 200 && JSON.stringify(slotAfter.body) === JSON.stringify(slotBefore.body), `Lead Radar's model choice is unchanged by the update (HTTP ${slotAfter.status})`);
    const lrViewAfter = await view(lr2!.id);
    const plViewAfter = await view(pl2!.id);
    observe("config-after", { lead: lrViewAfter, proofline: plViewAfter });
    check("U.settings-key-kept", JSON.stringify(lrViewAfter) === JSON.stringify(lrViewBefore) && JSON.stringify(plViewAfter) === JSON.stringify(plViewBefore) && lrViewAfter.fields.tavilyApiKey === "secret:SET" && plViewAfter.fields.nebiusApiKey === "secret:SET" && plViewAfter.fields.model === NON_DEFAULT_MODEL,
      `settings and key state are unchanged by the update (Lead Radar ${JSON.stringify(lrViewAfter.fields)}; Proofline ${JSON.stringify(plViewAfter.fields)})`);
    const searchesAfter = (await queryLr("listSearches")).map((s: Json) => s.searchId);
    check("U.searches-kept", searchesBefore.length === 1 && JSON.stringify(searchesAfter) === JSON.stringify(searchesBefore), `the search made on 1.0.0 is still listed after the update (${searchesAfter.length} search)`);
    // which version is installed: the page bundle each app now serves
    const bundleHas = async (id: string, marker: string): Promise<{ has: boolean; size: number }> => {
      const frame = await enter(id);
      const source = await frame.evaluate(async () => { const script = [...document.scripts].map((s) => s.src).find((s) => /app\.js/.test(s)); return script ? await (await fetch(script)).text() : ""; });
      return { has: source.includes(marker), size: source.length };
    };
    const lrBundle = await bundleHas(lr2!.id, "autobyteus.application.ui.open-link");
    check("U.lead-radar-is-1.0.1", lrBundle.has, `Lead Radar's page now serves the bundle with the link hand-off (${lrBundle.size} bytes)`);
    await shot("DEL-05-04-lead-radar-after-update");
    const kept = await appFrame(lr2!.id).evaluate(() => document.body.innerText.includes("cal.com"));
    check("U.lead-radar-works", kept, "Lead Radar's page after the update lists the search made before it");
    const plFrame = await enter(pl2!.id);
    const plBundle = await plFrame.evaluate(async () => { const script = [...document.scripts].map((s) => s.src).find((s) => /app\.js/.test(s)); return script ? await (await fetch(script)).text() : ""; });
    check("U.proofline-is-0.2.2", plBundle.includes("autobyteus.application.ui.open-link"), `Proofline's page now serves the bundle with the link hand-off (${plBundle.length} bytes)`);
    await plFrame.locator("#examples .chip").first().click();
    await plFrame.locator("#sections .claim").first().waitFor({ timeout: 60_000 });
    await shot("DEL-05-05-proofline-after-update");
    check("U.proofline-works", true, "Proofline's page opens a saved example dossier after the update");
    observe("update-keys-in-data-root", execOwn(`grep -rlF -e '${lrKey}' -e '${FAKE_PROOFLINE_KEY}' ${dataRoot} 2>/dev/null | head -5 || true`).trim() || "no file of the data root holds either fake key's value");
    if (STAGE === "update") return;

    // =============================== API-11: the box and the desktop's hand-off (AC-002, AC-003, DEC-009) ===============================
    const box = '[data-testid="application-link-confirm"]';
    const visible = async (selector: string): Promise<boolean> => page.locator(selector).first().isVisible().catch(() => false);
    const centerOf = async (locator: Json): Promise<{ x: number; y: number }> => {
      await locator.scrollIntoViewIfNeeded(); // the window is 1200x773: a lead title is below the fold, and a click at its unscrolled position would hit nothing
      const rect = await locator.boundingBox();
      if (!rect) throw new Error("element has no box");
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    };
    const clickLink = async (frame: Json, selector: string, settleMs = 1200): Promise<{ box: boolean; calls: number }> => {
      const before = recorded().length;
      // The element is clicked by Playwright's own click (it scrolls, waits for the element to be stable and presses at its centre with real input events,
      // as the web probe does). A click at a position read earlier missed: the page re-rendered after the read and scrolled back (the dump of that run: element at y=1054, scrollY=0).
      const x = 0; const y = 0;
      await frame.locator(selector).first().click({ timeout: 20_000 });
      await sleep(settleMs);
      const shown = await visible(box);
      if (!shown) { // what the click met, to find the cause from the page and not from a guess
        await shot(`DEL-06-click-debug-${Date.now()}`);
        observe("click-debug", { clickedAt: { x, y }, page: await page.evaluate(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio })), inFrame: await frame.evaluate((sel: string) => { const el = document.querySelector(sel) as HTMLElement | null; const r = el?.getBoundingClientRect(); const hit = r ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null; return { rect: r && { x: r.x, y: r.y, w: r.width, h: r.height }, hit: hit ? `${hit.tagName}.${hit.className}` : null, scrollY: scrollY, innerW: innerWidth, innerH: innerHeight, activation: navigator.userActivation?.hasBeenActive }; }, selector).catch((e: Error) => String(e)) });
      }
      return { box: shown, calls: recorded().length - before };
    };
    const hrefOf = (frame: Json, selector: string): Promise<string | null> => frame.locator(selector).first().getAttribute("href");
    const dumpBox = async (): Promise<Json> => ({
      text: ((await page.locator(box).innerText()) as string).replace(/\s+/g, " ").trim(),
      address: await page.locator('[data-testid="application-link-address"]').innerText().catch(() => null),
    });
    const press = async (testId: string): Promise<void> => {
      await sleep(700); // past the box's own 500 ms guard
      const { x, y } = await centerOf(page.locator(`[data-testid="${testId}"]`));
      await page.mouse.click(x, y);
      await waitFor("the box to close", async () => !(await visible(box)), 10_000);
    };
    const linkSettings = async (id: string): Promise<Json> => (await rest("GET", `/applications/${encodeURIComponent(id)}/link-settings`)).body;
    const pageText = (frame: Json): Promise<string> => frame.evaluate(() => document.body.innerText);

    await graphql(`mutation { reloadProviderModelCatalog(providerId: "LMSTUDIO", runtimeKind: "autobyteus") { llmModels { modelIdentifier } } }`);
    fs.writeFileSync(RECORDER, ""); // the control line is kept in the evidence by the check above; from here every line is a hand-off of the desktop
    execOwn(`chown 20393:20393 ${RECORDER}`);
    {
      let frame = await enter(lr2!.id);
      const leadCount = await runSearch(frame); // a fresh search on 1.0.1
      check("LR.search-on-1.0.1", leadCount === 2, `Lead Radar 1.0.1 ran a search that produced ${leadCount} leads and a company`);
      // The page's own refresh after a search (the list gains the new search) must be over before the text is taken, or the diff is the page's, not the clicks'.
      const stableText = async (): Promise<string> => { let last = await pageText(frame); for (let i = 0; i < 20; i += 1) { await sleep(700); const next = await pageText(frame); if (next === last) return next; last = next; } return last; };
      const before = await stableText();
      const leadHref = await hrefOf(frame, "article.lead a.lead-title");
      const settings0 = await linkSettings(lr2!.id);
      observe("LR.link-settings-initial", settings0);
      check("LR.ask-by-default", settings0?.askBeforeOpening === true, `Lead Radar starts as "ask before opening" (${JSON.stringify(settings0)})`);
      const asked = await clickLink(frame, "article.lead a.lead-title");
      const dump = asked.box ? await dumpBox() : null;
      check("LR.L1-box", asked.box && asked.calls === 0 && dump?.address === leadHref && /Lead Radar/.test(dump?.text ?? ""), `a click on a lead title shows AutoByteus's box with the lead's address and hands nothing to the system (box=${asked.box}, system calls=${asked.calls}, address ${dump?.address === leadHref ? "equals" : "differs from"} the href)`);
      await shot("DEL-06-01-lead-radar-box");
      await press("application-link-cancel");
      await sleep(600);
      check("LR.L2-cancel", recorded().length === 0 && openedTabs.length === 0, `Cancel hands nothing to the system (${recorded().length} recorded calls) and opens no window (${openedTabs.length})`);
      await sleep(3300);
      const again = await clickLink(frame, "article.lead a.lead-title", 600);
      check("LR.L3-box-again", again.box, `after the quiet period the box returns (box=${again.box})`);
      await press("application-link-open");
      const first = await waitFor("the recorder to hold the opened link", async () => { const lines = recorded(); return lines.length >= 1 && lines; }, 15_000);
      await sleep(1500);
      const afterOpen = recorded();
      observe("LR.L3-recorded", afterOpen.map((line) => ({ argv: line.argv, time: line.time })));
      check("LR.L3-open-once", afterOpen.length === 1 && afterOpen[0].argv.length === 1 && afterOpen[0].argv[0] === leadHref && first.length === 1, `Open handed the lead's address to the system once: the recording xdg-open holds ${afterOpen.length} call(s), argv ${JSON.stringify(afterOpen.map((l) => l.argv))}`);
      const second = await clickLink(frame, "article.lead >> nth=1 >> a.lead-title", 600);
      const dump2 = second.box ? await dumpBox() : null;
      check("LR.L4-dont-ask-label", second.box && /Don.t ask again for Lead Radar/.test(dump2?.text ?? ""), `the second lead asks and offers "Don't ask again for Lead Radar" (${(dump2?.text ?? "").slice(0, 120)})`);
      await page.locator('[data-testid="application-link-dont-ask"]').click();
      await press("application-link-open");
      await waitFor("the second hand-off", async () => recorded().length >= 2, 15_000);
      const settings1 = await linkSettings(lr2!.id);
      check("LR.L4-trusted-saved", settings1?.askBeforeOpening === false && recorded().length === 2, `with the box ticked, Open handed the second link over (${recorded().length} calls) and the node now says askBeforeOpening=${settings1?.askBeforeOpening}`);
      const sourceHref = await hrefOf(frame, "article.company a.source-link");
      const trusted = await clickLink(frame, "article.company a.source-link", 2000);
      const calls = recorded();
      check("LR.L5-source-without-box", !trusted.box && calls.length === 3 && calls[2].argv[0] === sourceHref, `a company's Source opens at once: no box (box=${trusted.box}), a third hand-off with the Source's address (${calls.length} calls; last ${calls[2]?.argv[0] === sourceHref ? "equals the Source href" : `${calls[2]?.argv[0]}`})`);
      await shot("DEL-06-02-lead-radar-trusted");
      const textAfter = await pageText(frame);
      const sameFrame = appFrame(lr2!.id) === frame;
      if (textAfter !== before) { let at = 0; while (at < before.length && before[at] === textAfter[at]) at += 1; observe("LR.L6-text-diff", { sameFrame, firstDifferenceAt: at, before: before.slice(Math.max(0, at - 60), at + 80), after: textAfter.slice(Math.max(0, at - 60), at + 80), lengths: [before.length, textAfter.length] }); }
      check("LR.L6-page-stays", sameFrame && textAfter === before, `the application's page is the same frame (${sameFrame}) with the same text (${textAfter === before}) after the cancel, the opens and the trusted open`);
      check("LR.sandbox", !/allow-popups|allow-top-navigation|allow-same-origin/.test((await page.locator("iframe").first().getAttribute("sandbox")) ?? "x"), `the frame's sandbox attribute is ${await page.locator("iframe").first().getAttribute("sandbox")}`);
    }
    const lrCalls = recorded().length;
    {
      let frame = await enter(pl2!.id);
      await frame.locator("#examples .chip").first().click();
      await frame.locator("#sections .claim").first().waitFor({ timeout: 60_000 });
      const before = (await pageText(frame)).length;
      const settings0 = await linkSettings(pl2!.id);
      check("PL.ask-by-default", settings0?.askBeforeOpening === true, `Proofline starts as "ask before opening" (${JSON.stringify(settings0)})`);
      const confirmed: Json = {};
      const linkCase = async (name: string, selector: string): Promise<void> => {
        const href = await hrefOf(frame, selector);
        const callsBefore = recorded().length;
        const asked = await clickLink(frame, selector, 900);
        const dump = asked.box ? await dumpBox() : null;
        check(`PL.${name}-box`, asked.box && asked.calls === 0 && dump?.address === href && /Proofline/.test(dump?.text ?? ""), `${name}: the click shows the box with the link's address and hands nothing over (box=${asked.box}, calls=${asked.calls}, address ${dump?.address === href ? "equals" : "differs from"} the href)`);
        if (name === "claim") await shot("DEL-06-03-proofline-box-claim");
        await press("application-link-cancel");
        await sleep(400);
        check(`PL.${name}-cancel`, recorded().length === callsBefore, `${name}: Cancel hands nothing over`);
        await sleep(3300);
        const again = await clickLink(frame, selector, 600);
        await press("application-link-open");
        await waitFor("the hand-off", async () => recorded().length >= callsBefore + 1, 15_000);
        await sleep(1200);
        const lines = recorded().slice(callsBefore);
        confirmed[name] = { href, argv: lines.map((l) => l.argv) };
        check(`PL.${name}-open-once`, again.box && lines.length === 1 && lines[0].argv[0] === href, `${name}: Open handed the link's address to the system once (${lines.length} call, ${lines[0]?.argv[0] === href ? "equals the href" : `argv ${JSON.stringify(lines[0]?.argv)}`})`);
      };
      await linkCase("claim", "#sections .src a");
      await frame.evaluate(() => { (document.getElementById("sources") as HTMLDetailsElement).open = true; });
      await linkCase("sources-list", "#source-list li a");
      // A saved example has no open-access papers to read, so a full-text paper link needs a live dossier (as in the web probe): KRAS / pancreatic cancer.
      await frame.evaluate(() => { (document.getElementById("target") as HTMLInputElement).value = "KRAS"; (document.getElementById("disease") as HTMLInputElement).value = "pancreatic cancer"; (document.getElementById("form") as HTMLFormElement).requestSubmit(); });
      await waitFor("the live dossier", async () => frame.evaluate(() => document.querySelectorAll("#sections .claim").length > 0 && !(document.getElementById("go") as HTMLButtonElement).disabled), 240_000);
      await frame.locator("#ask-open").click();
      await waitFor("the full-text status", async () => frame.evaluate(() => { const t = document.getElementById("ft-status")?.textContent ?? ""; return t !== "" && !/^Reading/.test(t); }), 240_000);
      await frame.evaluate(() => { (document.getElementById("ft-papers") as HTMLDetailsElement).open = true; });
      observe("PL.ft-status", await frame.evaluate(() => document.getElementById("ft-status")?.textContent));
      check("PL.full-text-papers", (await frame.locator("#ft-list li a").count()) > 0, `the full-text read listed ${await frame.locator("#ft-list li a").count()} paper link(s)`);
      await shot("DEL-06-04-proofline-full-text");
      await linkCase("full-text-paper", "#ft-list li a");
      await frame.locator(".chat-chip").first().click();
      await frame.locator("#ask-out .answer-card a.cite").first().waitFor({ timeout: 120_000 });
      const citeHref = await hrefOf(frame, "#ask-out a.cite");
      const callsBeforeCite = recorded().length;
      const cite = await clickLink(frame, "#ask-out a.cite", 1000);
      const inView = await frame.evaluate((href: string) => { const el = document.querySelector(href); if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, citeHref ?? "#");
      check("PL.citation-no-box", !cite.box && recorded().length === callsBeforeCite && citeHref?.startsWith("#ask-claim-") === true && inView, `a citation number leads to its claim card (${citeHref}, in view: ${inView}); no box (${cite.box}); nothing handed to the system`);
      await shot("DEL-06-05-proofline-citation");
      await frame.locator("#ask-close").click();
      await frame.locator("#nav-view").click();
      await frame.locator(".e-foot.proof a").first().waitFor({ timeout: 60_000 });
      await linkCase("footer", ".e-foot.proof a");
      const noCopy = await frame.evaluate(() => ({ copy: document.querySelectorAll(".copy").length, urlText: document.querySelectorAll("#view-app code").length, shownUrls: (document.getElementById("app-root")?.textContent ?? "").includes("https://"), notice: (document.getElementById("app-root")?.textContent ?? "").includes("Links can't open"), copyWord: /copy link/i.test(document.body.innerText) }));
      check("PL.no-copy-no-url-no-notice", noCopy.copy === 0 && noCopy.urlText === 0 && !noCopy.shownUrls && !noCopy.notice && !noCopy.copyWord, `on the desktop page: ${JSON.stringify(noCopy)}`);
      await frame.locator("#nav-view").click(); // the same link goes back ("← Back to the app")
      await frame.locator("#sections .src a").first().waitFor({ timeout: 30_000 });
      await sleep(500);
      const callsBeforeTrust = recorded().length;
      const ask2 = await clickLink(frame, "#sections .src a", 800);
      const dump = ask2.box ? await dumpBox() : null;
      check("PL.dont-ask-label", ask2.box && /Don.t ask again for Proofline/.test(dump?.text ?? ""), `the box offers "Don't ask again for Proofline" (${(dump?.text ?? "").slice(0, 120)})`);
      await page.locator('[data-testid="application-link-dont-ask"]').click();
      await press("application-link-open");
      await waitFor("the hand-off", async () => recorded().length >= callsBeforeTrust + 1, 15_000);
      const settings1 = await linkSettings(pl2!.id);
      check("PL.trusted-saved", settings1?.askBeforeOpening === false, `the node says askBeforeOpening=${settings1?.askBeforeOpening} for Proofline`);
      await frame.evaluate(() => { (document.getElementById("sources") as HTMLDetailsElement).open = true; });
      const listHref = await hrefOf(frame, "#source-list li a");
      const callsBeforeList = recorded().length;
      const trusted = await clickLink(frame, "#source-list li a", 2000);
      const lines = recorded().slice(callsBeforeList);
      check("PL.trusted-without-box", !trusted.box && lines.length === 1 && lines[0].argv[0] === listHref, `after "Don't ask again" a sources-list entry is handed over at once (box=${trusted.box}, ${lines.length} call, ${lines[0]?.argv[0] === listHref ? "equals the href" : "differs"})`);
      await shot("DEL-06-06-proofline-trusted");
      check("PL.page-stays", appFrame(pl2!.id) === frame && (await pageText(frame)).length > 0 && before > 0, "the application's frame is the same frame after every cancel and open");
      check("PL.sandbox", !/allow-popups|allow-top-navigation|allow-same-origin/.test((await page.locator("iframe").first().getAttribute("sandbox")) ?? "x"), `the frame's sandbox attribute is ${await page.locator("iframe").first().getAttribute("sandbox")}`);
      observe("PL.confirmed", confirmed);
    }
    const everyCall = recorded();
    check("D.only-expected-calls", everyCall.every((line) => line.argv.length === 1 && /^https?:\/\//.test(line.argv[0])) && lrCalls === 3, `every system call is one http(s) address (${everyCall.length} calls: ${lrCalls} from Lead Radar, ${everyCall.length - lrCalls} from Proofline)`);
    observe("recorder-lines", everyCall.map((line) => ({ time: line.time, argv: line.argv })));
    observe("browser-errors", browserErrors.slice(0, 10));
    const logHits = execOwn(`grep -rhF "opened a link for" ${dataRoot} ${OWN}/home 2>/dev/null | head -8 || true`).trim();
    observe("main-log-lines", logHits.split("\n").filter(Boolean).slice(0, 8));
    // the main process's own log file(s): the files that hold the "opened a link for" lines; none of them may name a link address
    const mainLogFiles = execOwn(`grep -rlF "opened a link for" ${dataRoot} ${OWN}/home 2>/dev/null | head -5 || true`).trim().split("\n").filter(Boolean);
    // the hosts of the addresses the recorder received (the server's own http://127.0.0.1 lines are not link addresses)
    const linkHosts = [...new Set(everyCall.map((line) => new URL(line.argv[0]).host))];
    const hostPattern = linkHosts.map((host) => host.replace(/[.]/g, "\\.")).join("|");
    const hostsInMainLog = mainLogFiles.map((file) => ({ file: file.replace(OWN, "<own>"), linesNamingALinkHost: Number(execOwn(`grep -cE '${hostPattern}' ${file} || true`).trim() || "0") }));
    observe("main-log-files", hostsInMainLog);
    check("D.main-log-no-address", mainLogFiles.length > 0 && hostsInMainLog.every((entry) => entry.linesNamingALinkHost === 0), `the main process log has "opened a link for <application id>" lines and no line of it names the host of a link that was opened (${linkHosts.join(", ")}): ${JSON.stringify(hostsInMainLog)}`);
    observe("http-errors", httpErrors.slice(0, 20));
  } catch (error) {
    check("PROBE.completed", false, `the probe stopped: ${String((error as Error).stack ?? error).slice(0, 1200)}`);
  } finally {
    fs.writeFileSync(path.join(OUT, "del-77-update-results.json"), JSON.stringify({ stage: STAGE, finishedAt: new Date().toISOString(), results, observations }, null, 2));
    try { fs.copyFileSync(RECORDER, path.join(OUT, "xdg-open-calls.jsonl")); } catch { /* none */ }
    await browser?.close().catch(() => undefined);
    fs.writeFileSync(path.join(runDir, "instance.stop"), "");
    await waitFor("the instance to stop", async () => fs.existsSync(path.join(runDir, "instance.stopped")), 90_000).catch(() => undefined);
    if (instanceProc && instanceProc.exitCode === null) { try { instanceProc.kill("SIGTERM"); } catch { /* gone */ } }
    for (const child of spawned) { try { child.kill("SIGTERM"); } catch { /* gone */ } }
    pmcServer?.close();
    publisher?.closeAllConnections(); publisher?.close();
    await model?.stop().catch(() => undefined);
    await tavily?.stop().catch(() => undefined);
    const failed = Object.entries(results).filter(([, value]) => value.result === "Fail");
    console.log(`RESULT ${failed.length === 0 ? "ALL PASS" : `${failed.length} FAIL`}: ${Object.keys(results).length} checks`);
    process.exit(failed.length === 0 ? 0 : 1);
  }
};

import { execSync } from "node:child_process";
function execOwn(command: string): string {
  return execSync(command, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}
function execSession(command: string): string {
  return execSync(`/tmp/ab77-del/bin/session.sh bash -c ${JSON.stringify(command)}`, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}
void main();
