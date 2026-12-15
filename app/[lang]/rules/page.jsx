import { locales, pick } from "../../../public/i18n.js";
export const generateStaticParams = () => locales.map((lang) => ({ lang }));
const sections = [
  [
    "privacy",
    ["Конфиденциальность", "Privacy", "Գաղտնիություն"],
    [
      "3Day хранит хеш идентификатора аккаунта, профиль, модели, комментарии, отзывы, избранное, жалобы и запросы подтверждения покупки. Профили, модели, комментарии и отзывы публичны. Email продавца доступен вошедшим посетителям по запросу. Продавец видит указанный покупателем номер заказа.",
      "3Day stores a hashed account identifier, profile, models, comments, reviews, favorites, reports and purchase confirmation requests. Profiles, models, comments and reviews are public. Signed-in visitors can request the seller’s email. Sellers can see the order reference supplied by the buyer.",
      "3Day-ը պահում է հաշվի նույնացուցչի հեշը, պրոֆիլը, մոդելները, մեկնաբանությունները, գնահատականները, ընտրվածները, բողոքները և գնման հաստատման հարցումները։ Պրոֆիլները, մոդելները, մեկնաբանությունները և գնահատականները հրապարակային են։ Մուտք գործած այցելուն կարող է պահանջել վաճառողի էլ․ փոստը։ Վաճառողը տեսնում է գնորդի նշած պատվերի համարը։",
    ],
  ],
  [
    "terms",
    [
      "Условия и правила публикации",
      "Terms and publishing rules",
      "Պայմաններ և հրապարակման կանոններ",
    ],
    [
      "Публикуйте только работы, на которые у вас есть права. Запрещены модели оружия, материалы 18+ и использование чужих брендов без разрешения. Покупка и выдача платного файла согласуются с продавцом либо проходят во внешнем магазине. Проверьте итоговую валюту, цену и условия возврата до оплаты.",
      "Publish only work you have permission to license. Weapon models, adult content and unauthorized use of brands are prohibited. Paid files and purchases are handled by the seller or external store. Check the final currency, price and refund terms before paying.",
      "Հրապարակեք միայն այն աշխատանքները, որոնց համար կարող եք լիցենզիա տրամադրել։ Արգելվում են զենքի մոդելները, 18+ նյութերը և ապրանքանիշերի չարտոնված օգտագործումը։ Վճարովի ֆայլի տրամադրումը և վճարումը կազմակերպում է վաճառողը կամ արտաքին խանութը։ Նախքան վճարելը ստուգեք արժույթը, գինը և վերադարձի պայմանները։",
    ],
  ],
  [
    "licenses",
    ["Лицензии моделей", "Model licenses", "Մոդելների լիցենզիաներ"],
    [
      "Личная лицензия разрешает изготовление изделий для себя. Коммерческая также разрешает продажу изготовленных физических изделий. Обе запрещают распространение цифрового файла. Для CC BY 4.0 действуют условия Creative Commons по ссылке ниже. Для старых работ без лицензии запросите разрешение автора.",
      "Personal use permits making products for yourself. Commercial use also permits selling finished physical products. Both prohibit distributing the digital file. For CC BY 4.0 see the Creative Commons terms below. Ask the author for permission on older listings without a license.",
      "Անձնական լիցենզիան թույլ է տալիս պատրաստել իրեր սեփական օգտագործման համար։ Առևտրայինը թույլ է տալիս նաև վաճառել պատրաստված ֆիզիկական իրերը։ Երկուսն էլ արգելում են թվային ֆայլի տարածումը։ CC BY 4.0-ի պայմանները ներկայացված են ստորև։ Հին հրապարակումների համար լիցենզիայի բացակայության դեպքում դիմեք հեղինակին։",
    ],
  ],
  [
    "reports",
    ["Жалобы и связь", "Reports and contact", "Բողոքներ և կապ"],
    [
      "Войдите и нажмите «Пожаловаться» у модели или комментария. Для обращения по авторским правам подготовьте ссылку на публикацию, ссылку на оригинал и описание ваших прав.",
      "Sign in and select Report on a model or comment. For copyright claims, include the listing URL, the original work and an explanation of your rights.",
      "Մուտք գործեք և մոդելի կամ մեկնաբանության մոտ ընտրեք «Բողոքել»։ Հեղինակային իրավունքի հարցերով պատրաստեք հրապարակման և բնօրինակի հղումները և ձեր իրավունքների նկարագրությունը։",
    ],
  ],
];
export default async function Rules({ params }) {
  const { lang } = await params;
  const email = process.env.STUDIO_CONTACT_EMAIL;
  const base = "/" + lang + "/";
  return (
    <>
      <header className="siteHeader">
        <a className="brandLockup" href={base} aria-label="3Day 3D Studio">
          <span className="brand">3Day</span>
          <span className="brandSub">3D STUDIO · DAVIT</span>
        </a>
        <nav aria-label="Primary">
          <a href={base + "work/"}>
            {pick(["Проекты", "Work", "Նախագծեր"], lang)}
          </a>
          <a href={base + "market/"}>
            {pick(["3D-модели", "3D models", "3D մոդելներ"], lang)}
          </a>
          <a href={base + "studio/"}>
            {pick(["3D-мастерская", "Studio", "3D ստուդիա"], lang)}
          </a>
          <a href={base + "jobs/"}>
            {pick(["Вакансии", "Jobs", "Աշխատանք"], lang)}
          </a>
          <a href={base + "rules/"} aria-current="page">
            {pick(["Правила", "Rules", "Կանոններ"], lang)}
          </a>
        </nav>
      </header>
      <main
        style={{
          maxWidth: "54rem",
          margin: "3.5rem auto",
          padding: "0 1.5rem",
          lineHeight: 1.65,
        }}
      >
        <div className="kicker" style={{ marginBottom: 14 }}>
          <i />
          3Day / LEGAL &amp; POLICIES
        </div>
        <h1
          style={{
            fontSize: "clamp(34px, 4.5vw, 56px)",
            textTransform: "uppercase",
            letterSpacing: "-0.04em",
          }}
        >
          {pick(
            ["Правила площадки", "Marketplace policies", "Հարթակի կանոններ"],
            lang,
          )}
        </h1>
        {sections.map(([id, title, body]) => (
          <section
            key={id}
            id={id}
            style={{
              marginTop: "2rem",
              padding: "24px",
              border: "1px solid var(--line)",
              background: "var(--surface)",
            }}
          >
            <h2 style={{ fontSize: 22, marginBottom: 12 }}>
              {pick(title, lang)}
            </h2>
            <p style={{ color: "var(--mute)" }}>{pick(body, lang)}</p>
            {id === "licenses" && (
              <a
                className="textlink"
                style={{ marginTop: 12 }}
                href="https://creativecommons.org/licenses/by/4.0/"
              >
                Creative Commons Attribution 4.0 →
              </a>
            )}
            {id === "reports" && email && (
              <a
                className="textlink"
                style={{ marginTop: 12 }}
                href={"mailto:" + email}
              >
                {email}
              </a>
            )}
          </section>
        ))}
      </main>
      <footer className="siteFooter">
        <div className="footerMain">
          <a className="brandLockup" href={base}>
            <span className="brand">3Day</span>
            <span className="brandSub">3D DESIGNER &amp; MARKETPLACE</span>
          </a>
          <div className="footerLinks">
            <a href={base + "work/"}>
              {pick(["Проекты", "Work", "Նախագծեր"], lang)}
            </a>
            <a href={base + "market/"}>
              {pick(["3D-модели", "3D models", "3D մոդելներ"], lang)}
            </a>
            <a href={base + "studio/"}>
              {pick(["3D-мастерская", "Studio", "3D ստուդիա"], lang)}
            </a>
            <a href={base + "jobs/"}>
              {pick(["Вакансии", "Jobs", "Աշխատանք"], lang)}
            </a>
          </div>
        </div>
        <div className="footerBottom">
          <span>© 2026 3Day 3D Studio</span>
          <div className="footerLegal">
            <a href="#privacy">
              {pick(["Конфиденциальность", "Privacy", "Գաղտնիություն"], lang)}
            </a>
            <a href="#terms">{pick(["Условия", "Terms", "Պայմաններ"], lang)}</a>
            <a href="#licenses">
              {pick(["Лицензии", "Licenses", "Լիցենզիաներ"], lang)}
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
