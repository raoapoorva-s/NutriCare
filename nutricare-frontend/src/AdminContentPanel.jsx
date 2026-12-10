import { useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
const TYPE_LABELS = {
  recipes: 'Healthy recipes',
  awareness: 'Awareness articles',
  announcements: 'Announcements'
};

function emptyForm(type) {
  if (type === 'recipes') {
    return {
      name: '', photo_url: '', category: '', ingredients: '', preparation_steps: '',
      preparation_time_minutes: '', nutritional_benefits: '', suitable_age_group: '',
      translation_key: '', language: 'en', published: false
    };
  }
  if (type === 'announcements') {
    return {
      title: '', message: '', audience: 'all_parents', target_user_id: '',
      target_center_name: '', published: false
    };
  }
  return {
    title: '', category: '', content: '', image_url: '',
    translation_key: '', language: 'en', published: false
  };
}

function itemsToText(value) {
  if (Array.isArray(value)) return value.join('\n');
  if (typeof value !== 'string' || !value) return '';
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.join('\n') : value;
  } catch {
    return value;
  }
}

function contentToForm(type, item, published = Boolean(item.published_at)) {
  if (type === 'recipes') {
    return {
      name: item.name || '', photo_url: item.photo_url || '', category: item.category || '',
      ingredients: itemsToText(item.ingredients), preparation_steps: itemsToText(item.preparation_steps),
      preparation_time_minutes: item.preparation_time_minutes || '',
      nutritional_benefits: item.nutritional_benefits || '',
      suitable_age_group: item.suitable_age_group || '', translation_key: item.translation_key || '',
      language: item.language || 'en', published
    };
  }
  if (type === 'announcements') {
    return {
      title: item.title || '', message: item.message || '', audience: item.audience || 'all_parents',
      target_user_id: item.target_user_id ? String(item.target_user_id) : '',
      target_center_name: item.target_center_name || '', published
    };
  }
  return {
    title: item.title || '', category: item.category || '', content: item.content || '',
    image_url: item.image_url || '', translation_key: item.translation_key || '',
    language: item.language || 'en', published
  };
}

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
  if (!response.ok || !body.success) throw new Error(body.message || 'Unable to save content');
  return body.data;
}

