"use client";

import { useCallback, useEffect, useState } from "react";

type Campaign = {
  id: number; name: string; advertiser: string; status: string; billing: string;
  rate: number; budget: number; spent: number; daily_budget: number;
  target_locales: string; target_categories: string; weight: number;
  creativeCount: number; start_at: number; end_at: number;
};
type Creative = {
  id: number; campaign_id: number; title: string; description: string;
  image_url: string | null; target_url: string; cta_text: string; status: string;
};
type Dashboard = {
  totalImpressions: number; totalClicks: number; totalCost: number;
  totalAuthorShare: number; ctr: number; ecpm: number; activeCampaigns: number;
  byDay: { day: string; impressions: number; clicks: number; cost: number }[];
  byCampaign: { id: number; name: string; billing: string; impressions: number; clicks: number; cost: number; budget: number; spent: number }[];
};
type Withdrawal = {
  id: number; user_id: number; username: string; amount: number; status: string;
  requested_at: number; handled_at: number | null; note: string;
};

type Sub = "dashboard" | "campaigns" | "withdrawals";

const EMPTY_CAMPAIGN = {
  name: "", advertiser: "", billing: "cpm", rate: "1000", budget: "0",
  daily_budget: "0", weight: "1", target_locales: "", target_categories: "",
};

