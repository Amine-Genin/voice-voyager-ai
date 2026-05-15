import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Session = {
  id: string;
  type: string;
  score: number;
  duration_sec: number;
  detail: string | null;
  created_at: string;
};

const TYPE_LABEL: Record<string, string> = {
  prononciation: "Prononciation",
  respiration: "Respiration",
  compagnon: "Compagnon",
  duel: "Duel",
  sortilege: "Sortilèges",
};

function withinDays(s: Session, days: number) {
  const limit = Date.now() - days * 24 * 3600 * 1000;
  return new Date(s.created_at).getTime() >= limit;
}

function buildDailySeries(sessions: Session[], days: number) {
  const series: { date: Date; count: number; avg: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
    const next = new Date(d); next.setDate(next.getDate() + 1);
    const day = sessions.filter((s) => {
      const t = new Date(s.created_at).getTime();
      return t >= d.getTime() && t < next.getTime();
    });
    const avg = day.length ? Math.round(day.reduce((a, b) => a + b.score, 0) / day.length) : 0;
    series.push({ date: d, count: day.length, avg });
  }
  return series;
}

function drawBarChart(
  doc: jsPDF, x: number, y: number, w: number, h: number,
  data: { label: string; value: number }[], maxLabel: string,
) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const padL = 8, padB = 14;
  const innerW = w - padL, innerH = h - padB;
  // axes
  doc.setDrawColor(210); doc.setLineWidth(0.2);
  doc.line(x + padL, y, x + padL, y + innerH);
  doc.line(x + padL, y + innerH, x + w, y + innerH);
  // bars
  const bw = innerW / data.length;
  doc.setFillColor(244, 179, 138); // soft pastel orange
  data.forEach((d, i) => {
    const bh = (d.value / max) * (innerH - 2);
    const bx = x + padL + i * bw + bw * 0.15;
    const by = y + innerH - bh;
    doc.rect(bx, by, bw * 0.7, bh, "F");
  });
  // x labels
  doc.setFontSize(7); doc.setTextColor(110);
  data.forEach((d, i) => {
    const bx = x + padL + i * bw + bw / 2;
    doc.text(d.label, bx, y + h - 2, { align: "center" });
  });
  // max label
  doc.text(`${maxLabel}: ${max}`, x + w, y - 2, { align: "right" });
  doc.setTextColor(0);
}

