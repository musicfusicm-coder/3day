import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const { version } = JSON.parse(readFileSync("package.json", "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(version))
  throw Error("Expected a stable semantic version");
const tags = git(
  "tag",
  "--merged",
  "HEAD",
  "--sort=-version:refname",
  "--list",
  "v*",
).split("\n");
const prev = tags.find(
  (t) => /^v\d+\.\d+\.\d+$/.test(t) && t !== "v" + version,
);
console.log(
  "## v" +
    version +
    "\n\n" +
    git(
      "log",
      "--first-parent",
      "--format=- %s (%h)",
      prev ? prev + "..HEAD" : "HEAD",
    ),
);
