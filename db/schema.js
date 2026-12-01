import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const records = sqliteTable(
  "records",
  {
    key: text("key").primaryKey(),
    value: text("value").notNull(),
    etag: text("etag").notNull(),
    kind: text("kind").notNull(),
    model: text("model"),
    actor: text("actor"),
    created: text("created").notNull(),
    category: text("category"),
    mode: text("mode"),
    search: text("search"),
    hidden: integer("hidden").notNull().default(0),
  },
  (t) => [
    index("catalog_order").on(t.kind, t.created, t.key),
    index("author_order").on(t.kind, t.actor, t.created, t.key),
    index("model_children").on(t.model, t.kind, t.created, t.key),
  ],
);
export const migration = sqliteTable("migration", {
  name: text("name").primaryKey(),
  cursor: text("cursor").notNull(),
});

export const uploadLeases = sqliteTable(
  "upload_leases",
  {
    id: text("id").primaryKey(),
    actor: text("actor").notNull(),
    expires: integer("expires").notNull(),
  },
  (t) => [
    index("upload_actor").on(t.actor, t.expires),
    index("upload_expiry").on(t.expires),
  ],
);
export const moderationLog = sqliteTable("moderation_log", {
  id: text("id").primaryKey(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  target: text("target").notNull(),
  date: text("date").notNull(),
});
export const blockedAuthors = sqliteTable("blocked_authors", {
  actor: text("actor").primaryKey(),
});
