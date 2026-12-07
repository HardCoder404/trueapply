import { siteConfig } from "@/lib/constants";

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? siteConfig.url;

function escape(text: string) {
  return text.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );
}

// Escapes a line and turns **words** into bold, the only markup emails use.
function rich(text: string) {
  return escape(text).replace(/\*\*(.+?)\*\*/g, '<b style="color:#0d0d14">$1</b>');
}

const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/g, "$1");
const firstName = (name: string) => name.split(" ")[0];

const font =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif";
const ink = "#0d0d14";
const muted = "#77778b";
const body = "#3d3d4e";
const line = "#ececf3";
const violet = "#6c5ce7";
const gradient = "linear-gradient(100deg,#4f7cff 0%,#8a6cf6 55%,#b06bf7 100%)";

// Who the email is about: the company for a job seeker, the candidate for a
// hiring team. A logo is used when there is one; otherwise the first letter.
type Subject = {
  name: string;
  detail?: string | null;
  verified?: boolean;
  logoPath?: string | null;
};

type Spotlight = {
  preheader: string;
  tag: string;
  subject: Subject;
  headline: string;
  greeting: string;
  lead: string;
  move?: { from: string; to: string; tone?: "good" | "stop" };
  stats?: Array<[label: string, value: string]>;
  note?: { label: string; text: string; by?: { name: string; title?: string | null } };
  next: string[];
  deadline?: { label: string; value: string };
  cta: { label: string; path: string };
  secondary?: { label: string; path: string };
  why: string;
  settingsPath: string;
};

const letterColors = ["#4f7cff", "#6c5ce7", "#1b9a55", "#e0567c", "#e08a1e", "#1d9bf0"];

