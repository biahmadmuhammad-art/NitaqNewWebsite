import type { Locale } from "@/i18n/config";
import type { ContactContent, ServiceItem } from "@/content/home";
import { LiquidLogo } from "@/components/layout/LiquidLogo";
import { asset } from "@/lib/assets";
import { ContactRibbons } from "./ContactRibbons";
import styles from "./contact.module.css";

// The last screen: a big call to talk (WhatsApp first, email second) with the spellbook's ribbons
// rising behind it.
export function Contact({ content }: { content: ContactContent }) {
  const wa = `https://wa.me/${content.whatsapp}?text=${encodeURIComponent(content.whatsappMessage)}`;
  return (
    <section
      id="contact"
      className={styles.contact}
      aria-labelledby="contact-title"
    >
      <ContactRibbons />
      <p className={styles.eyebrow}>{content.eyebrow}</p>
      <h2 id="contact-title" className={styles.title}>
        {content.title}
      </h2>
      <p className={styles.text}>{content.text}</p>
      <div className={styles.actions}>
        <a
          className={styles.whatsapp}
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.waIcon}>
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.6-.3z" />
          </svg>
          {content.whatsappLabel}
        </a>
        <span className={styles.or}>{content.emailLabel}</span>
        <a className={styles.email} href={`mailto:${content.email}`}>
          {content.email}
        </a>
      </div>
    </section>
  );
}

// The footer, after <main> (after the Sol'ace layout, in our colours): four columns of links
// under thin rules, then the wordmark across the whole width, liquid under the pointer, then the
// last line.
export function SiteFooter({
  lang,
  content,
  services,
  switcher,
}: {
  lang: Locale;
  content: ContactContent;
  services: ServiceItem[];
  switcher: React.ReactNode;
}) {
  const wa = `https://wa.me/${content.whatsapp}?text=${encodeURIComponent(content.whatsappMessage)}`;
  const f = content.footer;
  return (
    <footer className={styles.footer}>
      <nav
        className={styles.cols}
        aria-label={lang === "ar" ? "روابط الموقع" : "Site links"}
      >
        <div className={styles.col}>
          <h2 className={styles.colTitle}>{f.studio}</h2>
          <ul>
            {content.nav.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.col}>
          <h2 className={styles.colTitle}>{f.services}</h2>
          <ul className={styles.two}>
            {services.map((s) => (
              <li key={s.id}>
                <a href="#services">{s.name}</a>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.col}>
          <h2 className={styles.colTitle}>{f.follow}</h2>
          <ul>
            {content.socials.map((s) => (
              <li key={s.name}>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.col}>
          <h2 className={styles.colTitle}>{f.contact}</h2>
          <ul>
            <li>
              <a href={wa} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </li>
            <li>
              <a href={`mailto:${content.email}`}>{content.email}</a>
            </li>
            <li className={styles.switch}>{switcher}</li>
          </ul>
        </div>
      </nav>
      <div className={styles.mark}>
        {/* English wordmark in both languages, by decision. */}
        <div className={styles.markBox}>
          <LiquidLogo src={asset("/brand/nitaq-wordmark-lime.svg")} alt="Nitaq" />
        </div>
      </div>
      <div className={styles.foot}>
        <span>
          © {new Date().getFullYear()} Nitaq · {content.rights}
        </span>
        <span className={styles.made}>{f.made}</span>
        <a className={styles.top} href="#main">
          {content.backToTop} <span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  );
}
