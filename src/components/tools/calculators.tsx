"use client";
import { useState } from "react";
import { dilution, money, runway, unitEconomics, valuation } from "@/lib/tools/calc";
import { CurrencySelect, Num, panel, Result } from "./ui";

export function ValuationTool() {
  const [c, setC] = useState("USD"); const [arr, setArr] = useState(500000); const [growth, setGrowth] = useState(80); const [gm, setGm] = useState(75); const [nrr, setNrr] = useState(105);
  const v = valuation({ arr, growth, grossMargin: gm, nrr });
  return <div className={panel}><div className="space-y-4"><CurrencySelect value={c} onChange={setC} /><Num label="Annual recurring revenue (ARR)" value={arr} onChange={setArr} /><Num label="Year-over-year growth" value={growth} onChange={setGrowth} suffix="%" /><Num label="Gross margin" value={gm} onChange={setGm} suffix="%" /><Num label="Net revenue retention" value={nrr} onChange={setNrr} suffix="%" /></div>
    <div className="space-y-3" aria-live="polite"><Result label="Indicative valuation" value={money(v.mid, c)} big tone="good" /><div className="grid grid-cols-2 gap-3"><Result label="Low" value={money(v.low, c)} /><Result label="High" value={money(v.high, c)} /></div><Result label="ARR multiple used" value={`${v.multiple}×`} /><p className="text-xs text-muted">A rule-of-thumb estimate for planning. It is not a formal valuation or financial advice.</p></div></div>;
}

export function RunwayTool() {
  const [c, setC] = useState("USD"); const [cash, setCash] = useState(150000); const [exp, setExp] = useState(18000); const [rev, setRev] = useState(4000); const [g, setG] = useState(5);
  const r = runway({ cash, expenses: exp, revenue: rev, revenueGrowth: g });
  const zero = r.months ? new Date(new Date().setMonth(new Date().getMonth() + r.months)).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : null;
  return <div className={panel}><div className="space-y-4"><CurrencySelect value={c} onChange={setC} /><Num label="Cash in the bank" value={cash} onChange={setCash} /><Num label="Monthly expenses" value={exp} onChange={setExp} /><Num label="Monthly revenue" value={rev} onChange={setRev} /><Num label="Expected monthly revenue growth" value={g} onChange={setG} suffix="%" hint="Use 0 to be cautious." /></div>
    <div className="space-y-3" aria-live="polite"><Result label="Runway" value={r.profitable ? "Cash-flow positive" : r.months === null ? "10+ years" : `${r.months} months`} big tone={r.profitable || (r.months ?? 99) >= 12 ? "good" : "bad"} /><div className="grid grid-cols-2 gap-3"><Result label="Net burn / month" value={money(r.burn, c)} /><Result label="Cash runs out" value={zero ?? "Not projected"} /></div><p className="text-xs text-muted">Aim for 12 to 18 months and start raising with at least 6 months left.</p></div></div>;
}

export function DilutionTool() {
  const [c, setC] = useState("USD"); const [f, setF] = useState(80); const [o, setO] = useState(10); const [p, setP] = useState(10); const [raise, setRaise] = useState(500000); const [pre, setPre] = useState(4500000); const [np, setNp] = useState(5);
  const d = dilution({ founderPct: f, otherPct: o, poolPct: p, raise, preMoney: pre, newPoolPct: np });
  const sum = f + o + p;
  return <div className={panel}><div className="space-y-4"><CurrencySelect value={c} onChange={setC} /><div className="grid grid-cols-3 gap-3"><Num label="Founders" value={f} onChange={setF} suffix="%" /><Num label="Others" value={o} onChange={setO} suffix="%" /><Num label="Option pool" value={p} onChange={setP} suffix="%" /></div>{Math.abs(sum - 100) > 0.01 ? <p role="alert" className="text-xs font-semibold text-danger">Current ownership adds up to {sum}%. It should be 100%.</p> : null}<Num label="Amount raised" value={raise} onChange={setRaise} /><Num label="Pre-money valuation" value={pre} onChange={setPre} /><Num label="New option pool created in this round" value={np} onChange={setNp} suffix="%" hint="Share of post-money ownership." /></div>
    <div className="space-y-3" aria-live="polite"><Result label="Founders own after" value={`${d.founder.toFixed(1)}%`} big tone="good" /><div className="grid grid-cols-2 gap-3"><Result label="New investors" value={`${d.investor.toFixed(1)}%`} /><Result label="Post-money" value={money(d.post, c)} /><Result label="Others" value={`${d.other.toFixed(1)}%`} /><Result label="Option pool" value={`${d.pool.toFixed(1)}%`} /></div><p className="text-xs text-muted">Models one priced equity round. SAFEs and convertible notes convert later.</p></div></div>;
}

export function UnitTool() {
  const [c, setC] = useState("USD"); const [arpa, setArpa] = useState(50); const [gm, setGm] = useState(80); const [churn, setChurn] = useState(4); const [cac, setCac] = useState(300);
  const u = unitEconomics({ arpa, grossMargin: gm, churn, cac });
  return <div className={panel}><div className="space-y-4"><CurrencySelect value={c} onChange={setC} /><Num label="Monthly revenue per customer (ARPA)" value={arpa} onChange={setArpa} /><Num label="Gross margin" value={gm} onChange={setGm} suffix="%" /><Num label="Monthly churn" value={churn} onChange={setChurn} suffix="%" /><Num label="Customer acquisition cost (CAC)" value={cac} onChange={setCac} /></div>
    <div className="space-y-3" aria-live="polite"><Result label="LTV : CAC" value={u.ratio ? `${u.ratio.toFixed(1)} : 1` : "n/a"} big tone={u.ratio >= 3 ? "good" : "bad"} /><div className="grid grid-cols-2 gap-3"><Result label="Lifetime value" value={money(u.ltv, c)} /><Result label="CAC payback" value={u.payback ? `${u.payback.toFixed(1)} months` : "n/a"} /></div><Result label="Average customer lifetime" value={u.lifetime ? `${u.lifetime.toFixed(0)} months` : "n/a"} /><p className="text-xs text-muted">3:1 or higher is a common benchmark. Below 1:1 each customer loses money.</p></div></div>;
}
