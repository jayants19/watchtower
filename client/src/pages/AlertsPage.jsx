import { useCallback, useEffect, useState } from 'react';
import {
  fetchAlerts, acknowledgeAlert, fetchRules, createRule, updateRule, deleteRule,
} from '../api/alertApi';
import { fetchServices } from '../api/logsApi';
import AlertList from '../components/AlertList';
import Pagination from '../components/Pagination';
import RuleForm from '../components/RuleForm';
import RuleList from '../components/RuleList';
import useSocketEvent from '../hooks/useSocketEvent';
const REFRESH_MS = 60000;

export default function AlertsPage({ onOpenCountChange }) {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [alerts, setAlerts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [rules, setRules] = useState([]);
  const [rulesError, setRulesError] = useState('');
  const [services, setServices] = useState([]);

    // New or acknowledged alerts (from this or any other browser tab) refresh the list instantly
  useSocketEvent('alert:new', () => setReloadKey((k) => k + 1));
  useSocketEvent('alert:updated', () => setReloadKey((k) => k + 1));

  // Alerts: load now, then poll every 10 seconds
  useEffect(() => {
    let controller;

    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetchAlerts({ status, page, limit: 10 }, controller.signal);
        setAlerts(res.data);
        setPagination(res.pagination);
        onOpenCountChange(res.openCount);
        setError('');
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    setLoading(true);
    load();
    const timer = setInterval(load, REFRESH_MS);

    return () => {
      clearInterval(timer);
      controller?.abort();
    };
  }, [status, page, reloadKey, onOpenCountChange]);

  const loadRules = useCallback(async () => {
    try {
      const res = await fetchRules();
      setRules(res.data);
      setRulesError('');
    } catch (err) {
      setRulesError(err.message);
    }
  }, []);

  useEffect(() => {
    loadRules();
    fetchServices()
      .then((res) => setServices(res.data))
      .catch(() => {});
  }, [loadRules]);

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
  };

  const handleAcknowledge = async (id) => {
    try {
      await acknowledgeAlert(id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    }
  };

  // Errors from create are thrown on purpose, so the form can show them
  const handleCreate = async (payload) => {
    await createRule(payload);
    await loadRules();
  };

  const handleToggle = async (rule) => {
    try {
      await updateRule(rule._id, { enabled: !rule.enabled });
      await loadRules();
    } catch (err) {
      setRulesError(err.message);
    }
  };

  const handleDelete = async (rule) => {
    if (!window.confirm(`Delete rule "${rule.name}"? Existing alerts are kept.`)) return;
    try {
      await deleteRule(rule._id);
      await loadRules();
    } catch (err) {
      setRulesError(err.message);
    }
  };

  return (
    <section>
      <div className="panel">
        <div className="panel-head">
          <h3>Alerts</h3>
          <select value={status} onChange={(e) => handleStatusChange(e.target.value)}>
            <option value="open">Open</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="">All</option>
          </select>
        </div>
        <AlertList alerts={alerts} loading={loading} error={error} onAcknowledge={handleAcknowledge} />
        <Pagination pagination={pagination} onPageChange={setPage} label="alerts" />
      </div>

      <div className="two-col">
        <div className="panel">
          <RuleForm services={services} onCreate={handleCreate} />
        </div>
        <div className="panel">
          <h3>Rules</h3>
          {rulesError && <div className="form-error">{rulesError}</div>}
          <RuleList rules={rules} onToggle={handleToggle} onDelete={handleDelete} />
        </div>
      </div>
    </section>
  );
}