function letterColor(name: string) {
  let sum = 0;
  for (const char of name) sum += char.charCodeAt(0);
  return letterColors[sum % letterColors.length];
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function mark(subject: Subject) {
  if (subject.logoPath)
    return `<img src="${siteUrl()}${subject.logoPath}" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border-radius:14px;border:1px solid ${line}" />`;
  return `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="44" height="44" align="center" valign="middle" style="width:44px;height:44px;border-radius:14px;background:${letterColor(subject.name)};color:#ffffff;font:800 20px/44px ${font}">${escape(subject.name.charAt(0).toUpperCase())}</td></tr></table>`;
}

const tick = `<span style="display:inline-block;width:16px;height:16px;border-radius:8px;background:#1d9bf0;color:#ffffff;font:900 10px/16px ${font};text-align:center;vertical-align:-2px;margin-left:5px">&#10003;</span>`;

function card(inner: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:24px;border:1px solid #e9e9f1"><tr><td style="padding:24px 22px">${inner}</td></tr></table>`;
}

function spotlight(email: Spotlight) {
  const url = (path: string) => `${siteUrl()}${path}`;
  const parts: string[] = [];

  parts.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td valign="middle" width="52">${mark(email.subject)}</td>
    <td valign="middle" style="font:700 15px/1.25 ${font};color:${ink}">${escape(email.subject.name)}${email.subject.verified ? tick : ""}${
      email.subject.detail
        ? `<div style="font:400 13px/1.4 ${font};color:${muted};margin-top:3px">${escape(email.subject.detail)}</div>`
        : ""
    }</td></tr></table>`);

  parts.push(
    `<h1 style="margin:22px 0 10px;font:800 26px/1.2 ${font};letter-spacing:-0.02em;color:${ink}">${escape(email.headline)}</h1>`,
    `<p style="margin:0 0 6px;font:15px/1.6 ${font};color:${body}">${escape(email.greeting)}</p>`,
    `<p style="margin:0 0 18px;font:15px/1.6 ${font};color:${body}">${rich(email.lead)}</p>`,
  );

  if (email.move) {
    const stop = email.move.tone === "stop";
    parts.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7fb;border-radius:16px"><tr><td style="padding:12px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="45%" align="center" style="background:#ffffff;border:1px solid ${line};border-radius:10px;padding:9px 6px;font:600 13px/1.2 ${font};color:${muted}">${escape(email.move.from)}</td>
        <td width="10%" align="center" style="font:700 16px/1 ${font};color:#b0b0c0">&rarr;</td>
        <td width="45%" align="center" style="background:${stop ? "#fdecec" : violet};${stop ? "" : `background-image:${gradient};`}border-radius:10px;padding:10px 6px;font:700 13px/1.2 ${font};color:${stop ? "#c4363b" : "#ffffff"}">${escape(email.move.to)}</td>
      </tr></table></td></tr></table>`);
  }

  if (email.stats?.length) {
    const width = Math.floor(100 / email.stats.length);
    parts.push(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border-collapse:separate;border-spacing:0"><tr>${email.stats
        .map(
          ([label, value], index) =>
            `<td width="${width}%" align="center" style="border:1px solid ${line};border-radius:14px;padding:12px 6px;${index ? "border-left-width:1px;" : ""}"><div style="font:800 19px/1.1 ${font};color:${ink}">${escape(value)}</div><div style="font:11px/1.3 ${font};color:${muted};margin-top:5px">${escape(label)}</div></td>${index < email.stats!.length - 1 ? '<td width="8" style="width:8px;font-size:0">&nbsp;</td>' : ""}`,
        )
        .join("")}</tr></table>`,
    );
  }

  if (email.note) {
    const by = email.note.by;
    parts.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px">${
      by
        ? `<tr><td width="46" valign="middle"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="36" height="36" align="center" style="width:36px;height:36px;border-radius:18px;background:#efecff;color:#5a4ad9;font:700 13px/36px ${font}">${escape(initials(by.name))}</td></tr></table></td>
        <td valign="middle"><div style="font:700 14px/1.2 ${font};color:${ink}">${escape(by.name)}</div>${by.title ? `<div style="font:12px/1.3 ${font};color:${muted}">${escape(by.title)}</div>` : ""}</td></tr>`
        : ""
    }<tr>${by ? '<td width="46"></td>' : ""}<td style="padding-top:${by ? 10 : 0}px">
      <div style="background:#f3f1ff;border-radius:${by ? "4px" : "16px"} 16px 16px 16px;padding:12px 14px;font:14px/1.55 ${font};color:#2b2b3a"><b style="display:block;font-size:12px;color:#5a4ad9;margin-bottom:4px">${escape(email.note.label)}</b>${escape(email.note.text)}</div>
    </td></tr></table>`);
  }

  if (email.next.length) {
    parts.push(
      `<div style="margin:24px 0 12px;font:700 14px/1 ${font};color:${ink}">What happens next</div>`,
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${email.next
        .map(
          (step, index) =>
            `<tr><td width="36" valign="top" style="padding:${index ? 12 : 0}px 0 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="24" height="24" align="center" style="width:24px;height:24px;border-radius:12px;background:#efecff;color:${violet};font:700 12px/24px ${font}">${index + 1}</td></tr></table></td><td valign="top" style="padding:${index ? 14 : 2}px 0 0;font:14px/1.5 ${font};color:${body}">${rich(step)}</td></tr>`,
        )
        .join("")}</table>`,
    );
  }

  if (email.deadline) {
    parts.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;background:#fff8e6;border-radius:14px"><tr>
      <td style="padding:12px 14px;font:13px/1.3 ${font};color:#8a5a00">&#9203; ${escape(email.deadline.label)}</td>
      <td align="right" style="padding:12px 14px;font:700 13px/1.3 ${font};color:#8a5a00">${escape(email.deadline.value)}</td>
    </tr></table>`);
  }

  parts.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:${email.deadline ? 14 : 24}px"><tr>
    <td align="center" style="border-radius:16px;background:${violet};background-image:${gradient}"><a href="${url(email.cta.path)}" style="display:block;padding:16px 20px;font:700 15px/1 ${font};color:#ffffff;text-decoration:none;border-radius:16px">${escape(email.cta.label)}&nbsp;&nbsp;&rarr;</a></td>
  </tr></table>`);
  if (email.secondary)
    parts.push(
      `<p style="margin:14px 0 0;text-align:center"><a href="${url(email.secondary.path)}" style="font:600 14px/1 ${font};color:${violet};text-decoration:none">${escape(email.secondary.label)}</a></p>`,
    );

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><meta name="color-scheme" content="light" /><title>${escape(email.headline)}</title></head>
<body style="margin:0;padding:0;background:#f5f6fa;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(email.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f6fa"><tr><td align="center" style="padding:24px 12px 28px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td style="padding:0 6px 18px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="font:800 19px/1 ${font};letter-spacing:-0.025em;color:${ink}"><img src="${url("/brand/shield-96.png")}" width="24" height="24" alt="" style="display:inline-block;width:24px;height:24px;vertical-align:-5px;margin-right:7px;border:0" />${escape(siteConfig.name)}</td>
        <td align="right"><span style="display:inline-block;font:600 11px/1 ${font};letter-spacing:0.06em;text-transform:uppercase;color:${violet};background:#efecff;padding:6px 10px;border-radius:999px">${escape(email.tag)}</span></td>
      </tr></table>
    </td></tr>
    <tr><td>${card(parts.join("\n"))}</td></tr>
    <tr><td align="center" style="padding:26px 16px 0;font:12px/1.65 ${font};color:#8d8da3">
      <div style="font:800 15px/1 ${font};letter-spacing:-0.02em;color:#a3a3b8;margin-bottom:10px">.${escape(siteConfig.name)}</div>
      ${escape(siteConfig.tagline)}<br />${escape(email.why)}<br />
      <a href="${url(email.settingsPath)}" style="color:#8d8da3;text-decoration:underline">Email settings</a>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = [
    email.headline,
    "",
    email.greeting,
    plain(email.lead),
    email.move ? `\n${email.move.from} -> ${email.move.to}` : "",
    email.stats?.length ? email.stats.map(([k, v]) => `${k}: ${v}`).join("\n") : "",
    email.note
      ? `\n${email.note.label}${email.note.by ? ` (${email.note.by.name})` : ""}: "${email.note.text}"`
      : "",
    email.next.length
      ? `\nWhat happens next\n${email.next.map((s, i) => `${i + 1}. ${plain(s)}`).join("\n")}`
      : "",
    email.deadline ? `\n${email.deadline.label}: ${email.deadline.value}` : "",
    `\n${email.cta.label}: ${url(email.cta.path)}`,
    `\n--\n${siteConfig.tagline}\n${email.why}\nEmail settings: ${url(email.settingsPath)}`,
  ]
    .filter((part) => part !== "")
    .join("\n");

  return { html, text };
}

function formatDay(date: Date) {
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const dayMs = 86_400_000;

export const stageLabels = {
  applied: "Applied",
  reviewed: "Reviewed",
  shortlisted: "Shortlisted",
  interview: "Interview",
  offered: "Offer",
  hired: "Hired",
  rejected: "Not selected",
} as const;

type Stage = keyof typeof stageLabels;

export type EmailCompany = {
  name: string;
  verified: boolean;
  logoPath?: string | null;
};

export type EmailPerson = { name: string; title?: string | null };

function stageCopy(stage: Stage, company: string, jobTitle: string) {
  switch (stage) {
    case "rejected":
      return {
        subject: `${company} will not move forward with ${jobTitle}`,
        headline: "Not this time",
        lead: `${company} reviewed your application for **${jobTitle}** and decided not to continue. They had to give you a reason.`,
        next: [
          "Your verified skill scores stay on your portfolio for every other role.",
          "The jobs board lists open roles that test the same skills.",
          "Ask the coach what to work on before your next application.",
        ],
        cta: { label: "Find similar roles", path: "/jobs" },
      };
    case "hired":
      return {
        subject: `You're hired: ${jobTitle} at ${company}`,
        headline: "You're hired 🎉",
        lead: `${company} marked you as hired for **${jobTitle}**. Congratulations.`,
        next: [
          `${company} will share the joining details with you directly.`,
          "Your verified scores stay on your portfolio.",
          "Your other open applications are still on your applications page.",
        ],
        cta: { label: "Open your applications", path: "/seeker/applications" },
      };
    case "offered":
      return {
        subject: `${company} made you an offer for ${jobTitle}`,
        headline: "You have an offer 🎉",
        lead: `${company} moved your application for **${jobTitle}** to the Offer stage.`,
        next: [
          `${company} will send you the offer details directly.`,
          "Take the time you need, and ask them anything about it.",
          "Your application shows Hired once they mark it.",
        ],
        cta: { label: "Open your application", path: "/seeker/applications" },
      };
    case "interview":
      return {
        subject: `You're through to the interview at ${company}`,
        headline: "You're through to the interview 🎉",
        lead: `Good news. ${company} moved your application for **${jobTitle}** forward.`,
        next: [
          `Expect ${company} to reach out to set a time for the interview.`,
          "Have another look at your challenge code: they may ask about it.",
          "If they ask for a live round, it appears on your applications page.",
        ],
        cta: { label: "Open your application", path: "/seeker/applications" },
      };
    case "shortlisted":
      return {
        subject: `${company} shortlisted you for ${jobTitle}`,
        headline: "You made the shortlist",
        lead: `${company} shortlisted your application for **${jobTitle}**.`,
        next: [
          "You are on the list the team picks its interviews from.",
          "They may invite you to interview or ask for a short live round.",
          "Every move they make shows on your applications page.",
        ],
        cta: { label: "Open your application", path: "/seeker/applications" },
      };
    default:
      return {
        subject: `${company} moved you to ${stageLabels[stage]} for ${jobTitle}`,
        headline: `Your application was ${stage === "reviewed" ? "reviewed" : "updated"}`,
        lead: `${company} looked at your application for **${jobTitle}** and moved it to ${stageLabels[stage]}.`,
        next: [
          "The team has seen your verified scores and your challenge work.",
          "The next step is theirs: a shortlist, an interview or a reason.",
          "Every move they make shows on your applications page.",
        ],
        cta: { label: "Open your application", path: "/seeker/applications" },
      };
  }
}