export default function AdminContentPanel() {
  const [type, setType] = useState('awareness');
  const [items, setItems] = useState([]);
  const [options, setOptions] = useState({ parents: [], centers: [] });
  const [form, setForm] = useState(() => emptyForm('awareness'));
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadItems = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await request(`/content/${type}`));
    } catch (loadError) {
      setError(loadError.message || 'Unable to load content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    request(`/content/${type}`)
      .then(data => {
        if (active) {
          setItems(data);
          setError('');
        }
      })
      .catch(loadError => {
        if (active) setError(loadError.message || 'Unable to load content');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [type]);

  useEffect(() => {
    let active = true;
    request('/content/options')
      .then(data => { if (active) setOptions(data); })
      .catch(loadError => { if (active) setError(loadError.message || 'Unable to load announcement audiences'); });
    return () => { active = false; };
  }, []);

  const changeType = event => {
    const nextType = event.target.value;
    setType(nextType);
    setLoading(true);
    setForm(emptyForm(nextType));
    setEditingId(null);
    setNotice('');
  };

  const saveItem = async event => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const payload = { ...form };
    if (type === 'recipes' && payload.preparation_time_minutes) {
      payload.preparation_time_minutes = Number(payload.preparation_time_minutes);
    }
    if (type === 'announcements' && payload.audience === 'parent') {
      payload.target_user_id = Number(payload.target_user_id);
    }
    try {
      await request(editingId ? `/content/${type}/${editingId}` : `/content/${type}`, {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      setNotice(`${TYPE_LABELS[type]} saved.`);
      setForm(emptyForm(type));
      setEditingId(null);
      await loadItems();
    } catch (saveError) {
      setError(saveError.message || 'Unable to save content');
    } finally {
      setSaving(false);
    }
  };

  const editItem = item => {
    setEditingId(item.id);
    setForm(contentToForm(type, item));
    setError('');
    setNotice('');
  };

  const togglePublication = async item => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await request(`/content/${type}/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify(contentToForm(type, item, !item.published_at))
      });
      setNotice(item.published_at ? 'Content moved to drafts.' : 'Content published.');
      await loadItems();
    } catch (saveError) {
      setError(saveError.message || 'Unable to update publication status');
    } finally {
      setSaving(false);
    }
  };

  const deleteItem = async item => {
    if (!window.confirm(`Delete this ${type === 'announcements' ? 'announcement' : 'content item'}?`)) return;
    setError('');
    setNotice('');
    try {
      await request(`/content/${type}/${item.id}`, { method: 'DELETE' });
      setNotice('Content deleted.');
      if (String(editingId) === String(item.id)) {
        setEditingId(null);
        setForm(emptyForm(type));
      }
      await loadItems();
    } catch (deleteError) {
      setError(deleteError.message || 'Unable to delete content');
    }
  };

  const field = (name, value) => setForm(current => ({ ...current, [name]: value }));
  const inputClass = 'w-full rounded-lg border border-gray-200 px-3 py-2 text-xs outline-none';
  const labelClass = 'block space-y-1 text-xs font-semibold text-gray-600';

  return (
    <section className="space-y-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Nutrition content and announcements</h2>
          <p className="mt-1 text-xs text-gray-500">Save drafts or publish reviewed content to the intended parent audience.</p>
        </div>
        <select value={type} onChange={changeType} aria-label="Content type" className="rounded-lg border border-gray-200 px-3 py-2 text-xs">
          {Object.entries(TYPE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">{notice}</p>}

      <form onSubmit={saveItem} className="space-y-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
        {type === 'recipes' ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className={labelClass}>Recipe name<input className={inputClass} maxLength="200" required value={form.name} onChange={event => field('name', event.target.value)} /></label>
              <label className={labelClass}>Category<input className={inputClass} maxLength="100" value={form.category} onChange={event => field('category', event.target.value)} /></label>
              <label className={labelClass}>Food photograph URL<input type="url" className={inputClass} maxLength="1000" value={form.photo_url} onChange={event => field('photo_url', event.target.value)} /></label>
              <label className={labelClass}>Preparation time (minutes)<input type="number" min="1" max="1440" className={inputClass} value={form.preparation_time_minutes} onChange={event => field('preparation_time_minutes', event.target.value)} /></label>
              <label className={labelClass}>Suitable age group<input className={inputClass} maxLength="50" value={form.suitable_age_group} onChange={event => field('suitable_age_group', event.target.value)} /></label>
              <label className={labelClass}>Language<select className={inputClass} value={form.language} onChange={event => field('language', event.target.value)}><option value="en">English</option><option value="kn">Kannada</option><option value="hi">Hindi</option></select></label>
              <label className={`${labelClass} sm:col-span-2`}>Ingredients (one per line)<textarea className={inputClass} required rows="3" value={form.ingredients} onChange={event => field('ingredients', event.target.value)} /></label>
              <label className={`${labelClass} sm:col-span-2`}>Preparation steps (one per line)<textarea className={inputClass} required rows="3" value={form.preparation_steps} onChange={event => field('preparation_steps', event.target.value)} /></label>
              <label className={`${labelClass} sm:col-span-2`}>Nutritional benefits<textarea className={inputClass} maxLength="2000" rows="2" value={form.nutritional_benefits} onChange={event => field('nutritional_benefits', event.target.value)} /></label>
              <label className={labelClass}>Translation key<input className={inputClass} maxLength="190" value={form.translation_key} onChange={event => field('translation_key', event.target.value)} /></label>
            </div>
          </>
        ) : type === 'awareness' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Article title<input className={inputClass} required maxLength="200" value={form.title} onChange={event => field('title', event.target.value)} /></label>
            <label className={labelClass}>Category<input className={inputClass} maxLength="100" value={form.category} onChange={event => field('category', event.target.value)} /></label>
            <label className={labelClass}>Language<select className={inputClass} value={form.language} onChange={event => field('language', event.target.value)}><option value="en">English</option><option value="kn">Kannada</option><option value="hi">Hindi</option></select></label>
            <label className={labelClass}>Image URL<input type="url" className={inputClass} maxLength="1000" value={form.image_url} onChange={event => field('image_url', event.target.value)} /></label>
            <label className={`${labelClass} sm:col-span-2`}>Article content<textarea className={inputClass} required maxLength="10000" rows="5" value={form.content} onChange={event => field('content', event.target.value)} /></label>
            <label className={labelClass}>Translation key<input className={inputClass} maxLength="190" value={form.translation_key} onChange={event => field('translation_key', event.target.value)} /></label>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelClass}>Announcement title<input className={inputClass} required maxLength="200" value={form.title} onChange={event => field('title', event.target.value)} /></label>
            <label className={labelClass}>Audience<select className={inputClass} value={form.audience} onChange={event => field('audience', event.target.value)}><option value="all_parents">All parent accounts</option><option value="parent">One parent account</option><option value="center">Parents at one centre</option></select></label>
            {form.audience === 'parent' && <label className={labelClass}>Parent account<select className={inputClass} required value={form.target_user_id} onChange={event => field('target_user_id', event.target.value)}><option value="">Select parent</option>{options.parents.map(parent => <option key={parent.id} value={parent.id}>{parent.name} · {parent.email}</option>)}</select></label>}
            {form.audience === 'center' && <label className={labelClass}>Anganwadi centre<select className={inputClass} required value={form.target_center_name} onChange={event => field('target_center_name', event.target.value)}><option value="">Select centre</option>{options.centers.map(center => <option key={center.name} value={center.name}>{center.name}</option>)}</select></label>}
            <label className={`${labelClass} sm:col-span-2`}>Message<textarea className={inputClass} required maxLength="5000" rows="4" value={form.message} onChange={event => field('message', event.target.value)} /></label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
            <input type="checkbox" checked={form.published} onChange={event => field('published', event.target.checked)} />
            Publish now
          </label>
          <div className="flex gap-2">
            {editingId && <button type="button" onClick={() => { setEditingId(null); setForm(emptyForm(type)); }} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold">Cancel edit</button>}
            <button type="submit" disabled={saving} className="rounded-lg bg-[#6C5CE7] px-4 py-2 text-xs font-bold text-white disabled:opacity-50">
              {saving ? 'Saving…' : editingId ? 'Update content' : 'Save content'}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-3">
        <h3 className="text-sm font-bold">Saved {TYPE_LABELS[type].toLowerCase()}</h3>
        {loading ? <p className="text-sm text-gray-500">Loading content…</p> : items.length ? items.map(item => (
          <article key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-gray-100 p-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-bold">{item.name || item.title}</h4>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.published_at ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{item.published_at ? 'Published' : 'Draft'}</span>
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {type === 'announcements'
                  ? `Audience: ${item.audience === 'parent' ? item.target_parent_name || 'Selected parent' : item.audience === 'center' ? item.target_center_name : 'All parents'}`
                  : item.category || item.language || ''}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-gray-600">{item.content || item.message || item.nutritional_benefits || ''}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => editItem(item)} className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold">Edit</button>
              <button type="button" disabled={saving} onClick={() => togglePublication(item)} className="rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-800 disabled:opacity-50">{item.published_at ? 'Move to draft' : 'Publish'}</button>
              <button type="button" onClick={() => deleteItem(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">Delete</button>
            </div>
          </article>
        )) : <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">No saved content yet.</p>}
      </div>
    </section>
  );
}
