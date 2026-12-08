const items = document.querySelector("#items"),
  section = document.querySelector("#section"),
  more = document.querySelector("#more"),
  status = document.querySelector("#status");
let after = "";
async function refresh(append = false) {
  section.disabled = more.disabled = true;
  try {
    const r = await fetch(
      "/api/admin/" +
        section.value +
        "?" +
        new URLSearchParams({
          section: section.value,
          after: append ? after : "",
        }),
    );
    if (!r.ok) throw Error(String(r.status));
    const page = await r.json();
    if (!append) items.replaceChildren();
    for (const item of page.items) {
      const row = document.createElement("article"),
        heading = document.createElement("h2"),
        detail = document.createElement("p");
      heading.textContent = item.title || item.model || item.key;
      detail.textContent = item.date
        ? item.date +
          " · " +
          {
            hide: "Скрытие",
            restore: "Восстановление",
            dismiss: "Жалоба закрыта",
            block: "Блокировка",
            unblock: "Разблокировка",
            delete: "Окончательное удаление",
          }[item.action] +
          " · " +
          item.moderator
        : item.comment || item.kind;
      row.append(heading, detail);
      if (["metrics", "history"].includes(section.value)) {
        items.append(row);
        continue;
      }
      if (!item.comment && section.value === "reports") {
        const link = document.createElement("a");
        link.href = "/model/" + encodeURIComponent(item.model);
        link.textContent = "Открыть модель";
        row.append(link);
      }
      for (const [action, label] of section.value === "hidden"
        ? [
            ...(item.kind === "erasing" ? [] : [["restore", "Восстановить"]]),
            ["delete", "Удалить навсегда"],
          ]
        : section.value === "models"
          ? [["hide", "Скрыть"]]
          : section.value === "authors"
            ? [
                item.blocked
                  ? ["unblock", "Разблокировать"]
                  : ["block", "Заблокировать"],
              ]
            : [
                ["hide", "Скрыть"],
                ["dismiss", "Закрыть жалобу"],
              ]) {
        const button = document.createElement("button");
        button.textContent = label;
        button.onclick = async () => {
          if (
            action === "delete" &&
            !confirm("Удалить без возможности восстановления?")
          )
            return;
          button.disabled = true;
          try {
            const response = await fetch("/api/admin/" + section.value, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ key: item.key, action }),
            });
            if (!response.ok) throw Error(String(response.status));
            await refresh();
          } catch (e) {
            status.textContent = "Ошибка: " + e.message;
            button.disabled = false;
          }
        };
        row.append(button);
      }
      items.append(row);
    }
    after = page.next || "";
    more.hidden = !after;
    status.textContent = items.children.length ? "" : "Записей нет";
  } catch (e) {
    status.textContent = "Ошибка: " + e.message;
  } finally {
    section.disabled = more.disabled = false;
  }
}
section.onchange = () => refresh();
more.onclick = () => refresh(true);
refresh();