export function stageChangedEmail(input: {
  seekerName: string;
  jobTitle: string;
  company: EmailCompany;
  from: Stage;
  stage: Stage;
  reason: string | null;
  by?: EmailPerson | null;
  skillScore?: number | null;
  appliedAt?: Date | null;
  jobDetail?: string | null;
}) {
  const copy = stageCopy(input.stage, input.company.name, input.jobTitle);
  const stats: Array<[string, string]> = [];
  if (input.skillScore != null)
    stats.push(["Your verified score", String(input.skillScore)]);
  if (input.appliedAt)
    stats.push([
      "Days since you applied",
      String(Math.max(0, Math.floor((Date.now() - input.appliedAt.getTime()) / dayMs))),
    ]);
  return {
    subject: copy.subject,
    ...spotlight({
      preheader: `${input.jobTitle} · ${stageLabels[input.from]} → ${stageLabels[input.stage]}`,
      tag: "Application update",
      subject: {
        name: input.company.name,
        verified: input.company.verified,
        logoPath: input.company.logoPath,
        detail: input.jobDetail
          ? `${input.jobTitle} · ${input.jobDetail}`
          : input.jobTitle,
      },
      headline: copy.headline,
      greeting: `Hi ${firstName(input.seekerName)},`,
      lead: copy.lead,
      move: {
        from: stageLabels[input.from],
        to: stageLabels[input.stage],
        tone: input.stage === "rejected" ? "stop" : "good",
      },
      stats,
      note: input.reason
        ? {
            label: input.stage === "rejected" ? "Their reason" : "Why they moved you",
            text: input.reason,
            by: input.by ?? undefined,
          }
        : undefined,
      next: copy.next,
      cta: copy.cta,
      secondary:
        input.stage === "rejected"
          ? { label: "Open your applications", path: "/seeker/applications" }
          : { label: "Browse more roles", path: "/jobs" },
      why: "You get this because you applied to a role on TrueApply.",
      settingsPath: "/seeker/settings",
    }),
  };
}

