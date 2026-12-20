const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const source = path.resolve(root, "../repair-guide/js/data.js");
const target = path.resolve(root, "utils/data.js");
const raw = fs.readFileSync(source, "utf8").replace(/^\uFEFF/, "");
if (!raw.startsWith("window.REPAIR_DATA")) {
  throw new Error("repair-guide/js/data.js must start with window.REPAIR_DATA");
}
const next = raw.replace(/^window\.REPAIR_DATA/, "module.exports");
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, next);
console.log("synced", target);
