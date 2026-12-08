import { readAPI } from "./api-read.js";
export function communityUI({ lang, T, E, cover, price, showActions, all }) {
  const t = (ru, hy, en) => ({ ru, hy, en })[lang],
    modelURL = (id) => "/model/" + encodeURIComponent(id) + "?lang=" + lang,
    authorURL = (id) => "/u/" + encodeURIComponent(id) + "?lang=" + lang;
  const link = (label, url) => {
    const a = E("a", label, "socialLink");
    a.href = url;
    return a;
  };
  const action = (label, fn) => {
    const b = E("button", label);
    b.type = "button";
    b.onclick = fn;
    return b;
  };
  const field = (label, multi = false) => {
    const input = E(multi ? "textarea" : "input");
    input.placeholder = label;
    input.setAttribute("aria-label", label);
    input.required = true;
    return input;
  };
  const request = async (path, body) => {
    const r = await readAPI(
      "/api/community/" + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {},
    );
    if (!r.ok)
      throw Error(
        r.status === 401
          ? T("auth")
          : r.status === 429
            ? t("Достигнут лимит", "Սահմանաչափը սպառվել է", "Limit reached")
            : T("storage"),
      );
    return r.json();
  };
  const share = () =>
    action(t("Поделиться", "Կիսվել", "Share"), async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        note.textContent = t(
          "Ссылка скопирована",
          "Հղումը պատճենված է",
          "Link copied",
        );
      } catch {
        note.textContent = location.href;
      }
    });
  let note;
  function page(title, crumbs = []) {
    const root = E("article", null, "socialPage wrap");
    const serverTitle =
      document.getElementById("detailIntro") && document.title;
    document.querySelector("main").replaceChildren(root);
    document.title = serverTitle || title + " · 3Day";
    note = E("p", null, "info");
    note.setAttribute("role", "status");
    const navTrail = E("nav", null, "breadcrumbs");
    navTrail.setAttribute("aria-label", "Breadcrumb");
    navTrail.append(link(T("title"), "/" + lang + "/market/"));
    for (const [label, href] of crumbs) {
      navTrail.append(E("span", "/"));
      navTrail.append(href ? link(label, href) : E("span", label));
    }
    root.append(navTrail, E("h1", title), note);
    return root;
  }
  function card(m) {
    const a = link("", modelURL(m.id));
    a.className = "card";
    const img = E("img");
    img.src = cover(m);
    img.alt = m.title;
    a.append(img, E("aside", m.title + " · " + price(m)));
    return a;
  }
  const stars = (r) => "★".repeat(r.stars) + "☆".repeat(5 - r.stars);
  function feedback(r) {
    const box = E("article", null, "message");
    box.append(
      E("b", r.name + " · " + stars(r)),
      E("p", r.text),
      E(
        "small",
        t(
          "Покупку подтвердил продавец",
          "Գնումը հաստատել է վաճառողը",
          "Purchase confirmed by seller",
        ) +
          " · " +
          new Date(r.time).toLocaleDateString(lang),
      ),
    );
    return box;
  }
  function score(r) {
    return r.length
      ? "★ " +
          (r.reduce((s, x) => s + x.stars, 0) / r.length).toFixed(1) +
          " / 5 · " +
          r.length +
          " " +
          t("отз.", "կարծիք", "reviews")
      : t(
          "Пока нет отзывов покупателей",
          "Գնորդների կարծիքներ դեռ չկան",
          "No buyer reviews yet",
        );
  }
  async function author(id) {
    const models = all().filter((m) => m.profile === id);
    if (!models.length) {
      page(T("no"));
      return;
    }
    const root = page(models[0].author),
      hero = E("section"),
      tabs = E("div", null, "toolbar"),
      results = E("div");
    root.append(hero, share(), tabs, results);
    let reviews = [],
      active = 0;
    function draw(which) {
      active = which;
      results.replaceChildren();
      if (which === 2) {
        results.append(E("h2", score(reviews)));
        reviews.forEach((r) =>
          results.append(link(r.title, modelURL(r.id)), feedback(r)),
        );
        return;
      }
      const grid = E("div", null, "grid");
      for (const m of models.filter((m) => which === 0 || m.mode === "paid"))
        grid.append(card(m));
      results.append(grid.children.length ? grid : E("p", T("no")));
    }
    [T("portfolio"), T("paid"), t("Отзывы", "Կարծիքներ", "Reviews")].forEach(
      (s, i) => tabs.append(action(s, () => draw(i))),
    );
    draw(0);
    try {
      const bio = await request("bio?profile=" + id);
      hero.append(
        E(
          "p",
          bio.bio || [...new Set(models.map((m) => T(m.category)))].join(" · "),
        ),
        E("p", bio.software || ""),
      );
      if (bio.contact)
        hero.append(link(t("Связаться", "Կապվել", "Contact"), bio.contact));
      if (bio.mine) {
        const edit = action(
          t("Редактировать профиль", "Խմբագրել պրոֆիլը", "Edit profile"),
          () => {
            edit.disabled = true;
            const f = E("form");
            const fields = ["bio", "software", "contact"].map((k, i) => {
              const x = field(
                [T("desc"), t("Программы", "Ծրագրեր", "Software"), "https://…"][
                  i
                ],
                i === 0,
              );
              x.required = false;
              x.value = bio[k] || "";
              f.append(x);
              return x;
            });
            f.append(E("button", T("publish")));
            f.onsubmit = async (e) => {
              e.preventDefault();
              try {
                await request(
                  "bio?profile=" + id,
                  Object.fromEntries(
                    ["bio", "software", "contact"].map((k, i) => [
                      k,
                      fields[i].value,
                    ]),
                  ),
                );
                author(id);
              } catch (err) {
                note.textContent = err.message;
              }
            };
            hero.append(f);
          },
        );
        hero.append(edit);
      }
      for (const m of models.filter((m) => m.mode === "paid")) {
        let cursor;
        do {
          const data = await request(
            m.id + "?reviews=" + encodeURIComponent(cursor || ""),
          );
          cursor = data.nextReviews;
          reviews.push(
            ...data.reviews.map((r) => ({ ...r, title: m.title, id: m.id })),
          );
        } while (cursor);
      }
      hero.append(E("p", score(reviews)));
      if (active === 2) draw(2);
    } catch (err) {
      note.textContent = err.message;
    }
  }
  async function model(m) {
    const root = page(m.title, [
        [T(m.category), "/" + lang + "/market/"],
        [m.title, null],
      ]),
      grid = E("div", null, "productGrid"),
      mediaWrap = E("div", null, "mediaWrap"),
      img = E("img"),
      heartBtn = E(
        "button",
        "♡ " + t("Сохранить", "Պահպանել", "Save"),
        "heartBadge",
      ),
      side = E("div");
    heartBtn.type = "button";
    heartBtn.setAttribute("aria-pressed", "false");
    heartBtn.title = t(
      "Двойной клик по изображению сохраняет работу",
      "Կրկնակի սեղմումը պահպանում է աշխատանքը",
      "Double-click image to save work",
    );
    img.src = cover(m);
    img.alt = m.title;
    mediaWrap.append(img, heartBtn);
    const commerce = E("div", null, "actions");
    showActions(m, commerce);
    commerce.append(share());
    side.append(
      link(m.author, authorURL(m.profile)),
      E("p", m.description),
      E(
        "p",
        [T(m.category), m.format.toUpperCase(), price(m)]
          .filter(Boolean)
          .join(" · "),
      ),
      commerce,
    );
    grid.append(mediaWrap, side);
    root.append(grid);
    const panel = E("section");
    root.append(panel);
    let commentCursor = "",
      reviewCursor = "";
    async function draw() {
      let s;
      try {
        s = await request(
          m.id +
            "?" +
            new URLSearchParams({
              comments: commentCursor,
              reviews: reviewCursor,
            }),
        );
      } catch (err) {
        panel.replaceChildren(E("p", err.message), action(T("retry"), draw));
        return;
      }
      panel.replaceChildren();
      commerce
        .querySelectorAll(".memberAction,.ownerActions")
        .forEach((el) => el.remove());
      const send = async (data) => {
        try {
          await request(m.id, data);
          note.textContent = "";
          await draw();
          return true;
        } catch (err) {
          note.textContent = err.message;
          return false;
        }
      };
      if (!m.builtIn && s.signedIn) {
        const api = "/api/models/" + m.id;
        if (s.owner) {
          const menu = E("details", null, "ownerActions"),
            toggle = E("summary", "⋯"),
            entries = E("div");
          toggle.setAttribute(
            "aria-label",
            t("Действия автора", "Հեղինակի գործողություններ", "Author actions"),
          );
          menu.append(toggle, entries);
          commerce.append(menu);
          entries.onclick = () => {
            menu.open = false;
          };
          entries.append(
            action(
              t("Редактировать модель", "Խմբագրել մոդելը", "Edit model"),
              () => {
                const f = E("form"),
                  title = field(T("name")),
                  desc = field(T("desc"), true);
                title.value = m.title;
                desc.value = m.description;
                desc.required = false;
                f.append(
                  title,
                  desc,
                  E("button", t("Сохранить", "Պահպանել", "Save")),
                );
                f.onsubmit = async (e) => {
                  e.preventDefault();
                  const r = await readAPI(api, {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title: title.value,
                      description: desc.value,
                    }),
                  });
                  if (r.ok) location.reload();
                  else note.textContent = T("fields");
                };
                panel.prepend(f);
                title.focus();
              },
            ),
            action(
              t("Удалить модель", "Ջնջել մոդելը", "Delete model"),
              () => {
                const confirmBox = E("div", null, "authBanner");
                confirmBox.append(
                  E(
                    "span",
                    t(
                      "Удалить публикацию и её файлы?",
                      "Ջնջե՞լ հրապարակումն ու ֆայլերը։",
                      "Delete this listing and its files?",
                    ),
                  ),
                );
                const yesBtn = action(
                  t("Подтвердить удаление", "Հաստատել ջնջումը", "Confirm delete"),
                  async () => {
                    const r = await readAPI(api, { method: "DELETE" });
                    if (r.ok) location.href = "/" + lang + "/market/";
                    else note.textContent = T("storage");
                  },
                );
                const cancelBtn = action(T("close"), () => confirmBox.remove());
                confirmBox.append(yesBtn, cancelBtn);
                panel.prepend(confirmBox);
              },
            ),
          );
        } else
          panel.append(
            action(
              t(
                "Пожаловаться на модель",
                "Բողոքել մոդելի մասին",
                "Report model",
              ),
              async () => {
                const r = await readAPI(api + "/report", { method: "POST" });
                note.textContent = r.ok
                  ? t(
                      "Жалоба отправлена",
                      "Բողոքն ուղարկված է",
                      "Report submitted",
                    )
                  : T("storage");
              },
            ),
          );
      }
      const toggleSavedState = async () => {
        if (!s.signedIn) {
          note.textContent = T("signInPrompt");
          return;
        }
        await send({ act: "save", value: !s.saved });
      };
      heartBtn.setAttribute("aria-pressed", String(Boolean(s.saved)));
      heartBtn.textContent = s.saved
        ? "♥ " + t("Сохранено", "Պահված է", "Saved")
        : "♡ " + t("Сохранить", "Պահպանել", "Save");
      heartBtn.onclick = toggleSavedState;
      img.ondblclick = toggleSavedState;
      if (s.signedIn) {
        const save = action(
          s.saved
            ? t(
                "Убрать из сохранённых",
                "Հեռացնել պահվածներից",
                "Remove bookmark",
              )
            : t("Сохранить работу", "Պահպանել աշխատանքը", "Save work"),
          () => send({ act: "save", value: !s.saved }),
        );
        save.className = "memberAction";
        commerce.append(save);
      } else {
        const signBanner = E("div", null, "authBanner");
        const signLink = link(
          T("sign"),
          "/signin-with-chatgpt?return_to=" +
            encodeURIComponent(location.pathname + location.search),
        );
        signBanner.append(E("span", T("signInPrompt")), signLink);
        panel.append(signBanner);
      }
      panel.append(
        E(
          "h2",
          t(
            "Вопросы и обсуждение",
            "Հարցեր և քննարկում",
            "Questions and discussion",
          ),
        ),
      );
      const thread = E("div"),
        composer = E("form"),
        who = field(t("Ваше имя", "Ձեր անունը", "Your name")),
        text = field(
          t(
            "Задать вопрос об этой модели…",
            "Հարց այս մոդելի մասին…",
            "Ask about this model…",
          ),
          true,
        ),
        context = E("p"),
        submit = E("button", t("Отправить", "Ուղարկել", "Post"));
      who.maxLength = 64;
      text.maxLength = 1800;
      who.value = localStorage.getItem("3day.display") || "";
      let parent = "",
        editing = "";
      const qp = new URLSearchParams(location.search),
        angle = qp.get("angle")?.split(",").map(Number);
      const nameLabel = E("label", who.placeholder),
        questionLabel = E(
          "label",
          t("Вопрос о модели", "Հարց մոդելի մասին", "Question about the model"),
        );
      who.removeAttribute("placeholder");
      nameLabel.append(who);
      questionLabel.append(text);
      composer.append(context, nameLabel, questionLabel);
      if (angle?.length === 3)
        composer.append(
          E(
            "p",
            t("Прикреплён ракурс", "Տեսանկյունը կցված է", "Viewpoint attached"),
          ),
        );
      composer.append(submit);
      composer.onsubmit = async (e) => {
        e.preventDefault();
        submit.disabled = true;
        localStorage.setItem("3day.display", who.value);
        if (
          !(await send({
            act: editing ? "edit" : "post",
            id: editing,
            parent,
            text: text.value,
            name: who.value,
            angle,
          }))
        )
          submit.disabled = false;
      };
      panel.append(thread);
      if (s.signedIn) panel.append(composer);
      else
        panel.append(
          link(
            T("sign"),
            "/signin-with-chatgpt?return_to=" +
              encodeURIComponent(location.pathname + location.search),
          ),
        );
      for (const c of s.comments) {
        const row = E("article", null, "message"),
          p = s.comments.find((x) => x.id === c.parent);
        if (p)
          row.append(E("small", "↳ " + p.name + " · " + p.text.slice(0, 80)));
        row.append(
          E("b", c.name + (c.author ? " · " + T("author") : "")),
          E("p", c.text),
          E("small", new Date(c.time).toLocaleString(lang)),
        );
        if (c.angle)
          row.append(
            link(
              t("Открыть ракурс", "Բացել տեսանկյունը", "Open viewpoint"),
              "/" +
                lang +
                "/studio/?model=" +
                m.id +
                "&angle=" +
                c.angle.join(","),
            ),
          );
        if (s.signedIn) {
          const edit = (isEdit) => {
            parent = isEdit ? "" : c.id;
            editing = isEdit ? c.id : "";
            context.textContent = (isEdit ? "✎ " : "↳ ") + c.name;
            text.value = isEdit ? c.text : "";
            text.focus();
          };
          row.append(
            action(t("Ответить", "Պատասխանել", "Reply"), () => edit(false)),
          );
          if (c.mine)
            row.append(
              action(t("Изменить", "Խմբագրել", "Edit"), () => edit(true)),
            );
          else
            row.append(
              action(t("Пожаловаться", "Բողոքել", "Report"), async (e) => {
                if (await send({ act: "report", id: c.id }))
                  note.textContent = t(
                    "Жалоба отправлена",
                    "Բողոքն ուղարկված է",
                    "Report submitted",
                  );
              }),
            );
        }
        if (c.mine || s.owner)
          row.append(
            action(t("Удалить", "Ջնջել", "Delete"), async () => {
              if (
                confirm(
                  t(
                    "Удалить комментарий?",
                    "Ջնջե՞լ մեկնաբանությունը։",
                    "Delete comment?",
                  ),
                )
              )
                await send({ act: "remove", id: c.id });
            }),
          );
        thread.append(row);
      }
      panel.append(
        E(
          "h2",
          t("Отзывы покупателей", "Գնորդների կարծիքներ", "Buyer reviews"),
        ),
        E(
          "p",
          s.rating?.count
            ? "★ " + s.rating.average.toFixed(1) + " · " + s.rating.count
            : score(s.reviews),
        ),
      );
      s.reviews.forEach((r) => panel.append(feedback(r)));
      const pager = (container, cursor, next, set) => {
        if (next)
          container.append(
            action(T("more"), () => {
              set(next);
              draw();
            }),
          );
        if (cursor)
          container.append(
            action(t("К последним", "Դեպի վերջինները", "Show newest"), () => {
              set("");
              draw();
            }),
          );
      };
      pager(thread, commentCursor, s.nextComments, (v) => (commentCursor = v));
      pager(panel, reviewCursor, s.nextReviews, (v) => (reviewCursor = v));
      if (m.mode === "paid" && s.signedIn && !s.owner) {
        const f = E("form"),
          name = field(T("author")),
          msg = field(
            s.order === "confirmed"
              ? t("Ваш отзыв", "Ձեր կարծիքը", "Your review")
              : t(
                  "Номер заказа (виден продавцу)",
                  "Պատվերի համարը (տեսանելի է վաճառողին)",
                  "Order reference (visible to seller)",
                ),
          );
        name.placeholder = who.placeholder;
        name.value = who.value;
        const rating = E("select");
        for (let i = 5; i >= 1; i--) rating.add(new Option(i + " ★", i));
        f.append(name, msg);
        if (s.order === "confirmed") f.append(rating);
        f.append(
          E(
            "button",
            s.order === "confirmed"
              ? t("Оценить покупку", "Գնահատել գնումը", "Rate purchase")
              : t(
                  "Запросить подтверждение покупки",
                  "Խնդրել գնումը հաստատել",
                  "Request purchase confirmation",
                ),
          ),
        );
        f.onsubmit = async (e) => {
          e.preventDefault();
          await send({
            act: s.order === "confirmed" ? "review" : "request",
            stars: +rating.value,
            name: name.value,
            text: msg.value,
            reference: msg.value,
          });
        };
        panel.append(
          s.order === "pending"
            ? E(
                "p",
                t(
                  "Ожидает подтверждения продавца",
                  "Սպասում է վաճառողի հաստատմանը",
                  "Awaiting seller confirmation",
                ),
              )
            : f,
        );
      }
      for (const o of s.requests)
        panel.append(
          E("p", o.name + " · " + o.reference),
          action(
            t("Подтвердить покупку", "Հաստատել գնումը", "Confirm sale"),
            () => send({ act: "confirm", user: o.user }),
          ),
        );
    }
    await draw();
  }
  async function library() {
    const root = page(t("Мой кабинет", "Իմ էջը", "My account"));
    try {
      const me = await request("me");
      const models = new Map(all().map((m) => [m.id, m]));
      const missing = [...new Set([...me.saved, ...me.inbox])].filter(
        (id) => !models.has(id),
      );
      for (let i = 0; i < missing.length; i += 32) {
        const res = await fetch(
          "/api/models?ids=" +
            encodeURIComponent(missing.slice(i, i + 32).join(",")),
        );
        if (!res.ok) throw Error(T("storage"));
        for (const m of (await res.json()).models) models.set(m.id, m);
      }
      for (const [title, ids] of [
        [
          t("Сохранённые работы", "Պահված աշխատանքներ", "Saved works"),
          me.saved,
        ],
        [
          t(
            "Обсуждения с новыми сообщениями",
            "Քննարկումներ՝ նոր հաղորդագրություններով",
            "Discussion activity",
          ),
          me.inbox,
        ],
      ]) {
        root.append(E("h2", title));
        const grid = E("div", null, "grid");
        Array.from(models.values())
          .filter((m) => ids.includes(m.id))
          .forEach((m) => grid.append(card(m)));
        root.append(grid.children.length ? grid : E("p", "—"));
      }
    } catch (err) {
      root.append(
        E("p", err.message),
        link(
          T("sign"),
          "/signin-with-chatgpt?return_to=" +
            encodeURIComponent(location.pathname + location.search),
        ),
      );
    }
  }
  return { author, model, library, modelURL, authorURL };
}