export function liveRoundEmail(input: {
  seekerName: string;
  jobTitle: string;
  company: EmailCompany;
  minutes: number;
  challengeId: string;
  by?: EmailPerson | null;
}) {
  return {
    subject: `${input.company.name} asked for a live round for ${input.jobTitle}`,
    ...spotlight({
      preheader: `One ${input.minutes}-minute task, taken in one sitting`,
      tag: "Live round",
      subject: {
        name: input.company.name,
        verified: input.company.verified,
        logoPath: input.company.logoPath,
        detail: input.jobTitle,
      },
      headline: "One more short task",
      greeting: `Hi ${firstName(input.seekerName)},`,
      lead: `${input.company.name} would like you to take a live round for **${input.jobTitle}**: a task written just for this round, new to you.`,
      stats: [
        ["Time", `${input.minutes} min`],
        ["Sittings", "One"],
        ["Seen by", "This company"],
      ],
      note: input.by
        ? {
            label: "Requested by",
            text: `${input.by.name} asked for this round after reviewing your application.`,
          }
        : undefined,
      next: [
        "Start it when you are ready, often while you are on a call with them.",
        "Afterwards you explain your code in a few lines, as with every challenge.",
        "The result sits beside this application only. Your portfolio does not change.",
      ],
      cta: { label: "Start the live round", path: `/challenges/${input.challengeId}` },
      secondary: { label: "Open your applications", path: "/seeker/applications" },
      why: "You get this because a company asked for a live round on your application.",
      settingsPath: "/seeker/settings",
    }),
  };
}

