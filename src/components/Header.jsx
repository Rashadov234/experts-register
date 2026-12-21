import { Link, useLocation } from 'react-router-dom';
import { totalsOf } from '../hooks/useRegisterData.js';
import { LANGUAGES, pathWithoutLanguage, useI18n } from '../i18n/i18n.js';
import { CHART_ICONS } from './icons.jsx';

/**
 * The sub-pages, shown as cards in the hero.
 * `to` is a route in App.jsx (without the language); `key` names its texts in src/i18n/*.json
 * (header.pages.<key>.title and .description); `strip` is the colour of the card's top edge;
 * `count` picks the register total shown in the description.
 */
const PAGE_LINKS = [
  { to: '/find', key: 'find', strip: 'var(--accent)', count: (totals) => totals.names },
  { to: '/after-print', key: 'afterPrint', strip: 'var(--red)', count: (totals) => totals.events },
  { to: '/archive', key: 'archive', strip: 'var(--purple)', count: (totals) => totals.decisions },
];

/** The navy strip at the top of every page, with the link to the same page in the other language. */
function TopStrip() {
  const { lang, t } = useI18n();
  const { pathname, search, hash } = useLocation();
  const other = lang === 'en' ? 'ar' : 'en';
  const page = pathWithoutLanguage(pathname);

  return (
    <div className="strip">
      <div className="wrap strip-inner">
        <Link
          className="langswitch"
          to={`/${other}${page}${search}${hash}`}
          lang={other}
          hrefLang={other}
          title={t('language.switchLabel')}
        >
          {LANGUAGES[other].name}
        </Link>
      </div>
    </div>
  );
}

export function Hero({ register }) {
  const { t, path } = useI18n();
  const totals = totalsOf(register);

  return (
    <header className="hero">
      <TopStrip />
      {/* Two columns: the title on the left, the page cards stacked on the right (one column on phones). */}
      <div className="wrap">
        <div className="hero-text">
          <h1>{t('meta.title')}</h1>
        </div>
        <nav className="pagelinks" aria-label={t('header.pagesLabel')}>
          {PAGE_LINKS.map((link) => (
            <Link key={link.to} className="pagelink" to={path(link.to)} style={{ '--s': link.strip }}>
              <b>{t(`header.pages.${link.key}.title`)}</b>
              <span>{t(`header.pages.${link.key}.description`, { count: link.count(totals) })}</span>
              <span className="open">{t('header.openPage')}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

/**
 * Shortcuts to the three charts on the main page, shown under the hero.
 * `href` is the chart section's id; clicking scrolls down to it.
 */
const CHART_LINKS = [
  { href: '#crowd', key: 'names', icon: CHART_ICONS.names },
  { href: '#years', key: 'timeline', icon: CHART_ICONS.timeline },
  { href: '#branches', key: 'branches', icon: CHART_ICONS.branches },
];

export function ChartLinks() {
  const { t } = useI18n();
  return (
    <nav className="wrap chartlinks" aria-label={t('header.chartsLabel')}>
      {CHART_LINKS.map((link) => (
        <a key={link.href} className="chartlink" href={link.href}>
          <span className="chartlink-title">{t(`header.charts.${link.key}`)}</span>
          <span className="chartlink-icon" aria-hidden="true">
            {link.icon}
          </span>
        </a>
      ))}
    </nav>
  );
}

/**
 * The top of a sub-page: the navy strip, then a "Back" button and a breadcrumb trail
 * that starts at the main page. `title` is the current page's name.
 */
export function SubpageHeader({ title }) {
  const { t, path, arrows } = useI18n();
  return (
    <>
      <TopStrip />
      <nav className="wrap crumbs" aria-label={t('header.breadcrumb')}>
        <Link className="crumbs-back" to={path('/')}>
          <span aria-hidden="true">{arrows.back}</span> {t('header.back')}
        </Link>
        <ol>
          <li>
            <Link to={path('/')}>{t('meta.title')}</Link>
          </li>
          <li aria-current="page">{title}</li>
        </ol>
      </nav>
    </>
  );
}
