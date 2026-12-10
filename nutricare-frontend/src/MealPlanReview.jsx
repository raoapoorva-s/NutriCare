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
  if (!response.ok || !body.success) throw new Error(body.message || 'Unable to update meal plan');
  return body.data;
}

export default function MealPlanReview({ refreshKey }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    request('/meal-planner')
      .then(data => {
        if (active) {
          setPlans(data);
          setError('');
        }
      })
      .catch(loadError => {
        if (active) setError(loadError.message || 'Unable to load meal plans');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [refreshKey]);

  const setPublished = async (plan) => {
    setSavingId(String(plan.id));
    setError('');
    try {
      await request(`/meal-planner/${plan.id}/publication`, {
        method: 'PATCH',
        body: JSON.stringify({ published: !plan.is_published })
      });
      setPlans(await request('/meal-planner'));
    } catch (saveError) {
      setError(saveError.message || 'Unable to update meal plan');
    } finally {
      setSavingId('');
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-bold">Review meal plans</h2>
        <p className="mt-1 text-xs text-gray-500">Generated plans are drafts. Review them before they appear to parents.</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {loading ? <p className="text-sm text-gray-500">Loading meal plans…</p> : (
        plans.length ? (
          <div className="space-y-3">
            {plans.map(plan => (
              <article key={plan.id} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">{plan.age_group} · {plan.diet_type}</h3>
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(plan.created_at).toLocaleDateString()} · #{plan.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${plan.is_published ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                      {plan.is_published ? 'Published' : 'Draft'}
                    </span>
                    <button
                      type="button"
                      disabled={savingId === String(plan.id)}
                      onClick={() => setPublished(plan)}
                      className="rounded-lg bg-[#6C5CE7] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      {savingId === String(plan.id) ? 'Saving…' : plan.is_published ? 'Unpublish' : 'Publish'}
                    </button>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <p><b>Breakfast:</b> {plan.breakfast}</p>
                  <p><b>Lunch:</b> {plan.lunch}</p>
                  <p><b>Evening snack:</b> {plan.evening_snack}</p>
                  <p><b>Dinner:</b> {plan.dinner || 'Not provided'}</p>
                </div>
                {plan.ingredients && <p className="mt-2 text-xs text-gray-600"><b>Ingredients:</b> {plan.ingredients}</p>}
                {plan.preparation_instructions && <p className="mt-1 text-xs text-gray-600"><b>Preparation:</b> {plan.preparation_instructions}</p>}
              </article>
            ))}
          </div>
        ) : <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">No meal plans are available for review.</p>
      )}
    </section>
  );
}