export function newApplicantEmail(input: {
  recruiterName: string;
  seekerName: string;
  jobTitle: string;
  jobId: string;
  skillScore: number | null;
  note?: string | null;
  appliedAt?: Date;
}) {
  const appliedAt = input.appliedAt ?? new Date();
  const replyBy = formatDay(new Date(appliedAt.getTime() + 7 * dayMs));
  return {
    subject: `${input.seekerName} applied to ${input.jobTitle}${input.skillScore != null ? ` · score ${input.skillScore}` : ""}`,
    ...spotlight({
      preheader: `Reply by ${replyBy} to keep your seven-day promise`,
      tag: "New applicant",
      subject: { name: input.seekerName, detail: `Applied to ${input.jobTitle}` },
      headline: `${input.seekerName} applied`,
      greeting: `Hi ${firstName(input.recruiterName)},`,
      lead: `A new candidate applied to **${input.jobTitle}**${input.skillScore != null ? " with a verified skill score, so you can judge the work, not the keywords" : ""}.`,
      stats: [
        ["Verified score", input.skillScore != null ? String(input.skillScore) : "—"],
        ["Applied", "Today"],
        ["Days to reply", "7"],
      ],
      note: input.note
        ? {
            label: "Their note",
            text: input.note,
            by: { name: input.seekerName, title: "Applicant" },
          }
        : undefined,
      next: [
        "Open the application to see the code, the scores and the answers.",
        "Move them to a stage, with a one-line reason they will read.",
        "A reply within seven days keeps your company off the slow-responder list.",
      ],
      deadline: { label: "Reply by", value: replyBy },
      cta: {
        label: `Review ${firstName(input.seekerName)}`,
        path: `/recruiter/jobs/${input.jobId}/applicants`,
      },
      secondary: { label: "See the role", path: `/recruiter/jobs/${input.jobId}` },
      why: `You get this because you hire for ${input.jobTitle} on TrueApply.`,
      settingsPath: "/recruiter/settings",
    }),
  };
}

export function nudgeEmail(input: {
  recruiterName: string;
  jobTitle: string;
  jobId: string;
  waiting: number;
  oldestDays: number;
}) {
  const people = `${input.waiting} applicant${input.waiting === 1 ? " is" : "s are"}`;
  const left = Math.max(0, 7 - input.oldestDays);
  return {
    subject: `${people} waiting on ${input.jobTitle}`,
    ...spotlight({
      preheader: `The oldest applied ${input.oldestDays} days ago`,
      tag: "Reply reminder",
      subject: { name: input.jobTitle, detail: "Your open role" },
      headline: `${people} waiting`,
      greeting: `Hi ${firstName(input.recruiterName)},`,
      lead: `${input.waiting} application${input.waiting === 1 ? "" : "s"} for **${input.jobTitle}** ${input.waiting === 1 ? "has" : "have"} had no update for five days or more.`,
      stats: [
        ["Waiting", String(input.waiting)],
        ["Oldest", `${input.oldestDays} days`],
        ["Days left", String(left)],
      ],
      next: [
        "Open the applicants and give each one a stage.",
        "A rejection with a reason counts as a reply too.",
        "After seven days without one, every listing shows your company as a slow responder and the role's Reality Score drops.",
      ],
      deadline: {
        label: "Reply to the oldest",
        value: left === 0 ? "Today" : `Within ${left} day${left === 1 ? "" : "s"}`,
      },
      cta: {
        label: "Review applicants",
        path: `/recruiter/jobs/${input.jobId}/applicants`,
      },
      why: `You get this because you hire for ${input.jobTitle} on TrueApply.`,
      settingsPath: "/recruiter/settings",
    }),
  };
}

