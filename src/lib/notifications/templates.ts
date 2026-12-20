/**
 * Gabarits d'e-mails NOVA LIEN : HTML inline, compatible clients mail,
 * vouvoiement, aucun tiret cadratin.
 */
import { fmtHour, fmtLong } from "@/lib/domain/dates";
import { PHONE_DISPLAY, SITE_URL } from "@/lib/site";

export type Email = { subject: string; html: string; text: string };

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

function layout(opts: { preheader: string; title: string; paragraphs: string[]; cta?: { label: string; url: string }; footnote?: string }): string {
  const ps = opts.paragraphs
    .map((p) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.65;color:#4a4f3f;">${p}</p>`)
    .join("");
  const cta = opts.cta
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 24px;"><tr><td style="border-radius:999px;background:#8f9e63;">
        <a href="${esc(opts.cta.url)}" style="display:inline-block;padding:14px 26px;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;color:#fbfaf4;text-decoration:none;border-radius:999px;">${esc(opts.cta.label)}</a>
      </td></tr></table>`
    : "";
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(opts.title)}</title></head>
<body style="margin:0;padding:0;background:#f1ecdc;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(opts.preheader)}</span>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f1ecdc;padding:28px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fbfaf4;border-radius:24px;overflow:hidden;font-family:Helvetica,Arial,sans-serif;">
    <tr><td style="padding:22px 28px;background:#8f9e63;">
      <span style="display:inline-block;width:30px;height:30px;line-height:30px;text-align:center;border-radius:10px;background:#fbfaf4;color:#6b7a44;font-size:16px;vertical-align:middle;">&#128062;</span>
      <span style="vertical-align:middle;margin-left:10px;color:#fbfaf4;font-weight:700;letter-spacing:0.06em;font-size:15px;">NOVA LIEN</span>
    </td></tr>
    <tr><td style="padding:32px 28px 12px;">
      <h1 style="margin:0 0 18px;font-size:24px;line-height:1.25;color:#1c2018;font-weight:700;">${esc(opts.title)}</h1>
      ${ps}
      ${cta}
      ${opts.footnote ? `<p style="margin:0 0 8px;font-size:13px;line-height:1.55;color:#7a7f6b;">${opts.footnote}</p>` : ""}
    </td></tr>
    <tr><td style="padding:20px 28px 26px;border-top:1px solid #e8e4d4;">
      <p style="margin:0;font-size:13px;line-height:1.6;color:#7a7f6b;">Amandine Pinto · Éducatrice canine comportementaliste<br>NOVA LIEN · Dijon et alentours · ${PHONE_DISPLAY}<br>
      <a href="${SITE_URL}" style="color:#6b7a44;">novalien.fr</a></p>
    </td></tr>
  </table>
  <p style="margin:16px 0 0;font-size:12px;color:#7a7f6b;font-family:Helvetica,Arial,sans-serif;">Vous pouvez gérer vos notifications depuis « Mon compte » dans votre espace.</p>
</td></tr></table>
</body></html>`;
}

const text = (lines: string[]) => lines.join("\n\n") + `\n\nAmandine Pinto, NOVA LIEN\n${SITE_URL}`;

export function invitationEmail(p: { firstName: string; dogName: string; url: string }): Email {
  const title = `Bienvenue dans l'espace de ${p.dogName}`;
  return {
    subject: `Votre espace NOVA LIEN est prêt`,
    html: layout({
      preheader: `Créez votre mot de passe pour accéder à l'espace de ${p.dogName}.`,
      title,
      paragraphs: [
        `Bonjour ${esc(p.firstName)},`,
        `J'ai préparé votre espace privé : vous y retrouverez après chaque séance le compte rendu, vos exercices à cocher au fil des jours, les fiches pratiques et vos rendez-vous.`,
        `Pour y accéder, il vous suffit de choisir votre mot de passe.`,
      ],
      cta: { label: "Créer mon mot de passe", url: p.url },
      footnote: "Ce lien est personnel et valable 24 heures. Si vous n'êtes pas à l'origine de cette demande, ignorez simplement ce message.",
    }),
    text: text([`Bonjour ${p.firstName},`, `Votre espace NOVA LIEN est prêt. Choisissez votre mot de passe : ${p.url}`]),
  };
}

export function reportPublishedEmail(p: { firstName: string; dogName: string; sessionLabel: string | null; url: string }): Email {
  return {
    subject: `Votre compte rendu de séance est disponible`,
    html: layout({
      preheader: `Le compte rendu de la séance avec ${p.dogName} vous attend dans votre espace.`,
      title: `Le carnet de ${p.dogName} s'est enrichi`,
      paragraphs: [
        `Bonjour ${esc(p.firstName)},`,
        `Le compte rendu de votre ${p.sessionLabel ? `séance ${esc(p.sessionLabel)}` : "dernière séance"} est disponible, avec vos exercices jusqu'à la prochaine fois.`,
        `Pensez à cocher vos exercices au fil des jours et à remplir « Mon retour » avant notre prochain rendez-vous.`,
      ],
      cta: { label: "Lire le compte rendu", url: p.url },
    }),
    text: text([`Bonjour ${p.firstName},`, `Votre compte rendu est disponible : ${p.url}`]),
  };
}

export function appointmentToConfirmEmail(p: { firstName: string; dogName: string; startsAt: string; place: string | null; url: string }): Email {
  const when = `${fmtLong(p.startsAt)} à ${fmtHour(p.startsAt)}`;
  return {
    subject: `Nouveau rendez-vous à confirmer : ${when}`,
    html: layout({
      preheader: `Merci de confirmer le rendez-vous du ${when}.`,
      title: "Un nouveau rendez-vous vous attend",
      paragraphs: [
        `Bonjour ${esc(p.firstName)},`,
        `Je vous propose une séance avec ${esc(p.dogName)} le <strong>${esc(when)}</strong>${p.place ? `, ${esc(p.place)}` : ""}.`,
        `Merci de le confirmer en un clic depuis votre espace.`,
      ],
      cta: { label: "Confirmer le rendez-vous", url: p.url },
    }),
    text: text([`Bonjour ${p.firstName},`, `Nouveau rendez-vous le ${when}. Confirmez-le ici : ${p.url}`]),
  };
}

export function reminderEmail(p: {
  firstName: string;
  dogName: string;
  startsAt: string;
  place: string | null;
  equipment: string[];
  instructions: string | null;
  confirmed: boolean;
  url: string;
}): Email {
  const when = `${fmtLong(p.startsAt)} à ${fmtHour(p.startsAt)}`;
  const paras = [
    `Bonjour ${esc(p.firstName)},`,
    `Petit rappel : notre séance avec ${esc(p.dogName)} a lieu <strong>${esc(when)}</strong>${p.place ? `, ${esc(p.place)}` : ""}.`,
  ];
  if (p.equipment.length) paras.push(`À prévoir : ${p.equipment.map(esc).join(", ")}.`);
  if (p.instructions) paras.push(esc(p.instructions));
  if (!p.confirmed) paras.push(`Ce rendez-vous n'est pas encore confirmé : merci de le faire depuis votre espace.`);
  return {
    subject: `Rappel : séance avec ${p.dogName} ${when}`,
    html: layout({
      preheader: `Rendez-vous ${when}.`,
      title: "À très vite !",
      paragraphs: paras,
      cta: { label: p.confirmed ? "Voir le rendez-vous" : "Confirmer le rendez-vous", url: p.url },
      footnote: "En cas d'empêchement, prévenez-moi au plus vite par téléphone.",
    }),
    text: text([`Bonjour ${p.firstName},`, `Rappel : séance ${when}. ${p.url}`]),
  };
}

export function adminAppointmentConfirmedEmail(p: { clientName: string; dogName: string; startsAt: string; url: string }): Email {
  const when = `${fmtLong(p.startsAt)} à ${fmtHour(p.startsAt)}`;
  return {
    subject: `${p.clientName} a confirmé le rendez-vous du ${fmtLong(p.startsAt)}`,
    html: layout({
      preheader: `${p.dogName} : rendez-vous confirmé.`,
      title: "Rendez-vous confirmé",
      paragraphs: [`${esc(p.clientName)} a confirmé la séance avec ${esc(p.dogName)} du <strong>${esc(when)}</strong>.`],
      cta: { label: "Ouvrir le dossier", url: p.url },
    }),
    text: text([`${p.clientName} a confirmé le rendez-vous du ${when}. ${p.url}`]),
  };
}

export function adminFeedbackEmail(p: { clientName: string; dogName: string; rating: number | null; url: string }): Email {
  return {
    subject: `Nouveau retour de séance : ${p.clientName} et ${p.dogName}`,
    html: layout({
      preheader: `${p.clientName} a rempli son retour de séance.`,
      title: "Un nouveau retour de séance",
      paragraphs: [
        `${esc(p.clientName)} a rempli « Mon retour » pour ${esc(p.dogName)}${p.rating ? ` (ressenti : ${p.rating}/10)` : ""}.`,
      ],
      cta: { label: "Lire le retour", url: p.url },
    }),
    text: text([`${p.clientName} a rempli son retour de séance. ${p.url}`]),
  };
}

export function adminTestimonialEmail(p: { clientName: string; url: string }): Email {
  return {
    subject: `Nouvel avis à valider : ${p.clientName}`,
    html: layout({
      preheader: "Un avis attend votre validation.",
      title: "Un nouvel avis à valider",
      paragraphs: [`${esc(p.clientName)} a laissé un avis depuis son espace. Il ne sera publié sur le site qu'après votre validation.`],
      cta: { label: "Voir l'avis", url: p.url },
    }),
    text: text([`${p.clientName} a laissé un avis. ${p.url}`]),
  };
}

/* ======================= Mes exercices ======================= */

export function adminBlockedEmail(p: { clientName: string; dogName: string; exercise: string; body: string | null; url: string }): Email {
  return {
    subject: `Ça bloque : ${p.dogName}, ${p.exercise}`,
    html: layout({
      preheader: `${p.clientName} signale une difficulté sur « ${p.exercise} ».`,
      title: `${p.dogName} : un exercice bloque`,
      paragraphs: [
        `${esc(p.clientName)} signale une difficulté sur l'exercice <strong>${esc(p.exercise)}</strong>.`,
        p.body ? `« ${esc(p.body).slice(0, 600)} »` : "Pas de description, mais peut-être une photo ou une vidéo.",
      ],
      cta: { label: "Lire et répondre", url: p.url },
    }),
    text: text([`${p.clientName} signale une difficulté sur « ${p.exercise} » (${p.dogName}).`, p.body ?? "", p.url]),
  };
}

export type DigestLine = { dogName: string; clientName: string; moments: number; feelings: string; notes: number; url: string };
export function adminDigestEmail(p: {
  date: string;
  lines: DigestLine[];
  blocked: number;
  levelRequests: number;
  videos: number;
  inactive: string[];
  /** Fil « À traiter » : demandes des clients (corrections, suites, réévaluations…) et demandes de contact du site. */
  requests?: number;
  contacts?: number;
  url: string;
}): Email {
  const rows = p.lines
    .map(
      (l) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #e8e4d4;font-size:15px;color:#1c2018;"><a href="${esc(l.url)}" style="color:#1c2018;font-weight:700;text-decoration:none;">${esc(l.dogName)}</a> <span style="color:#7a7f6b;">(${esc(l.clientName)})</span></td>
         <td style="padding:8px 0;border-bottom:1px solid #e8e4d4;font-size:14px;color:#4a4f3f;text-align:right;">${l.moments} moment${l.moments > 1 ? "s" : ""}${l.feelings ? ` · ${esc(l.feelings)}` : ""}${l.notes ? ` · ${l.notes} note${l.notes > 1 ? "s" : ""}` : ""}</td></tr>`,
    )
    .join("");
  const todo = [
    p.blocked ? `${p.blocked} blocage${p.blocked > 1 ? "s" : ""} signalé${p.blocked > 1 ? "s" : ""}` : null,
    p.levelRequests ? `${p.levelRequests} demande${p.levelRequests > 1 ? "s" : ""} de passage de niveau` : null,
    p.videos ? `${p.videos} nouvelle${p.videos > 1 ? "s" : ""} vidéo${p.videos > 1 ? "s" : ""}` : null,
    p.requests ? `${p.requests} demande${p.requests > 1 ? "s" : ""} de clients à traiter` : null,
    p.contacts ? `${p.contacts} nouvelle${p.contacts > 1 ? "s" : ""} demande${p.contacts > 1 ? "s" : ""} de contact` : null,
  ].filter(Boolean) as string[];
  const html = layout({
    preheader: `Les entraînements de vos duos ces dernières 24 heures.`,
    title: `Le récapitulatif du ${fmtLong(p.date + "T12:00:00Z")}`,
    paragraphs: [
      p.lines.length ? `Vos duos se sont entraînés ces dernières 24 heures :` : `Pas d'entraînement noté ces dernières 24 heures.`,
      p.lines.length ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0">${rows}</table>` : "",
      todo.length ? `À regarder : ${todo.join(", ")}.` : "Rien d'urgent à traiter.",
      p.inactive.length ? `Sans entraînement depuis 7 jours (hors pause) : ${p.inactive.map(esc).join(", ")}. Peut-être un petit message ?` : "",
    ].filter(Boolean),
    cta: { label: "Ouvrir le tableau de bord", url: p.url },
    footnote: "Ce récapitulatif quotidien se règle dans Réglages > Mes exercices.",
  });
  return {
    subject: `Récapitulatif NOVA LIEN : ${p.lines.length} duo${p.lines.length > 1 ? "s" : ""} actif${p.lines.length > 1 ? "s" : ""}`,
    html,
    text: text([
      ...p.lines.map((l) => `${l.dogName} (${l.clientName}) : ${l.moments} moment(s)`),
      todo.join(", "),
      p.inactive.length ? `Sans entraînement depuis 7 jours : ${p.inactive.join(", ")}` : "",
      p.url,
    ]),
  };
}

