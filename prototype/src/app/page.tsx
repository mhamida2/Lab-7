"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { balances } from "@/lib/expenses";

type Member = { id: string; name: string };
type Expense = { id: string; description: string; amountCents: number; payerId: string; createdAt: string; shares: { memberId: string; amountCents: number }[] };
type Group = { id: string; name: string; members: Member[]; expenses: Expense[] };
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function Home() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<"group" | "member" | "expense" | null>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const group = groups.find(item => item.id === selected);
  const total = group?.expenses.reduce((sum, item) => sum + item.amountCents, 0) ?? 0;
  const totals = balances(group?.members ?? [], group?.expenses ?? []);

  async function load() {
    const response = await fetch("/api/groups", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    setGroups(data);
    setSelected(current => data.some((item: Group) => item.id === current) ? current : data[0]?.id ?? "");
  }
  useEffect(() => {
    load().catch(error => setError(error.message)).finally(() => setLoading(false));
  }, []);

  function open(kind: "group" | "member" | "expense") {
    setError("");
    setNotice("");
    setParticipants(group?.members.map(member => member.id) ?? []);
    setModal(kind);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/groups", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, action: modal, groupId: selected, participants }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (modal === "group") setSelected(result.id);
      setModal(null);
      setNotice("Saved successfully.");
      await load();
    } catch (error) {
      setError((error as Error).message);
    } finally { setBusy(false); }
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" href="/"><span className="brand-icon">S</span> SplitSmart<span className="brand-dot">.</span></Link>
        <p className="sidebar-label">YOUR GROUPS</p>
        <nav aria-label="Groups">
          {groups.map(item => <button key={item.id} className={selected === item.id ? "group-link active" : "group-link"} onClick={() => { setSelected(item.id); setNotice(""); setError(""); }}>
            <span className="group-icon">{item.name.slice(0, 1).toUpperCase()}</span><span>{item.name}<small>{item.members.length} members</small></span><span className="chevron">›</span>
          </button>)}
        </nav>
        <button className="new-group" onClick={() => open("group")}>＋ Create a group</button>
        <div className="sidebar-footer"><span className="online-dot" /> Lab 9 prototype<p>Shared expenses, made simple.</p></div>
      </aside>
      <main>
        <header className="topbar"><span>Workspace <span className="slash">/</span> {group?.name ?? "Your groups"}</span><span className="demo-badge">Demo workspace</span></header>
        <div className="content">
          <div className="page-heading"><div><p className="eyebrow">LESS MATH. MORE LIVING.</p><h1>{group?.name ?? "Every share, sorted."}</h1><p className="subtitle">A clear picture of what’s been shared and who’s owed.</p></div>{group && <button className="primary" disabled={!group.members.length} onClick={() => open("expense")}>＋ Add expense</button>}</div>
          {!modal && error && <div role="alert" className="alert">{error} <button onClick={() => { setError(""); load().catch(error => setError(error.message)); }}>Retry</button></div>}
          {notice && <p role="status" className="success">{notice}</p>}
          {loading ? <div className="empty" role="status">Loading your groups…</div> : !group ? <section className="empty welcome"><span className="welcome-icon">＋</span><h2>Good times. Fair shares.</h2><p>Create a group for your roommates, your next trip,<br />or the people you share everyday life with.</p><button className="primary" onClick={() => open("group")}>Create your first group</button></section> : <>
            <section className="stats" aria-label="Group summary"><article className="stat featured"><p>Total shared</p><strong>{money(total)}</strong><span>Across all group expenses</span></article><article className="stat"><p>Expenses</p><strong>{group.expenses.length.toString().padStart(2, "0")}</strong><span>Every contribution accounted for</span></article><article className="stat"><p>Group members</p><strong>{group.members.length.toString().padStart(2, "0")}</strong><span>Sharing the little things</span></article></section>
            <div className="columns"><section className="card history"><div className="section-heading"><h2>Expense history</h2><span className="count">{group.expenses.length} total</span></div>
              {!group.expenses.length ? <div className="empty"><h3>Your story starts here</h3><p>{group.members.length ? "Add your first shared expense to see it here." : "Add members, then record your first expense."}</p><button className="text-button" onClick={() => open(group.members.length ? "expense" : "member")}>{group.members.length ? "Add an expense" : "Add a member"} →</button></div> :
                <div className="expense-list">{group.expenses.map(expense => <article key={expense.id} className="expense"><span className="expense-icon">↗</span><div className="expense-info"><h3>{expense.description}</h3><p>{group.members.find(member => member.id === expense.payerId)?.name} paid · {new Date(expense.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}</p><details><summary>Split between {expense.shares.length} people</summary>{expense.shares.map(share => <p key={share.memberId}>{group.members.find(member => member.id === share.memberId)?.name}<b>{money(share.amountCents)}</b></p>)}</details></div><strong>{money(expense.amountCents)}</strong></article>)}</div>}
            </section><div className="right-column"><section className="card"><div className="section-heading"><h2>Balances</h2><span className="small-icon">⇄</span></div><p className="card-caption">Each member’s net position in this group.</p>{!totals.length ? <p className="empty-small">Balances appear when you add members.</p> : totals.map(member => <div className="balance" key={member.id}><span className="avatar">{member.name.slice(0, 1).toUpperCase()}</span><div><strong>{member.name}</strong><small>{member.balanceCents > 0 ? "Gets back" : member.balanceCents < 0 ? "Owes" : "Settled up"}</small></div><b className={member.balanceCents > 0 ? "positive" : member.balanceCents < 0 ? "negative" : "neutral"}>{member.balanceCents > 0 ? "+" : member.balanceCents < 0 ? "−" : ""}{money(Math.abs(member.balanceCents))}</b></div>)}<div className="balance-note">Equal splits. Every cent accounted for.</div></section>
            <section className="card"><div className="section-heading"><h2>Members</h2><button className="text-button" onClick={() => open("member")}>＋ Add</button></div><div className="member-chips">{group.members.map(member => <span key={member.id}>{member.name}</span>)}</div>{!group.members.length && <p className="empty-small">Invite your group into the picture by adding their names.</p>}</section></div></div>
          </>}
          <footer>SplitSmart · CIS 285 <span>Local demo data · USD · No authentication</span></footer>
        </div>
      </main>
      {modal && <div className="overlay" onClick={event => { if (event.target === event.currentTarget && !busy) setModal(null); }}><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="dialog" onKeyDown={event => { if (event.key === "Escape" && !busy) setModal(null); }}><div className="section-heading"><h2 id="dialog-title">{modal === "group" ? "Create a group" : modal === "member" ? "Add a member" : "Add an expense"}</h2><button aria-label="Close dialog" disabled={busy} onClick={() => setModal(null)} className="close">×</button></div>
        <p className="card-caption">{modal === "expense" ? "Tell us what you shared. We’ll handle the split." : "Bring your shared plans together."}</p>
        <form onSubmit={submit}>
          {modal !== "expense" ? <label>{modal === "group" ? "Group name" : "Member name"}<input autoFocus name="name" required maxLength={100} placeholder={modal === "group" ? "e.g. Maple Street roommates" : "e.g. Alice"} /></label> : <>
            <label>Description<input autoFocus name="description" required maxLength={100} placeholder="What did you share?" /></label>
            <div className="form-grid"><label>Amount (USD)<input name="amount" inputMode="decimal" required placeholder="0.00" /></label><label>Paid by<select name="payerId" required>{group?.members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label></div>
            <fieldset><legend>Split equally between</legend>{group?.members.map(member => <label className="check" key={member.id}><input type="checkbox" checked={participants.includes(member.id)} onChange={event => setParticipants(event.target.checked ? [...participants, member.id] : participants.filter(id => id !== member.id))} />{member.name}</label>)}</fieldset><p className="card-caption">Remainder cents go to participants in ascending ID order.</p>
          </>}
          {error && <p role="alert" className="alert">{error}</p>}
          <div className="dialog-actions"><button type="button" className="secondary" disabled={busy} onClick={() => setModal(null)}>Cancel</button><button className="primary" disabled={busy || (modal === "expense" && !participants.length)}>{busy ? "Saving…" : modal === "expense" ? "Save expense" : modal === "group" ? "Create group" : "Add member"}</button></div>
        </form>
      </section></div>}
    </div>
  );
}
