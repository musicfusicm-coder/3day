import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { profileId } from "../worker/http.js";

test("existing catalog ownership and moderation history survive SQL upgrades", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    const files = readdirSync("drizzle")
      .filter((name) => name.endsWith(".sql"))
      .sort();
    const apply = (name) => db.exec(readFileSync("drizzle/" + name, "utf8"));
    apply(files.shift());
    const owner = await profileId("existing-owner");
    const insert = db.prepare(
      "INSERT INTO records(key,kind,actor,value,etag,created,model) VALUES(?,?,?,?,'v1','2026-01-01','model1')",
    );
    insert.run("item", "hidden-catalog", owner, "{}");
    insert.run(
      "event",
      "moderation-log",
      owner,
      JSON.stringify({ moderator: "mod", action: "hide" }),
    );
    files.forEach(apply);
    const row = db
      .prepare("SELECT actor,hidden,etag FROM records WHERE key='item'")
      .get();
    assert.equal(row.actor, owner);
    assert.equal(row.hidden, 1);
    assert.equal(row.etag, "v1");
    const audit = db
      .prepare(
        "SELECT actor,action,target FROM moderation_log WHERE id='event'",
      )
      .get();
    assert.deepEqual(
      { ...audit },
      { actor: "mod", action: "hide", target: "model1" },
    );
    assert.equal(
      db.prepare("PRAGMA integrity_check").get().integrity_check,
      "ok",
    );
  } finally {
    db.close();
  }
});
