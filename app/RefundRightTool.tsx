"use client";

import { useMemo, useState } from "react";
import { PwaControls } from "./PwaControls";

type Attribution = "" | "taxpayer" | "government";
type ResultKind = "blocked" | "ten" | "fifteen";

type Decision = {
  kind: ResultKind;
  headline: string;
  summary: string;
  basis: string;
  ruleLabel: string;
  paymentDate: Date;
  periodStart?: Date;
  periodEnd?: Date;
  oldPeriodEnd?: Date;
  reformMarker?: Date;
  contextNote?: string;
};

const REFORM_DATE = dateFromIso("2021-12-19");
const TAXPAYER_CUTOFF = dateFromIso("2016-12-18");
const TRANSITION_START = dateFromIso("2016-12-19");
const PRE_REFORM_END = dateFromIso("2021-12-18");
const GOVERNMENT_TRANSITION_END = dateFromIso("2036-12-18");

function dateFromIso(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function isoFromDate(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function addYearsMinusOneDay(date: Date, years: number) {
  const next = new Date(date.getTime());
  next.setUTCFullYear(next.getUTCFullYear() + years);
  next.setUTCDate(next.getUTCDate() - 1);
  return next;
}

function formatRocDate(date: Date) {
  return `民國${date.getUTCFullYear() - 1911}年${date.getUTCMonth() + 1}月${date.getUTCDate()}日`;
}

function formatShortRocDate(date: Date) {
  return `${date.getUTCFullYear() - 1911}.${String(date.getUTCMonth() + 1).padStart(2, "0")}.${String(date.getUTCDate()).padStart(2, "0")}`;
}

function todayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

function decide(
  attribution: Exclude<Attribution, "">,
  paymentDate: Date,
): Decision {
  if (attribution === "taxpayer") {
    if (paymentDate <= TAXPAYER_CUTOFF) {
      return {
        kind: "blocked",
        headline: "不得申請",
        summary:
          "修法施行時，修正前第28條第1項所定5年申請期間已經屆滿，不因修法而重新取得請求權。",
        basis: "適用修正前稅捐稽徵法第28條第1項",
        ruleLabel: "可歸責於納稅義務人｜舊法期間已屆滿",
        paymentDate,
        oldPeriodEnd: addYearsMinusOneDay(paymentDate, 5),
        reformMarker: REFORM_DATE,
      };
    }

    const isTransition =
      paymentDate >= TRANSITION_START && paymentDate <= PRE_REFORM_END;
    return {
      kind: "ten",
      headline: "10年",
      summary: `自繳納之日起10年內得申請退還；本案申請期間至${formatRocDate(addYearsMinusOneDay(paymentDate, 10))}止。`,
      basis: isTransition
        ? "適用修正後稅捐稽徵法第28條第5項前段"
        : "適用修正後稅捐稽徵法第28條第1項本文",
      ruleLabel: isTransition
        ? "可歸責於納稅義務人｜修法過渡案件"
        : "可歸責於納稅義務人｜修法後案件",
      paymentDate,
      periodStart: paymentDate,
      periodEnd: addYearsMinusOneDay(paymentDate, 10),
      reformMarker: isTransition ? REFORM_DATE : undefined,
    };
  }

  if (paymentDate <= PRE_REFORM_END) {
    return {
      kind: "fifteen",
      headline: "15年",
      summary:
        "修法前因政府機關錯誤所生溢繳稅款，自110年12月19日起15年內得申請退還。",
      basis: "適用修正後稅捐稽徵法第28條第5項後段",
      ruleLabel: "可歸責於政府機關｜修法前舊案",
      paymentDate,
      periodStart: REFORM_DATE,
      periodEnd: GOVERNMENT_TRANSITION_END,
      contextNote: `原繳納日：${formatRocDate(paymentDate)}`,
    };
  }

  return {
    kind: "fifteen",
    headline: "15年",
    summary: `自繳納之日起15年內得申請退還；本案申請期間至${formatRocDate(addYearsMinusOneDay(paymentDate, 15))}止。`,
    basis: "適用修正後稅捐稽徵法第28條第1項但書",
    ruleLabel: "可歸責於政府機關｜修法後案件",
    paymentDate,
    periodStart: paymentDate,
    periodEnd: addYearsMinusOneDay(paymentDate, 15),
  };
}

function positionInRange(point: Date, start: Date, end: Date) {
  const span = Math.max(1, end.getTime() - start.getTime());
  return Math.min(
    100,
    Math.max(0, ((point.getTime() - start.getTime()) / span) * 100),
  );
}

function Timeline({ decision, today }: { decision: Decision; today: Date }) {
  if (decision.kind === "blocked") {
    const oldEnd = decision.oldPeriodEnd!;
    const start = decision.paymentDate;
    const displayEnd = decision.reformMarker!;
    const expiredAt = positionInRange(oldEnd, start, displayEnd);

    return (
      <section className="timeline-panel blocked" aria-label="不得申請時間軸">
        <div className="timeline-heading">
          <div>
            <p className="eyebrow">申請期間時間軸</p>
            <h3>舊法5年期間已在修法前屆滿</h3>
          </div>
          <span className="status-badge danger">修法不復活</span>
        </div>
        <div
          className="timeline-stage"
          role="img"
          aria-label={`繳納日${formatRocDate(start)}，舊法5年期間於${formatRocDate(oldEnd)}屆滿，110年12月19日修法施行時不得重新申請。`}
        >
          <div className="track muted-track" />
          <div
            className="period-bar expired-bar"
            style={{ width: `${expiredAt}%` }}
          />
          <TimelineMarker position={0} tone="navy" label="繳納日" date={start} />
          <TimelineMarker position={expiredAt} tone="red" label="舊法5年屆滿" date={oldEnd} align="center" />
          <TimelineMarker position={100} tone="gray" label="修法施行" date={REFORM_DATE} align="right" />
        </div>
        <div className="timeline-caption danger-caption">
          於110年12月19日修法施行時，原5年申請期間已屆滿，因此不得依過渡規定改適用10年。
        </div>
      </section>
    );
  }

  const start = decision.periodStart!;
  const end = decision.periodEnd!;
  const todayPosition = positionInRange(today, start, end);
  const hasStarted = today >= start;
  const expired = today > end;
  const activeWidth = expired ? 100 : hasStarted ? todayPosition : 0;
  const reformPosition =
    decision.reformMarker &&
    decision.reformMarker > start &&
    decision.reformMarker < end
      ? positionInRange(decision.reformMarker, start, end)
      : undefined;

  return (
    <section className={`timeline-panel ${decision.kind}`} aria-label={`${decision.headline}退稅申請期間時間軸`}>
      <div className="timeline-heading">
        <div>
          <p className="eyebrow">申請期間時間軸</p>
          <h3>{formatRocDate(start)}－{formatRocDate(end)}</h3>
          {decision.contextNote ? <p className="context-note">{decision.contextNote}</p> : null}
        </div>
        <span className={`status-badge ${expired ? "danger" : hasStarted ? "active" : "pending"}`}>
          {expired ? "申請期間已屆滿" : hasStarted ? "目前仍在期間內" : "申請期間尚未開始"}
        </span>
      </div>
      <div className="timeline-stage" role="img" aria-label={`申請期間自${formatRocDate(start)}起至${formatRocDate(end)}止。`}>
        <div className="track" />
        <div className={`period-bar ${expired ? "expired-bar" : "active-bar"}`} style={{ width: `${activeWidth}%` }} />
        <TimelineMarker position={0} tone="navy" label={start.getTime() === decision.paymentDate.getTime() ? "繳納／起算日" : "起算日"} date={start} />
        {reformPosition !== undefined ? <TimelineMarker position={reformPosition} tone="gold today" label="修法施行" date={REFORM_DATE} align="center" /> : null}
        {hasStarted && !expired ? <TimelineMarker position={todayPosition} tone="today" label="今天" date={today} align="center" /> : null}
        <TimelineMarker position={100} tone={expired ? "red" : "green"} label="申請截止日" date={end} align="right" />
      </div>
      <div className="timeline-caption">
        <span>法定期間：<strong>{decision.headline}</strong></span>
        <span>截止日：<strong>{formatShortRocDate(end)}</strong></span>
      </div>
    </section>
  );
}

function TimelineMarker({ position, tone, label, date, align = "left" }: { position: number; tone: string; label: string; date: Date; align?: "left" | "center" | "right" }) {
  return (
    <div className={`timeline-marker ${tone} ${align}`} style={{ left: `${position}%` }}>
      <span className="marker-dot" />
      <span className="marker-label">{label}</span>
      <span className="marker-date">{formatShortRocDate(date)}</span>
    </div>
  );
}

export function RefundRightTool() {
  const [attribution, setAttribution] = useState<Attribution>("");
  const [paymentDate, setPaymentDate] = useState("");
  const today = useMemo(() => todayUtc(), []);
  const todayIso = isoFromDate(today);
  const decision = useMemo(() => {
    if (!attribution || !paymentDate) return null;
    return decide(attribution, dateFromIso(paymentDate));
  }, [attribution, paymentDate]);

  function reset() {
    setAttribution("");
    setPaymentDate("");
  }

  return (
    <main>
      <header className="hero">
        <div className="hero-inner">
          <p className="kicker">稅捐稽徵法第28條</p>
          <h1>退稅請求權期間判斷工具</h1>
          <p className="hero-copy">選擇錯誤歸責對象並輸入稅款繳納日期，即時呈現不得申請、10年或15年的適用結果與具體申請期間。</p>
          <PwaControls />
        </div>
      </header>

      <div className="page-shell">
        <section className="input-panel" aria-labelledby="input-title">
          <div className="section-heading">
            <div><p className="step-label">STEP 01</p><h2 id="input-title">輸入案件條件</h2></div>
            <div className="action-buttons">
              {(attribution || paymentDate) && <button className="reset-button" type="button" onClick={reset}>重新輸入</button>}
              <button className="print-button" type="button" onClick={() => window.print()}>列印</button>
            </div>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>錯誤是否可歸責於政府機關？</span>
              <select value={attribution} onChange={(event) => setAttribution(event.target.value as Attribution)}>
                <option value="">請選擇</option>
                <option value="government">是，可歸責於政府機關</option>
                <option value="taxpayer">否，可歸責於納稅義務人</option>
              </select>
              <small>「否」表示錯誤不可歸責於政府機關，依流程圖歸入納稅義務人錯誤。</small>
            </label>
            <label className="field">
              <span>稅款實際繳納日期</span>
              <input type="date" value={paymentDate} max={todayIso} onChange={(event) => setPaymentDate(event.target.value)} />
              <small>以各筆稅款的實際繳納日分別判斷。</small>
            </label>
          </div>
        </section>

        {!decision ? (
          <section className="empty-state" aria-live="polite">
            <span className="empty-number">02</span>
            <div><h2>等待案件資料</h2><p>完成上方2項輸入後，判定結果與時間軸會立即顯示於此。</p></div>
          </section>
        ) : (
          <>
            <section className={`result-panel ${decision.kind}`} aria-live="polite" aria-atomic="true">
              <div className="result-copy">
                <p className="step-label">STEP 02｜判定結果</p>
                <p className="rule-label">{decision.ruleLabel}</p>
                <h2>{decision.headline}</h2>
                <p>{decision.summary}</p>
                <span className="basis-chip">{decision.basis}</span>
              </div>
              <div className="result-metric" aria-hidden="true">
                <span>{decision.kind === "blocked" ? "×" : decision.headline.replace("年", "")}</span>
                <small>{decision.kind === "blocked" ? "不得申請" : "年"}</small>
              </div>
            </section>
            <Timeline decision={decision} today={today} />
          </>
        )}

        <section className="law-panel" aria-labelledby="law-title">
          <div className="law-heading">
            <p className="step-label">STEP 03</p>
            <h2 id="law-title">法條說明</h2>
            <p>本工具僅聚焦「錯誤歸責」及「申請期間」的簡化判斷。</p>
          </div>
          <div className="law-grid">
            <article>
              <span className="article-number">第28條第1項</span>
              <h3>修法後一般規則</h3>
              <p>因錯誤致溢繳稅款者，自繳納日起10年內申請；但因可歸責於政府機關之錯誤者，自繳納日起15年間不行使而消滅。</p>
            </article>
            <article>
              <span className="article-number">第28條第5項</span>
              <h3>修法前案件的過渡規則</h3>
              <p>納稅義務人錯誤舊案於修法施行時尚未逾原5年期間者，改適用10年；政府機關錯誤舊案，自110年12月19日起15年內申請。</p>
            </article>
          </div>
          <div className="scope-note">
            <strong>使用提醒</strong>
            <p>本結果不處理稅捐稽徵法第28條第3項(行政法院實體確定判決)及第7項(行為人明知無納稅義務)規定之情形。正式案件仍應依完整卷證及最新法令個案認定。</p>
          </div>
        </section>

        <footer>
          <div className="footer-notes">
            <p>依110年12月19日生效之稅捐稽徵法第28條設計</p>
            <p>本頁為輔助判斷工具，不取代稅捐稽徵機關的個案審查。</p>
          </div>
          <p className="copyright">© 2026 苗栗縣政府稅務局 Don Huang All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
