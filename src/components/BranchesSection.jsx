import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { GOVERNORATE_ORDER } from '../constants/labels.js';
import { useDialogs } from '../context/DialogContext.jsx';
import { useI18n } from '../i18n/i18n.js';
import { formatNumber, governorateColor, prefersReducedMotion } from '../utils/format.js';
import { Section } from './Shared.jsx';

const TOP_TILE_COUNT = 16;
const REST_KEY = 'rest';
const SAMPLE_NAME_COUNT = 18;
const SMALL_BRANCHES_SHOWN = 60;

/** Size class of a tile by rank: the biggest branch gets the largest tile. */
function tileSizeClass(rank) {
  if (rank === 0) return 'w3 h2';
  if (rank < 4) return 'w2 h2';
  if (rank < 8) return 'w2';
  return '';
}

/** Animates layout changes with the View Transitions API where available. */
function withViewTransition(update) {
  if (document.startViewTransition && !prefersReducedMotion()) {
    document.startViewTransition(() => flushSync(update));
  } else {
    update();
  }
}

export function BranchesSection({ register }) {
  const { t, branchName, isBranchTranslated } = useI18n();
  const [openKey, setOpenKey] = useState(null);

  const branchGroups = useMemo(() => {
    if (!register) return null;
    const peopleByBranch = {};
    register.people.forEach((p) => {
      (peopleByBranch[p.branchIndex] ||= []).push(p);
    });
    const sorted = Object.entries(peopleByBranch)
      .map(([branchIndex, people]) => ({ key: branchIndex, name: register.branches[branchIndex], people }))
      .sort((a, b) => b.people.length - a.people.length);
    const top = sorted.slice(0, TOP_TILE_COUNT);
    const rest = sorted.slice(TOP_TILE_COUNT);
    return {
      top,
      rest,
      restPeople: rest.flatMap((g) => g.people),
      largest: top[0].people.length,
      topFourTotal: top.slice(0, 4).reduce((sum, g) => sum + g.people.length, 0),
    };
  }, [register]);

  const total = register?.people.length ?? 0;
  const lede = branchGroups
    ? t('branches.lede', {
        topFour: formatNumber(branchGroups.topFourTotal),
        total,
        percent: Math.round((branchGroups.topFourTotal / total) * 100),
      })
    : t('branches.ledeLoading');

  function openTile(key, element) {
    if (openKey === key) return;
    withViewTransition(() => setOpenKey(key));
    setTimeout(() => element.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  }

  function closeTile(event) {
    event.stopPropagation();
    withViewTransition(() => setOpenKey(null));
  }

  return (
    <Section id="branches" title={t('branches.title')} lede={lede}>
      <div className="mosaic">
        {branchGroups && (
          <>
            {branchGroups.top.map((group, rank) => (
              <Tile
                key={group.key}
                sizeClass={tileSizeClass(rank)}
                fillPercent={Math.max(8, (group.people.length / branchGroups.largest) * 100)}
                title={branchName(group.name)}
                subtitle={isBranchTranslated(group.name) ? group.name : null}
                count={group.people.length}
                isOpen={openKey === group.key}
                onOpen={(element) => openTile(group.key, element)}
                onClose={closeTile}
              >
                <TileDetails people={group.people} />
              </Tile>
            ))}
            <Tile
              sizeClass="w2"
              fillPercent={Math.max(8, (branchGroups.restPeople.length / branchGroups.largest) * 100)}
              title={t('branches.otherBranches', { count: branchGroups.rest.length })}
              subtitle={t('branches.otherSubtitle')}
              subtitleIsInterfaceText
              count={branchGroups.restPeople.length}
              isOpen={openKey === REST_KEY}
              onOpen={(element) => openTile(REST_KEY, element)}
              onClose={closeTile}
            >
              <TileDetails people={branchGroups.restPeople} smallBranches={branchGroups.rest} />
            </Tile>
          </>
        )}
      </div>
    </Section>
  );
}

function Tile({
  sizeClass,
  fillPercent,
  title,
  subtitle,
  subtitleIsInterfaceText,
  count,
  isOpen,
  onOpen,
  onClose,
  children,
}) {
  function handleActivate(event) {
    onOpen(event.currentTarget);
  }

  return (
    <div
      className={`tile ${sizeClass}${isOpen ? ' open' : ''}`}
      role="button"
      tabIndex={0}
      style={{ '--h': `${fillPercent}%` }}
      onClick={handleActivate}
      onKeyDown={(event) => event.key === 'Enter' && handleActivate(event)}
    >
      <span className="fill" />
      <span className="tclose" role="presentation" onClick={onClose}>
        ✕
      </span>
      <h3>{title}</h3>
      {subtitle && (
        <span className={subtitleIsInterfaceText ? 'tsub' : 'ar'}>
          {subtitle}
        </span>
      )}
      <span className="v">{formatNumber(count)}</span>
      <div className="tdet">{isOpen && children}</div>
    </div>
  );
}

/** Inside an open tile: governorate bars, top years, and either sample names or the list of small branches. */
function TileDetails({ people, smallBranches }) {
  const { openPerson } = useDialogs();
  const { t, governorateName } = useI18n();
  const [barsGrown, setBarsGrown] = useState(false);

  useEffect(() => {
    // Two frames so the bars render at width 0 first, then animate out.
    let second;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setBarsGrown(true));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, []);

  const countBySlot = new Array(GOVERNORATE_ORDER.length).fill(0);
  people.forEach((p) => countBySlot[p.governorateSlot]++);
  const maxCount = Math.max(...countBySlot);

  const rowsByYear = {};
  people.forEach((p) => p.printings.forEach(({ year }) => (rowsByYear[year] = (rowsByYear[year] || 0) + 1)));
  const topYears = Object.entries(rowsByYear)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([year, n]) => `${year} (${formatNumber(n)})`)
    .join(t('common.listSeparator'));

  // A fresh random draw each time the tile is opened.
  const sample = useMemo(() => [...people].sort(() => Math.random() - 0.5).slice(0, SAMPLE_NAME_COUNT), [people]);

  return (
    <>
      <div>
        <h3 className="tdet-h">{t('branches.byGovernorate')}</h3>
        {GOVERNORATE_ORDER.map((name, slot) => (
          <div className="hb" key={name}>
            <span>{governorateName(name)}</span>
            <span className="track">
              <i
                style={{
                  background: governorateColor(slot),
                  width: barsGrown && maxCount ? `${(countBySlot[slot] / maxCount) * 100}%` : 0,
                }}
              />
            </span>
            <b>{formatNumber(countBySlot[slot])}</b>
          </div>
        ))}
        <p className="note tdet-note">{t('branches.mostPrintedIn', { years: topYears })}</p>
      </div>

      <div>
        {smallBranches ? (
          <>
            <h3 className="tdet-h">{t('branches.smallerBranches')}</h3>
            <div className="namelist">
              {smallBranches.slice(0, SMALL_BRANCHES_SHOWN).map((group) => (
                <span key={group.key} className="ar branch-chip">
                  {group.name} · {group.people.length}
                </span>
              ))}
            </div>
            <p className="note tdet-note">
              {smallBranches.length > SMALL_BRANCHES_SHOWN &&
                t('branches.andMore', { count: smallBranches.length - SMALL_BRANCHES_SHOWN })}
              {t('branches.searchable')}
            </p>
          </>
        ) : (
          <>
            <h3 className="tdet-h">
              {t('branches.someNames')} <span className="note">{t('branches.randomDraw')}</span>
            </h3>
            <div className="namelist">
              {sample.map((person) => (
                <button
                  key={person.index}
                  className="ar"
                  onClick={(event) => {
                    event.stopPropagation();
                    openPerson(person.index);
                  }}
                >
                  {person.name}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