export default function AdAdminPanel() {
  const [sub, setSub] = useState<Sub>("dashboard");
  const [dash, setDash] = useState<Dashboard | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [activeCid, setActiveCid] = useState<number | null>(null);
  const [form, setForm] = useState({ ...EMPTY_CAMPAIGN });
  const [creativeForm, setCreativeForm] = useState({ title: "", description: "", target_url: "", image_url: "", cta_text: "了解更多" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const flash = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(""), 2500); };

  const api = useCallback(async (url: string, opts?: RequestInit) => {
    const res = await fetch(url, {
      method: opts?.method || "GET",
      headers: { "Content-Type": "application/json" },
      body: opts?.body,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || `${res.status}`);
    return j;
  }, []);

  const load = useCallback(async () => {
    try {
      const [d, c, w] = await Promise.all([
        api("/api/admin/ads?view=dashboard"),
        api("/api/admin/ads?view=campaigns"),
        api("/api/admin/ads?view=withdrawals"),
      ]);
      setDash(d.dashboard);
      setCampaigns(c.campaigns || []);
      setWithdrawals((w.withdrawals || []).filter((x: Withdrawal) => x.status === "pending"));
    } catch (e) { flash(String(e)); }
  }, [api]);

  useEffect(() => { load(); }, [load]);

  const loadCreatives = async (cid: number) => {
    setActiveCid(cid);
    try { const r = await api(`/api/admin/ads?view=creatives&campaignId=${cid}`); setCreatives(r.creatives || []); }
    catch (e) { flash(String(e)); }
  };

  const post = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      await api("/api/admin/ads", { method: "POST", body: JSON.stringify(payload) });
      flash("操作成功 ✓");
      await load();
      if (activeCid) await loadCreatives(activeCid);
      return true;
    } catch (e) { flash(String(e)); return false; }
    finally { setBusy(false); }
  };

  const submitCampaign = async () => {
    if (!form.name.trim()) { flash("请填写活动名称"); return; }
    const ok = await post({
      action: "createCampaign",
      name: form.name,
      advertiser: form.advertiser,
      billing: form.billing,
      rate: Number(form.rate),
      budget: Number(form.budget),
      daily_budget: Number(form.daily_budget),
      weight: Number(form.weight),
      target_locales: form.target_locales.split(/[,，\s]+/).filter(Boolean),
      target_categories: form.target_categories.split(/[,，\s]+/).filter(Boolean),
      status: "draft",
    });
    if (ok) setForm({ ...EMPTY_CAMPAIGN });
  };

  const submitCreative = async () => {
    if (!activeCid || !creativeForm.title.trim() || !creativeForm.target_url.trim()) { flash("请填写素材标题与落地页"); return; }
    const ok = await post({ action: "addCreative", campaign_id: activeCid, ...creativeForm });
    if (ok) setCreativeForm({ title: "", description: "", target_url: "", image_url: "", cta_text: "了解更多" });
  };

  const money = (v: number) => `${(v / 100).toFixed(2)} 元`;

  return (
    <div className="ad-admin">
      <div className="admin-tabs">
        {([["dashboard", "数据看板"], ["campaigns", "活动与素材"], ["withdrawals", `提现审核${withdrawals.length ? ` (${withdrawals.length})` : ""}`]] as [Sub, string][]).map(([k, label]) => (
          <button key={k} className={"admin-tab" + (sub === k ? " active" : "")} onClick={() => setSub(k)}>{label}</button>
        ))}
      </div>
      {msg && <div className="admin-msg">{msg}</div>}
      {busy && <div className="admin-msg">处理中…</div>}

      {sub === "dashboard" && dash && (
        <div className="ad-admin-section">
          <div className="admin-stats">
            <Stat label="总曝光" value={dash.totalImpressions} />
            <Stat label="总点击" value={dash.totalClicks} />
            <Stat label="点击率 CTR" value={dash.ctr} />
            <Stat label="千次曝光收益 eCPM" value={dash.ecpm} />
            <Stat label="广告主消耗" value={dash.totalCost} />
            <Stat label="作者分成" value={dash.totalAuthorShare} />
            <Stat label="活跃活动" value={dash.activeCampaigns} />
          </div>
          <h3 className="member-h3">近 14 日趋势</h3>
          <table className="admin-table">
            <thead><tr><th>日期</th><th>曝光</th><th>点击</th><th>消耗</th></tr></thead>
            <tbody>
              {dash.byDay.map((r) => (
                <tr key={r.day}><td>{r.day}</td><td>{r.impressions}</td><td>{r.clicks}</td><td>{money(r.cost)}</td></tr>
              ))}
              {!dash.byDay.length && <tr><td colSpan={4} className="admin-empty">暂无投放数据</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {sub === "campaigns" && (
        <div className="ad-admin-section">
          <div className="ad-form-card">
            <h3 className="member-h3">新建广告活动</h3>
            <div className="ad-form-grid">
              <label>活动名称<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>广告主<input value={form.advertiser} onChange={(e) => setForm({ ...form, advertiser: e.target.value })} /></label>
              <label>计费方式<select value={form.billing} onChange={(e) => setForm({ ...form, billing: e.target.value })}><option value="cpm">CPM（千次曝光）</option><option value="cpc">CPC（点击）</option></select></label>
              <label>单价（分）{form.billing === "cpm" ? "/千次" : "/次"}<input type="number" value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></label>
              <label>总预算（分）<input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} /></label>
              <label>日预算（分，0=不限）<input type="number" value={form.daily_budget} onChange={(e) => setForm({ ...form, daily_budget: e.target.value })} /></label>
              <label>权重（轮播比例）<input type="number" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></label>
              <label>定向语种（逗号分隔，空=全部）<input value={form.target_locales} onChange={(e) => setForm({ ...form, target_locales: e.target.value })} placeholder="zh,en,ja" /></label>
              <label>定向栏目（逗号分隔，空=全部）<input value={form.target_categories} onChange={(e) => setForm({ ...form, target_categories: e.target.value })} placeholder="tech,business" /></label>
            </div>
            <button className="btn btn-primary" onClick={submitCampaign}>创建活动（草稿）</button>
          </div>

          <h3 className="member-h3">活动列表</h3>
          <table className="admin-table">
            <thead><tr><th>活动</th><th>状态/计费</th><th>预算</th><th>素材</th><th>操作</th></tr></thead>
            <tbody>
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td><div className="art-title">{c.name}</div><div className="art-meta">{c.advertiser || "自有"} · {money(c.rate)}{c.billing === "cpm" ? "/千次" : "/次"}</div></td>
                  <td><span className={"status-pill " + (c.status === "active" ? "published" : "draft")}>{c.status}</span> · {c.billing}</td>
                  <td>{money(c.spent)} / {money(c.budget)}</td>
                  <td><button className="btn-sm" onClick={() => loadCreatives(c.id)}>{c.creativeCount} 个 · 管理</button></td>
                  <td className="admin-actions">
                    {c.status === "active"
                      ? <button className="btn-sm" onClick={() => post({ action: "updateCampaign", id: c.id, status: "paused" })}>暂停</button>
                      : <button className="btn-sm" onClick={() => post({ action: "updateCampaign", id: c.id, status: "active" })}>上线</button>}
                    <button className="btn-sm danger" onClick={() => post({ action: "deleteCampaign", id: c.id })}>删除</button>
                  </td>
                </tr>
              ))}
              {!campaigns.length && <tr><td colSpan={5} className="admin-empty">暂无活动，先创建一个</td></tr>}
            </tbody>
          </table>

          {activeCid && (
            <div className="ad-form-card">
              <h3 className="member-h3">素材管理 · 活动 #{activeCid}</h3>
              <div className="ad-form-grid">
                <label>标题<input value={creativeForm.title} onChange={(e) => setCreativeForm({ ...creativeForm, title: e.target.value })} /></label>
                <label>描述<input value={creativeForm.description} onChange={(e) => setCreativeForm({ ...creativeForm, description: e.target.value })} /></label>
                <label>落地页<input value={creativeForm.target_url} onChange={(e) => setCreativeForm({ ...creativeForm, target_url: e.target.value })} placeholder="https://..." /></label>
                <label>图片链接（选填）<input value={creativeForm.image_url} onChange={(e) => setCreativeForm({ ...creativeForm, image_url: e.target.value })} /></label>
                <label>按钮文案<input value={creativeForm.cta_text} onChange={(e) => setCreativeForm({ ...creativeForm, cta_text: e.target.value })} /></label>
              </div>
              <button className="btn btn-primary" onClick={submitCreative}>添加素材</button>
              <table className="admin-table">
                <thead><tr><th>素材</th><th>落地页</th><th></th></tr></thead>
                <tbody>
                  {creatives.map((cr) => (
                    <tr key={cr.id}>
                      <td><div className="art-title">{cr.title}</div><div className="art-meta">{cr.description}</div></td>
                      <td><a href={cr.target_url} target="_blank" rel="noreferrer">{cr.target_url.slice(0, 50)}</a></td>
                      <td><button className="btn-sm danger" onClick={() => post({ action: "deleteCreative", id: cr.id })}>删除</button></td>
                    </tr>
                  ))}
                  {!creatives.length && <tr><td colSpan={3} className="admin-empty">暂无素材</td></tr>}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {sub === "withdrawals" && (
        <div className="ad-admin-section">
          <table className="admin-table">
            <thead><tr><th>申请</th><th>金额</th><th>时间</th><th>操作</th></tr></thead>
            <tbody>
              {withdrawals.map((w) => (
                <tr key={w.id}>
                  <td><div className="art-title">{w.username}</div><div className="art-meta">#{w.id} · user {w.user_id}</div></td>
                  <td>{money(w.amount)}</td>
                  <td>{new Date(w.requested_at).toLocaleString()}</td>
                  <td className="admin-actions">
                    <button className="btn-sm" onClick={() => post({ action: "handleWithdrawal", id: w.id, approve: true })}>通过</button>
                    <button className="btn-sm danger" onClick={() => post({ action: "handleWithdrawal", id: w.id, approve: false, note: "审核未通过" })}>驳回</button>
                  </td>
                </tr>
              ))}
              {!withdrawals.length && <tr><td colSpan={4} className="admin-empty">暂无待审提现</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div className="admin-stat"><div className="admin-stat-v">{value}</div><div className="admin-stat-l">{label}</div></div>;
}