export function inviteEmail(input: {
  seekerName: string;
  company: EmailCompany;
  jobTitle: string;
  salary: string;
  message: string;
  matchScore?: number | null;
  by?: EmailPerson | null;
}) {
  return {
    subject: `${input.company.name} invited you to interview for ${input.jobTitle}`,
    ...spotlight({
      preheader: `${input.salary} · they found you in the talent pool`,
      tag: "Interview invitation",
      subject: {
        name: input.company.name,
        verified: input.company.verified,
        logoPath: input.company.logoPath,
        detail: input.jobTitle,
      },
      headline: "A company wants to talk to you",
      greeting: `Hi ${firstName(input.seekerName)},`,
      lead: `${input.company.name} found your verified skills in the talent pool and invited you to interview for **${input.jobTitle}**. You did not have to apply.`,
      move: { from: "Talent pool", to: "Invited" },
      stats: [
        ["Pay offered", input.salary.replace(/ a year$/, "")],
        ...(input.matchScore != null
          ? ([["Match", `${input.matchScore}%`]] as Array<[string, string]>)
          : []),
        ["Your name", "Hidden"],
      ],
      note: { label: "Their message", text: input.message, by: input.by ?? undefined },
      next: [
        "Accept and you go straight to the Interview stage, no challenge first.",
        "Decline in one click, with a reason if you want to give one.",
        "Your name and contact stay hidden until you accept.",
      ],
      cta: { label: "Accept or decline", path: "/seeker/invites" },
      why: "You get this because your profile is visible in the talent pool.",
      settingsPath: "/seeker/settings",
    }),
  };
}

export function inviteRespondedEmail(input: {
  recruiterName: string;
  seekerName: string;
  jobTitle: string;
  jobId: string;
  accepted: boolean;
  reason: string | null;
}) {
  // A candidate who declines stays anonymous.
  const who = input.accepted ? input.seekerName : "A candidate";
  return {
    subject: input.accepted
      ? `${input.seekerName} accepted your interview invitation for ${input.jobTitle}`
      : `A candidate declined your invitation for ${input.jobTitle}`,
    ...spotlight({
      preheader: input.accepted
        ? "They are now at the Interview stage"
        : "Their name stays hidden",
      tag: "Invitation reply",
      subject: { name: who, detail: `Invited to ${input.jobTitle}` },
      headline: input.accepted
        ? `${input.seekerName} said yes`
        : "Your invitation was declined",
      greeting: `Hi ${firstName(input.recruiterName)},`,
      lead: input.accepted
        ? `${input.seekerName} accepted your invitation for **${input.jobTitle}**. Their name and contact are now visible to your team.`
        : `The candidate you invited for **${input.jobTitle}** declined.`,
      move: input.accepted
        ? { from: "Invited", to: "Interview" }
        : { from: "Invited", to: "Declined", tone: "stop" },
      note:
        !input.accepted && input.reason
          ? { label: "Their reason", text: input.reason }
          : undefined,
      next: input.accepted
        ? [
            "Reach out to set a time for the interview.",
            "Their challenge work and scores are on the application.",
            "Ask for a live round if you want one more reading.",
          ]
        : [
            "The talent pool ranks other candidates for this role by verified skill.",
            "A clear salary range and message help the next invitation land.",
          ],
      cta: input.accepted
        ? {
            label: "Open the pipeline",
            path: `/recruiter/jobs/${input.jobId}/applicants`,
          }
        : { label: "Browse more talent", path: "/recruiter/talent" },
      why: `You get this because you invited a candidate to ${input.jobTitle}.`,
      settingsPath: "/recruiter/settings",
    }),
  };
}
