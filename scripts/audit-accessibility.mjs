// Run against two isolated loopback builds (pre-launch and seeded community).
// Never send fixture credentials to an external site or store account contents.
import { chromium } from "playwright";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const axe = require("axe-core");
const widths = [1366, 390, 320];
const target = (port) => {
  assert.ok(Number.isInteger(port) && port > 1024 && port < 65536);
  return "http://127.0.0.1:" + port;
};
const site = target(Number(process.env.PUBLIC_PORT || 3219));
const community = target(Number(process.env.COMMUNITY_PORT || 3220));
const fixture = JSON.parse(await readFile("../backend/.local/ux-review-fixture.json","utf8"));
assert.equal(fixture.fixture, "socra-local-ux-v3-multi-goals");
const pages = ["/","/come-funziona","/community","/faq","/sicurezza","/privacy","/termini","/cookie","/login","/register","/forgot-password","/reset-password","/verify-email","/invito","/avvisi-email","/prelancio","/prelancio/condizioni","/prelancio/privacy","/prelancio/dati","/prelancio/grazie","/prelancio/revoca","/prelancio/conferma","/prelancio/completa-profilo"];
const accountPages = ["/dashboard","/competenze","/goal","/matching","/matching/mentees","/requests","/paths","/settings","/inviti","/wallet","/tour"];
const tags = ["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa","best-practice"];
const output = "output/playwright/accessibility";
const rows = [];
const browser = await chromium.launch({channel:"chrome"});
await mkdir(output,{recursive:true});
try {
 for (const width of widths) {
  const page = await browser.newPage({viewport:{width,height:width===1366?850:800},locale:"it-IT",reducedMotion:"reduce",serviceWorkers:"block"});
  await page.context().route("**/*",route=>[site,community].includes(new URL(route.request().url()).origin) ? route.continue() : route.abort());
  await page.addInitScript({path:require.resolve("axe-core/axe.min.js")});
  async function check(label) {
    await page.evaluate(async()=>{ await document.fonts.ready; });
    const data=await page.evaluate(async tags=>{
      const result = await window.axe.run(document,{runOnly:{type:"tag",values:tags},resultTypes:["violations","incomplete"]});
      return {
        route:location.pathname, skip:!!document.querySelector("a[href='#main-content']"),
        main:document.querySelectorAll("main").length, target:document.querySelectorAll("main#main-content").length,
        headings:document.querySelectorAll("h1").length,
        overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
        violations:result.violations.map(r=>({id:r.id,impact:r.impact,standard:r.tags.some(t=>/^wcag(2|21|22)aa?$/.test(t)),nodes:r.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),
        manual:result.incomplete.map(r=>r.id),
        review:result.incomplete.map(r=>({id:r.id,targets:r.nodes.map(n=>n.target)})),
      };
    },tags);
    rows.push({width,label,...data});
    if (["/accessibilita","/faq","/register","/cookie","/matching","/wallet","/settings","menu"].includes(label)) {
      await page.screenshot({path:output+"/"+width+"-"+label.replace(/^\//,"")+".png",fullPage:label!== "menu"});
    }
    if (label === "/matching") {
      const card = page.locator("[data-person-id]").first();
      await card.getByRole("link",{name:"Vedi profilo"}).focus();
      const action = card.getByRole("button",{name:"Chiedi un confronto",exact:true});
      if (await action.isEnabled({timeout:3000})) {
        for(let i=0; i<10 && !(await action.evaluate(e=>e===document.activeElement)); i++) {
          await page.keyboard.press("Tab");
        }
        assert.ok(await action.evaluate(e=>{
          const r=e.getBoundingClientRect();
          return document.activeElement===e && e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }),"matching action should receive keyboard focus and remain visible");
        await page.screenshot({path:output+"/"+width+"-matching-focus.png"});
      }
    }
    console.log(width,label,data.route,data.violations.map(v=>v.id+"("+v.nodes.length+")").join(" "), data.overflow>0?"overflow "+data.overflow:"",data.skip && !data.target?"no-skip-target":"");
  }
  async function visit(origin,path,label=path) {
    const response=await page.goto(origin+path);
    assert.ok(response.ok(),path+" HTTP "+response.status());
    // The initial session check has its own heading outside the authenticated shell.
    const heading = accountPages.includes(path) ? ".app-shell main h1" : "main h1";
    await page.locator(heading).first().waitFor();
    if (path === "/wallet") await page.locator(".wallet-tx-badge").first().waitFor();
    if (path === "/matching") await page.locator("[data-person-id]").first().waitFor();
    if (path === "/faq") await page.getByRole("tablist").waitFor();
    if (path === "/settings") await page.locator("#mentor-alert-email").waitFor({state:"attached"});
    await page.waitForLoadState("networkidle");
    await check(label);
  }
  for(const path of [...pages, "/accessibilita"]) {
    await visit(site,path);
    if(path==="/" && width<800){
      await page.getByRole("button",{name:"Apri menu",exact:true}).click();
      await check("menu");
      await page.keyboard.press("Escape");
    }
  }
  await visit(community,"/register","open-register");
  await page.goto(community+"/login");
  await page.getByLabel("Username o email",{exact:true}).fill(fixture.users.learner.username);
  await page.getByLabel("Password",{exact:true}).fill("SocraDemo2026!");
  await page.getByRole("button",{name:"Accedi",exact:true}).click();
  await page.waitForURL(community+"/dashboard");
  const user=await page.evaluate(async()=>(await (await fetch("/api/backend/auth/me")).json()).id);
  assert.equal(user,fixture.users.learner.id);
  for (const path of accountPages) {
    await visit(community,path);
    assert.equal(new URL(page.url()).pathname,path,"expected the authenticated route");
  }
  await page.close();
 }
} finally {
 await writeFile(output+"/report.json",JSON.stringify({axe:axe.version,rows},null,2));
 await browser.close();
}
assert.equal(rows.length, widths.length * (pages.length+accountPages.length+2) + widths.filter(w=>w<800).length);
if(rows.some(r=>r.violations.length || r.overflow || !r.skip || r.target!==1 || r.main!==1 || r.headings!==1)) process.exitCode=1;
