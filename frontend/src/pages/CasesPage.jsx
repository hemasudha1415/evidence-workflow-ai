import { useEffect, useState } from 'react';
import Topbar from '../layout/Topbar.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import CaseFilters from '../components/cases/CaseFilters.jsx';
import CaseTable from '../components/cases/CaseTable.jsx';
import { listCases } from '../services/api/casesService.js';

export default function CasesPage() {
  const [filters, setFilters] = useState({ search: '', status: 'ALL', severity: 'ALL' });
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listCases(filters).then((data) => {
      if (active) {
        setCases(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <>
      <Topbar>
        <Breadcrumbs items={[{ label: 'Cases' }]} />
      </Topbar>
      <div className="page">
        <div className="page__header">
          <div className="page__title-group">
            <h1>Cases</h1>
            <p>All investigation cases and their evidence workflow conformance status.</p>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <CaseFilters filters={filters} onChange={setFilters} />
        </div>

        {loading ? <p>Loading cases…</p> : <CaseTable cases={cases} />}
      </div>
    </>
  );
}
