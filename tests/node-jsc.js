/* Lässt die Testreihen unter Node laufen statt unter JavaScriptCore (für Windows/Linux).
   Bildet die paar JSC-Funktionen nach, die die Reihen benutzen: load, read, readFile,
   print, quit. Aufruf über tests/run.sh, das Node nimmt, wenn kein JSC da ist. */
const fs = require("fs"), vm = require("vm"), pfad = require("path");
const wurzel = pfad.resolve(__dirname, "..");
process.chdir(wurzel);
const lies = d => fs.readFileSync(pfad.resolve(wurzel, d), "utf8");
globalThis.read = lies;
globalThis.readFile = lies;
globalThis.print = (...a) => console.log(a.join(" "));
globalThis.quit = c => process.exit(c || 0);
globalThis.load = d => vm.runInThisContext(lies(d), { filename: d });
const args = process.argv.slice(2);
if (args[0] === "-e") { vm.runInThisContext(args[1]); args.splice(0, 2); }
if (args[0] === "-f") args.shift();
try { load(args[0]); }
catch (e) { console.log("Abbruch: " + (e && e.stack || e)); process.exit(1); }
