import { useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
      Authorization: `Bearer ${sessionStorage.getItem('nutricareToken')}`
    }
  });
  if (response.status === 401) window.dispatchEvent(new Event('nutricare-auth-expired'));
  const body = await response.json();
  if (!response.ok || !body.success) throw new Error(body.message || 'Unable to update child association');
  return body.data;
}

export default function ParentAssociationPanel() {
  const [children, setChildren] = useState([]);
  const [parents, setParents] = useState([]);
  const [selections, setSelections] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadAssociations = async () => {
    setLoading(true);
    setError('');
    try {
      const [childRows, parentRows] = await Promise.all([
        request('/children/associations'),
        request('/children/parents')
      ]);
      setChildren(childRows);
      setParents(parentRows);
      setSelections(Object.fromEntries(childRows.map(child => [
        String(child.id),
        child.parent_id ? String(child.parent_id) : ''
      ])));
    } catch (loadError) {
      setError(loadError.message || 'Unable to load child associations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      request('/children/associations'),
      request('/children/parents')
    ])
      .then(([childRows, parentRows]) => {
        if (!active) return;
        setChildren(childRows);
        setParents(parentRows);
        setSelections(Object.fromEntries(childRows.map(child => [
          String(child.id),
          child.parent_id ? String(child.parent_id) : ''
        ])));
      })
      .catch(loadError => {
        if (active) setError(loadError.message || 'Unable to load child associations');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const saveAssociation = async (child) => {
    setSavingId(String(child.id));
    setError('');
    setNotice('');
    try {
      const parentId = selections[String(child.id)] || null;
      await request(`/children/${child.id}/parent`, {
        method: 'PATCH',
        body: JSON.stringify({ parent_id: parentId ? Number(parentId) : null })
      });
      setNotice(`Parent association updated for ${child.name}.`);
      await loadAssociations();
    } catch (saveError) {
      setError(saveError.message || 'Unable to update child association');
    } finally {
      setSavingId('');
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div>
        <h3 className="text-base font-bold">Parent-child associations</h3>
        <p className="mt-1 text-xs text-gray-500">Link each registered child to one verified parent account.</p>
      </div>
      <button type="button" onClick={loadAssociations} disabled={loading} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold disabled:opacity-50">Refresh associations</button>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">{notice}</p>}
      {loading ? <p className="text-sm text-gray-500">Loading child and parent accounts…</p> : (
        children.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-500">
                  <th className="pb-3">Child</th>
                  <th className="pb-3">Centre</th>
                  <th className="pb-3">Current parent</th>
                  <th className="pb-3">Link parent account</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {children.map(child => (
                  <tr key={child.id}>
                    <td className="py-3 font-semibold">{child.name} <span className="text-gray-400">#{child.id}</span></td>
                    <td className="py-3 text-gray-600">{child.center_name || child.region || 'Not set'}</td>
                    <td className="py-3 text-gray-600">{child.parent_name ? `${child.parent_name} (${child.parent_email})` : 'Not linked'}</td>
                    <td className="py-3">
                      <select
                        aria-label={`Parent account for ${child.name}`}
                        value={selections[String(child.id)] || ''}
                        onChange={event => setSelections(current => ({ ...current, [String(child.id)]: event.target.value }))}
                        className="max-w-64 rounded-lg border border-gray-200 px-2 py-2"
                      >
                        <option value="">Not linked</option>
                        {parents.map(parent => (
                          <option key={parent.id} value={parent.id}>{parent.name} · {parent.email}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        disabled={savingId === String(child.id) || (selections[String(child.id)] || '') === (child.parent_id ? String(child.parent_id) : '')}
                        onClick={() => saveAssociation(child)}
                        className="rounded-lg bg-[#6C5CE7] px-3 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {savingId === String(child.id) ? 'Saving…' : 'Save'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!parents.length && <p className="mt-3 text-xs text-amber-700">No parent accounts are registered yet.</p>}
          </div>
        ) : <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">No children are available to link.</p>
      )}
    </section>
  );
}
