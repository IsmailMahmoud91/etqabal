import type { Fee } from "@/lib/types";
import { egp } from "@/lib/labels";

// Fee rows come as one long list ("الشهادة المصري المرحلة الابتدائية للصف الاول"). For reading on a phone we group them by
// certificate, then by stage, and show only the grade next to the amount. Text we cannot split stays as it was written.
const STAGES: [RegExp, string][] = [[/حضانة|كى جى|kg\b|kindergarten|nursery/i, "رياض أطفال"], [/المرحلة التمهيدية(?: للمدرسة)?/, "تمهيدي"], [/المرحلة الابتدائية/, "ابتدائي"], [/المرحلة الاعدادية/, "إعدادي"], [/المرحلة الثانوية/, "ثانوي"]];
const ORD = ["الاول", "الثانى", "الثالث", "الرابع", "الخامس", "السادس"];
type Row = { system: string; stage: string; label: string; order: number; f: Fee };
function parse(f: Fee): Row {
  const g = f.grade.replace(/\s+/g, " ").trim();
  if (!/[\u0600-\u06FF]/.test(g)) return { system: "", stage: "", label: g, order: 0, f };
  const st = STAGES.find(([re]) => re.test(g));
  const cls = g.match(/للصف (\S+)/), kg = g.match(/كى جى (\S+)/);
  const system = g.replace(/المرحلة (التمهيدية للمدرسة|التمهيدية|الابتدائية|الاعدادية|الثانوية)|حضانة|للصف \S+|كى جى \S+/g, "").replace(/\s+/g, " ").trim();
  if (!st || (!cls && !kg)) return { system: "", stage: "", label: g, order: 0, f };
  const label = kg ? `KG ${kg[1].replace(/[١٢٣]/, (x) => String("١٢٣".indexOf(x) + 1))}` : `الصف ${cls![1]}`;
  const order = kg ? "١٢٣".indexOf(kg[1]) : ORD.indexOf(cls![1]);
  return { system, stage: st[1], label, order: order < 0 ? 99 : order, f };
}
const range = (rows: Row[]) => { const a = rows.map((r) => r.f.amount), cur = rows[0].f.currency, lo = Math.min(...a), hi = Math.max(...a); return lo === hi ? egp(lo, cur) : `${lo.toLocaleString("en-US")} – ${egp(hi, cur)}`; };
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "المصدر"; } };

export default function Fees({ fees, demo }: { fees: Fee[]; demo?: boolean }) {
  const rows = fees.map(parse);
  const systems = [...new Set(rows.map((r) => r.system))];
  const stageNames = [...STAGES.map((s) => s[1]), ""];
  return (
    <div className="fee-groups">
      {systems.map((sys, i) => {
        const inSys = rows.filter((r) => r.system === sys);
        const years = [...new Set(inSys.map((r) => r.f.year))], srcs = [...new Set(inSys.map((r) => r.f.sourceUrl))];
        return (
          <details className="fee-group" key={sys || "all"} open={i === 0 && fees.length <= 6}>
            <summary><b>{sys || (systems.length > 1 ? "صفوف تانية" : "المصاريف حسب الصف")}</b><span>{range(inSys)}</span></summary>
            <div className="fee-stages">
              {stageNames.map((st) => {
                const list = inSys.filter((r) => r.stage === st).sort((a, b) => a.order - b.order);
                return list.length ? (
                  <div className="fee-stage" key={st || "x"}>
                    {st ? <h3>{st}</h3> : null}
                    <ul>{list.map((r, j) => <li key={j}><span>{r.label}{r.f.note ? <small> {r.f.note}</small> : null}</span><b>{egp(r.f.amount, r.f.currency)}</b></li>)}</ul>
                  </div>
                ) : null;
              })}
            </div>
            <p className="note">السنة الدراسية: {years.map((y) => (/\d{4}/.test(y) ? y : "مش مذكورة في المصدر")).join("، ")} · المصدر: {demo ? "بيانات تجريبية" : srcs.map((u, j) => <a key={u} href={u}>{j ? "، " : ""}{hostOf(u)}</a>)}</p>
          </details>
        );
      })}
    </div>
  );
}