export function trainingReminderEmail(p: { firstName: string; dogName: string; remaining: string[]; url: string }): Email {
  return {
    subject: `Un petit moment avec ${p.dogName} ?`,
    html: layout({
      preheader: `Vos exercices du jour avec ${p.dogName}.`,
      title: `Votre programme avec ${p.dogName}`,
      paragraphs: [
        `Bonjour ${esc(p.firstName)},`,
        `Quelques minutes suffisent. Au programme aujourd'hui : ${p.remaining.map((r) => `<strong>${esc(r)}</strong>`).join(", ")}.`,
        `Et si ce n'est pas le bon jour, ce n'est pas grave : on reprend quand vous voulez.`,
      ],
      cta: { label: "Ouvrir Mes exercices", url: p.url },
      footnote: "Vous avez choisi ce rappel dans « Mon compte ». Vous pouvez le modifier ou le couper à tout moment.",
    }),
    text: text([`Bonjour ${p.firstName},`, `Au programme avec ${p.dogName} : ${p.remaining.join(", ")}.`, p.url]),
  };
}

/* ======================= Retouches : demandes du client ======================= */

export function adminCancellationEmail(p: { clientName: string; dogName: string; startsAt: string; message: string | null; availability: string | null; url: string }): Email {
  return {
    subject: `Demande d'annulation : ${p.dogName}, ${fmtLong(p.startsAt)}`,
    html: layout({
      preheader: `${p.clientName} ne pourra pas venir le ${fmtLong(p.startsAt)}.`,
      title: `${p.dogName} : rendez-vous à reporter`,
      paragraphs: [
        `${esc(p.clientName)} indique ne pas pouvoir venir le <strong>${fmtLong(p.startsAt)} à ${fmtHour(p.startsAt)}</strong>.`,
        p.message ? `« ${esc(p.message).slice(0, 600)} »` : "",
        p.availability ? `Disponibilités proposées : ${esc(p.availability)}` : "",
      ].filter(Boolean),
      cta: { label: "Reporter ou annuler", url: p.url },
    }),
    text: text([`${p.clientName} ne pourra pas venir le ${fmtLong(p.startsAt)}.`, p.message ?? "", p.availability ?? "", p.url]),
  };
}

export function clientEventEmail(p: { firstName: string; title: string; body: string | null; cta: string; url: string }): Email {
  return {
    subject: p.title,
    html: layout({ preheader: p.body ?? p.title, title: p.title, paragraphs: [`Bonjour ${esc(p.firstName)},`, ...(p.body ? [esc(p.body)] : [])], cta: { label: p.cta, url: p.url } }),
    text: text([`Bonjour ${p.firstName},`, p.body ?? "", p.url]),
  };
}
