
import { Link } from 'react-router-dom';
import { useRole, ROLES } from '../context/RoleContext.jsx';
import { useEffect, useState } from 'react';
import Topbar from '../layout/Topbar.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import DisclaimerBanner from '../components/common/DisclaimerBanner.jsx';
import StatCard from '../components/dashboard/StatCard.jsx';
import BarBreakdown from '../components/dashboard/BarBreakdown.jsx';
import DemoScenarioPanel from '../components/dashboard/DemoScenarioPanel.jsx';
import { fetchDashboardStats } from '../services/api/dashboardService.js';
import { ANOMALY_TYPE_LABELS } from '../constants/anomalyTypes.js';
import { EVIDENCE_TYPE_LABELS } from '../constants/workflowSteps.js';
import './DashboardPage.css';

const ANOMALY_TONE = {
  MISSING_STEP: 'critical',
  DELAY: 'high',
  INCOMPLETE_RECORD: 'warn',
  SEQUENCE_ANOMALY: 'sequence',
  ML_ANOMALY: 'brass',
  OTHER: 'neutral',
};

export default function DashboardPage() {
  const { role } = useRole();

  const isAdmin = role === ROLES.ADMINISTRATOR;
  const isInvestigator = role === ROLES.INVESTIGATOR;
  const isForensicUser = role === ROLES.FORENSIC_USER;

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  useEffect(() => {
    let active = true;

    fetchDashboardStats()
      .then((data) => {
        if (active) {
          setStats(data);
          setStatsError('');
        }
      })
      .catch((error) => {
        if (active) {
          setStatsError(
            error.message || 'Unable to load dashboard statistics.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const title = isAdmin
    ? 'Administrator Dashboard'
    : isInvestigator
      ? 'Investigator Dashboard'
      : 'Forensic / Department User Dashboard';

  const description = isAdmin
    ? 'Monitor evidence workflows, anomalies, and system activity.'
    : isInvestigator
      ? 'Review evidence workflow anomalies and investigation activity.'
      : 'Access permitted case information and evidence status.';

  return (
    <>
      <Topbar>
        <Breadcrumbs items={[{ label: 'Dashboard' }]} />
      </Topbar>

      <div className="page">
        <div className="page__header">
          <div className="page__title-group">
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <DisclaimerBanner />
        </div>

        {isForensicUser ? (
          <div className="card" style={{ padding: 24 }}>
            <h2>Case Lookup</h2>
            <p>
              Open the Cases page to search for a case and view information
              permitted for your role.
            </p>
            <Link to="/cases">Open Cases</Link>
          </div>
        ) : loading ? (
          <p>Loading dashboard…</p>
        ) : statsError ? (
          <div className="card" style={{ padding: 20 }}>
            <p role="alert">{statsError}</p>
            <button onClick={() => window.location.reload()}>
              Reload dashboard
            </button>
          </div>
        ) : !stats ? (
          <p>No dashboard statistics are available.</p>
        ) : (
          <>
            <div className="dashboard-stat-grid">
              <StatCard label="Total cases" value={stats.totalCases} />
              <StatCard
                label="Total evidence items"
                value={stats.totalEvidence}
              />
              <StatCard
                label="Normal workflows"
                value={stats.normalEvidence}
                tone="ok"
              />
              <StatCard
                label="Evidence with anomalies"
                value={stats.anomalousEvidence}
                tone="warn"
              />
              <StatCard
                label="High / Critical severity"
                value={stats.highOrCriticalEvidence}
                tone="critical"
              />
            </div>

            <div className="dashboard-columns">
              <div className="dashboard-columns__main">
                <div
                  className="card"
                  style={{ padding: 20, marginBottom: 20 }}
                >
                  <BarBreakdown
                    title="Anomalies by type"
                    items={Object.entries(
                      stats.anomalyTypeCounts || {}
                    ).map(([type, value]) => ({
                      label: ANOMALY_TYPE_LABELS[type] || type,
                      value,
                      tone: ANOMALY_TONE[type] || 'neutral',
                    }))}
                  />
                </div>

                <div
                  className="card"
                  style={{ padding: 20, marginBottom: 20 }}
                >
                  <BarBreakdown
                    title="Evidence items by severity"
                    items={[
                      {
                        label: 'Low',
                        value: stats.severityCounts?.LOW ?? 0,
                        tone: 'ok',
                      },
                      {
                        label: 'Medium',
                        value: stats.severityCounts?.MEDIUM ?? 0,
                        tone: 'warn',
                      },
                      {
                        label: 'High',
                        value: stats.severityCounts?.HIGH ?? 0,
                        tone: 'high',
                      },
                      {
                        label: 'Critical',
                        value: stats.severityCounts?.CRITICAL ?? 0,
                        tone: 'critical',
                      },
                    ]}
                  />
                </div>

                <div className="card" style={{ padding: 20 }}>
                  <BarBreakdown
                    title="Anomaly rate by evidence type"
                    items={Object.entries(
                      stats.evidenceTypeBreakdown || {}
                    ).map(([type, counts]) => ({
                      label: EVIDENCE_TYPE_LABELS[type] || type,
                      value: counts.anomalous ?? 0,
                      tone: 'brass',
                    }))}
                  />
                </div>
              </div>

              {isAdmin && (
                <div className="dashboard-columns__side">
                  <DemoScenarioPanel />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
