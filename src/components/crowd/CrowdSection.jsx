import { useEffect, useRef, useState } from 'react';
import { GOVERNORATE_ORDER } from '../../constants/labels.js';
import { totalsOf } from '../../hooks/useRegisterData.js';
import { formatNumber, governorateColor, governorateName } from '../../utils/format.js';
import { Section } from '../Shared.jsx';
import { createCrowdCanvas } from './crowdCanvas.js';
import { buildGrouping, GROUPING_BUTTONS } from './groupings.js';

/**
 * "Every dot is a name": one dot per person, regrouped with the pill buttons.
 * Clicking a cluster sends its filter to the "Find a name" page via onSelectCluster.
 */
export function CrowdSection({ register, onSelectCluster }) {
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

  // Regroup (and animate) whenever the mode changes.
  useEffect(() => {
    if (!register || !fieldRef.current) return;
    const grouping = buildGrouping(mode, register);
    groupingRef.current = grouping;
    const counts = fieldRef.current.setGrouping(grouping);
    setFinding(grouping.finding(counts));
  }, [mode, register]);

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
      text: `${cluster.label}: ${formatNumber(cluster.count)} names. Click to list them.`,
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
      title="Every dot is a name"
      lede={`One dot for each of the ${formatNumber(totalsOf(register).names)} people on the register, colored by governorate. Regroup them, then click any cluster to list its names in "Find a name".`}
    >
      <div className="card stage">
        <div className="modes" role="tablist" aria-label="Group the names by">
          {GROUPING_BUTTONS.map((button) => (
            <button
              key={button.mode}
              className={`pill press${mode === button.mode ? ' on' : ''}`}
              role="tab"
              aria-selected={mode === button.mode}
              onClick={() => setMode(button.mode)}
            >
              {button.label}
            </button>
          ))}
        </div>

        <p className="finding" aria-live="polite">
          {finding}
        </p>

        <canvas
          id="crowd-cv"
          ref={canvasRef}
          aria-label="Dot field of all names on the register, grouped into labelled clusters"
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
          <span className="note">Governorate is the one the name was last printed under.</span>
        </div>
      </div>
    </Section>
  );
}
