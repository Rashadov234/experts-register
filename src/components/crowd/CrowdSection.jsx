import { useEffect, useRef, useState } from 'react';
import { GOVERNORATE_ORDER } from '../../constants/labels.js';
import { totalsOf } from '../../hooks/useRegisterData.js';
import { useI18n } from '../../i18n/i18n.js';
import { governorateColor } from '../../utils/format.js';
import { Section } from '../Shared.jsx';
import { createCrowdCanvas } from './crowdCanvas.js';
import { buildGrouping, GROUPING_MODES } from './groupings.js';

/**
 * "Every dot is a name": one dot per person, regrouped with the pill buttons.
 * Clicking a cluster sends its filter to the "Find a name" page via onSelectCluster.
 */
export function CrowdSection({ register, onSelectCluster }) {
  const i18n = useI18n();
  const { t, governorateName } = i18n;
  const canvasRef = useRef(null);
  const fieldRef = useRef(null);
  const groupingRef = useRef(null);
  const [mode, setMode] = useState('governorate');
  const [finding, setFinding] = useState('');
  const [tooltip, setTooltip] = useState(null); // { text, left, top }

  // Create the canvas engine once the data is ready.
  useEffect(() => {
    if (!register) return undefined;
    fieldRef.current = createCrowdCanvas(canvasRef.current, register.people);
    return () => fieldRef.current.destroy();
  }, [register]);

  // Regroup (and animate) whenever the mode or the language changes.
  useEffect(() => {
    if (!register || !fieldRef.current) return;
    const grouping = buildGrouping(mode, register, i18n);
    groupingRef.current = grouping;
    const counts = fieldRef.current.setGrouping(grouping);
    setFinding(grouping.finding(counts));
  }, [mode, register, i18n]);

  function clusterUnderPointer(event) {
    const rect = canvasRef.current.getBoundingClientRect();
    return fieldRef.current?.clusterAt(event.clientX - rect.left, event.clientY - rect.top);
  }

  function handlePointerMove(event) {
    const cluster = clusterUnderPointer(event);
    if (!cluster) {
      setTooltip(null);
      return;
    }
    const stageRect = canvasRef.current.parentElement.getBoundingClientRect();
    setTooltip({
      text: t('crowd.tooltip', { label: cluster.label, count: cluster.count }),
      left: Math.min(stageRect.width - 250, event.clientX - stageRect.left + 14),
      top: event.clientY - stageRect.top + 14,
    });
  }

  function handleClick(event) {
    const cluster = clusterUnderPointer(event);
    if (cluster) onSelectCluster(cluster.finderFilter);
  }

  return (
    <Section
      id="crowd"
      title={t('crowd.title')}
      lede={t('crowd.lede', { count: totalsOf(register).names })}
    >
      <div className="card stage">
        <div className="modes" role="tablist" aria-label={t('crowd.groupBy')}>
          {GROUPING_MODES.map((groupingMode) => (
            <button
              key={groupingMode}
              className={`pill press${mode === groupingMode ? ' on' : ''}`}
              role="tab"
              aria-selected={mode === groupingMode}
              onClick={() => setMode(groupingMode)}
            >
              {t(`crowd.modes.${groupingMode}`)}
            </button>
          ))}
        </div>

        <p className="finding" aria-live="polite">
          {finding}
        </p>

        <canvas
          id="crowd-cv"
          ref={canvasRef}
          aria-label={t('crowd.canvasLabel')}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setTooltip(null)}
          onClick={handleClick}
        />

        <div className="tip" style={tooltip ? { left: tooltip.left, top: tooltip.top, opacity: 1 } : { opacity: 0 }}>
          {tooltip?.text}
        </div>

        <div className="crowd-foot">
          <div className="legend">
            {GOVERNORATE_ORDER.map((name, slot) => (
              <span key={name}>
                <i style={{ background: governorateColor(slot) }} />
                {governorateName(name)}
              </span>
            ))}
          </div>
          <span className="note">{t('crowd.legendNote')}</span>
        </div>
      </div>
    </Section>
  );
}
