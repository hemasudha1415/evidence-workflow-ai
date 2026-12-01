import { Link } from 'react-router-dom';
import { demoScenarios } from '../../data/scenarios.js';
import './DemoScenarioPanel.css';

export default function DemoScenarioPanel() {
  return (
    <div className="demo-panel card">
      <div className="demo-panel__header">
        <span className="eyebrow">Demo scenarios</span>
        <h3>Six scripted walkthroughs</h3>
      </div>
      <ol className="demo-panel__list">
        {demoScenarios.map((s) => (
          <li key={s.id}>
            <Link to={`/evidence/${s.evidenceId}`} className="demo-panel__item">
              <span className="demo-panel__number mono">{String(s.id).padStart(2, '0')}</span>
              <span className="demo-panel__body">
                <span className="demo-panel__label">{s.label}</span>
                <span className="demo-panel__expected">{s.expected}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
