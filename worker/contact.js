// One rolling window per authenticated account, shared by every listing.
const hour = 3600000;
export async function contactAllowance(bucket, profile, now = Date.now()) {
  const key = "contact-limit/" + profile;
  for (let attempt = 0; attempt < 16; attempt++) {
    const record = await bucket.get(key);
    const recent = (record ? await record.json() : []).filter(
      (time) => time > now - hour,
    );
    if (recent.length >= 10)
      return Math.max(1, Math.ceil((Math.min(...recent) + hour - now) / 1000));
    recent.push(now);
    const onlyIf = record
      ? { etagMatches: record.etag }
      : new Headers({ "If-None-Match": "*" });
    if (await bucket.put(key, JSON.stringify(recent), { onlyIf })) return 0;
  }
  return 1;
}