export function generateChildReport(opts: {
  childName: string;
  parentName: string;
  stars: number;
  sessions: Session[];
}) {
  const { childName, parentName, stars, sessions } = opts;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const today = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });

  // Header band
  doc.setFillColor(255, 232, 213);
  doc.rect(0, 0, W, 28, "F");
  doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(40, 30, 60);
  doc.text("Parlami — Rapport de progrès", 14, 14);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(80);
  doc.text(`Enfant : ${childName}    •    Parent : ${parentName}    •    ${today}`, 14, 22);

  // KPIs
  const last7 = sessions.filter((s) => withinDays(s, 7));
  const last30 = sessions.filter((s) => withinDays(s, 30));
  const avg = (arr: Session[]) =>
    arr.length ? Math.round(arr.reduce((a, b) => a + b.score, 0) / arr.length) : 0;
  const minutes = (arr: Session[]) => Math.round(arr.reduce((a, b) => a + b.duration_sec, 0) / 60);

  doc.setTextColor(0);
  doc.setFontSize(12); doc.setFont("helvetica", "bold");
  doc.text("Vue d'ensemble", 14, 40);

  const kpis = [
    ["7 jours · sessions", String(last7.length)],
    ["7 jours · score moyen", `${avg(last7)}/100`],
    ["7 jours · temps", `${minutes(last7)} min`],
    ["30 jours · sessions", String(last30.length)],
    ["30 jours · score moyen", `${avg(last30)}/100`],
    ["Étoiles cumulées", `${stars} ⭐`],
  ];
  autoTable(doc, {
    startY: 44,
    head: [["Indicateur", "Valeur"]],
    body: kpis,
    theme: "grid",
    headStyles: { fillColor: [196, 181, 253], textColor: 30 },
    styles: { fontSize: 10, cellPadding: 2.5 },
    margin: { left: 14, right: 14 },
  });

  let y = (doc as any).lastAutoTable.finalY + 8;

  // 7-day chart
  const series7 = buildDailySeries(sessions, 7);
  doc.setFont("helvetica", "bold"); doc.setFontSize(12);
  doc.text("Évolution sur 7 jours (sessions / jour)", 14, y);
  drawBarChart(
    doc, 14, y + 4, W - 28, 38,
    series7.map((d) => ({ label: d.date.toLocaleDateString("fr-FR", { weekday: "short" }), value: d.count })),
    "max",
  );
  y += 50;

  // 30-day chart
  const series30 = buildDailySeries(sessions, 30);
  doc.setFont("helvetica", "bold"); doc.setFontSize(12);
  doc.text("Évolution sur 30 jours (score moyen / jour)", 14, y);
  drawBarChart(
    doc, 14, y + 4, W - 28, 42,
    series30.map((d, i) => ({
      label: i % 5 === 0 ? d.date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }) : "",
      value: d.avg,
    })),
    "max",
  );
  y += 56;

  // Strengths by activity
  const byType: Record<string, Session[]> = {};
  for (const s of last30) (byType[s.type] ||= []).push(s);
  const ranked = Object.entries(byType)
    .map(([type, arr]) => ({
      type,
      label: TYPE_LABEL[type] ?? type,
      sessions: arr.length,
      avg: avg(arr),
      best: Math.max(...arr.map((a) => a.score)),
    }))
    .sort((a, b) => b.avg - a.avg);

  if (y > 230) { doc.addPage(); y = 20; }
  doc.setFont("helvetica", "bold"); doc.setFontSize(12);
  doc.text("Points forts de l'enfant", 14, y);

  if (ranked.length === 0) {
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(110);
    doc.text("Pas encore de données sur les 30 derniers jours.", 14, y + 6);
    doc.setTextColor(0);
  } else {
    autoTable(doc, {
      startY: y + 4,
      head: [["Activité", "Sessions", "Score moyen", "Meilleur score"]],
      body: ranked.map((r) => [r.label, String(r.sessions), `${r.avg}/100`, `${r.best}/100`]),
      theme: "striped",
      headStyles: { fillColor: [167, 243, 208], textColor: 30 },
      styles: { fontSize: 10, cellPadding: 2.5 },
      margin: { left: 14, right: 14 },
    });

    const top = ranked[0];
    const weak = ranked[ranked.length - 1];
    y = (doc as any).lastAutoTable.finalY + 6;
    doc.setFont("helvetica", "normal"); doc.setFontSize(10);
    const lines = [
      `• Activité préférée : ${top.label} (moyenne ${top.avg}/100).`,
      ranked.length > 1 && weak.avg < top.avg
        ? `• À renforcer : ${weak.label} (moyenne ${weak.avg}/100). Quelques sessions courtes feront la différence.`
        : `• Continue ainsi, la régularité est excellente !`,
      `• Régularité 7 jours : ${last7.length} sessions, ${minutes(last7)} minutes.`,
    ].filter(Boolean) as string[];
    lines.forEach((l, i) => doc.text(l, 14, y + i * 6));
  }

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8); doc.setTextColor(140);
    doc.text(`Parlami · Rapport généré le ${today}  ·  Page ${i}/${pageCount}`, W / 2, 290, { align: "center" });
  }

  const safe = childName.replace(/[^a-z0-9-_]+/gi, "_") || "enfant";
  doc.save(`parlami-rapport-${safe}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function generateSessionReport(opts: {
  childName: string;
  doctorName: string;
  session: Session;
}) {
  const { childName, doctorName, session } = opts;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const today = new Date().toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  doc.setFillColor(224, 242, 254);
  doc.rect(0, 0, W, 28, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.text("Parlami — Rapport de séance", 14, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Docteur: ${doctorName}    •    Date d'édition: ${today}`, 14, 22);

  autoTable(doc, {
    startY: 38,
    head: [["Champ", "Valeur"]],
    body: [
      ["Enfant", childName],
      ["Type de séance", TYPE_LABEL[session.type] ?? session.type],
      ["Score", `${session.score}/100`],
      ["Durée", `${Math.round(session.duration_sec / 60)} min (${session.duration_sec} sec)`],
      [
        "Date de la séance",
        new Date(session.created_at).toLocaleString("fr-FR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [147, 197, 253], textColor: 30 },
    styles: { fontSize: 10, cellPadding: 2.5 },
    margin: { left: 14, right: 14 },
  });

  const afterTableY = (doc as any).lastAutoTable.finalY + 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("Observation de séance", 14, afterTableY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const detail = session.detail?.trim() || "Aucun détail saisi pour cette séance.";
  const wrapped = doc.splitTextToSize(detail, W - 28);
  doc.text(wrapped, 14, afterTableY + 7);

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(130);
    doc.text(`Parlami · Rapport de séance · Page ${i}/${pageCount}`, W / 2, 290, {
      align: "center",
    });
  }

  const safeChild = childName.replace(/[^a-z0-9-_]+/gi, "_") || "enfant";
  const safeType = (TYPE_LABEL[session.type] ?? session.type).replace(/[^a-z0-9-_]+/gi, "_");
  doc.save(`parlami-seance-${safeChild}-${safeType}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
