const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.resolve(__dirname, "..");
const errors = [];

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const app = readJson(path.join(root, "app.json"));
for (const page of app.pages) {
  for (const ext of ["js", "json", "wxml", "wxss"]) {
    const file = path.join(root, page + "." + ext);
    if (!fs.existsSync(file)) errors.push("missing " + page + "." + ext);
  }
}
for (const tab of app.tabBar.list) {
  if (!app.pages.includes(tab.pagePath)) errors.push("tab not in pages: " + tab.pagePath);
  for (const icon of [tab.iconPath, tab.selectedIconPath]) {
    const file = path.join(root, icon);
    if (!fs.existsSync(file)) errors.push("missing icon " + icon);
    else if (fs.statSync(file).size > 40 * 1024) errors.push("icon too large " + icon);
  }
}

const data = require(path.join(root, "utils/data.js"));
const search = require(path.join(root, "utils/search.js"));
const navSource = fs.readFileSync(path.join(root, "utils/nav.js"), "utf8");
const nav = { exports: {} };
vm.runInNewContext(navSource + "\nthis.result = module.exports;", { module: nav, exports: nav.exports, require, console });
const router = nav.exports;

const samples = [
  ["马桶一直流水", "toilet-running"],
  ["空调不制热", "ac-not-hot"],
  ["墙面发霉", "wall-mold"],
  ["洗碗机不排水", "dishwasher-drain"],
  ["智能锁没电", "smart-lock-battery"]
];
for (const [query, id] of samples) {
  const hits = search.searchGuides(query).map((item) => item.id);
  if (!hits.includes(id)) errors.push("search missed " + query + " -> " + id + " got " + hits.slice(0, 5).join(","));
}

const routes = [
  ["#/g/toilet-running", "/pages/guide/guide?id=toilet-running"],
  ["#/p/heat", "/pages/plan/plan?id=heat"],
  ["#/ask/smell", "/pages/ask/ask?id=smell"],
  ["#/c/home", "/pages/category/category?id=home"],
  ["#/safety", "/pages/safety/safety"]
];
for (const [href, expected] of routes) {
  const target = router.fromHash(href);
  if (target.page !== expected) errors.push("route " + href + " -> " + JSON.stringify(target));
}
if (router.fromHash("#/plans").tab !== "/pages/plans/plans") errors.push("plans tab route failed");

const covered = new Set();
data.strategies.forEach((plan) => (plan.guides || []).forEach((id) => covered.add(id)));
data.guides.forEach((guide) => {
  if (!covered.has(guide.id)) errors.push("uncovered " + guide.id);
});

const jsFiles = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) walk(file);
    else if (name.endsWith(".js")) jsFiles.push(file);
  }
}
walk(root);
for (const file of jsFiles) {
  try {
    new vm.Script(fs.readFileSync(file, "utf8"), { filename: file });
  } catch (error) {
    errors.push(file + " " + error.message);
  }
}

console.log(JSON.stringify({
  pages: app.pages.length,
  guides: data.guides.length,
  strategies: data.strategies.length,
  errors
}, null, 2));
if (errors.length) process.exit(1);
