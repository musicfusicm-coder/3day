export const locales = ["ru", "en", "hy"];
export const pick = (values, lang) =>
  values[locales.indexOf(lang)] ?? values[0];
export function activeLocale(url = new URL(location.href)) {
  const candidate = url.pathname.split("/")[1];
  if (locales.includes(candidate)) return candidate;
  const query = url.searchParams.get("lang");
  return locales.includes(query) ? query : "ru";
}
export function localeURL(section, lang, url = new URL(location.href)) {
  url.pathname = "/" + lang + "/" + section + "/";
  url.searchParams.delete("lang");
  return url.href;
}
