import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import s from "./ui.module.css";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

/* -------------------------------------------------------------------------- */
type CardTone = "white" | "cream" | "sage" | "mist" | "lock";
const toneClass: Record<CardTone, string | undefined> = {
  white: undefined,
  cream: s.cardCream,
  sage: s.cardSage,
  mist: s.cardMist,
  lock: s.cardLock,
};

export function Card({
  tone = "white",
  href,
  pad = "md",
  className,
  style,
  children,
  ...rest
}: {
  tone?: CardTone;
  href?: string;
  pad?: "sm" | "md" | "lg";
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, "style" | "className">) {
  const cls = cx(s.card, toneClass[tone], pad === "lg" && s.padLg, pad === "sm" && s.padSm, href && s.cardLink, className);
  if (href) {
    return (
      <Link href={href} className={cls} style={style} {...(rest as Record<string, unknown>)}>
        {children}
      </Link>
    );
  }
  return (
    <section className={cls} style={style} {...rest}>
      {children}
    </section>
  );
}

export function IconBubble({ icon: Icon, size = 40, tone }: { icon: LucideIcon; size?: number; tone?: "cream" | "white" }) {
  return (
    <span
      className={s.iconBubble}
      style={{
        width: size,
        height: size,
        background: tone === "cream" ? "var(--nl-cream)" : tone === "white" ? "var(--nl-surface)" : undefined,
      }}
      aria-hidden="true"
    >
      <Icon size={Math.round(size * 0.5)} strokeWidth={1.5} />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
const btnClass: Record<BtnVariant, string> = {
  primary: s.btnPrimary,
  secondary: s.btnSecondary,
  ghost: s.btnGhost,
  danger: s.btnDanger,
};

export function buttonClass(variant: BtnVariant = "primary", size: "md" | "sm" = "md", block = false) {
  return cx(s.btn, btnClass[variant], size === "sm" && s.btnSm, block && s.btnBlock);
}

export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "md" | "sm"; block?: boolean }) {
  return <button className={cx(buttonClass(variant, size, block), className)} {...props} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  block,
  className,
  children,
  ...rest
}: {
  href: string;
  variant?: BtnVariant;
  size?: "md" | "sm";
  block?: boolean;
  className?: string;
  children: React.ReactNode;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const external = /^https?:|^mailto:|^tel:/.test(href) || rest.download !== undefined;
  const cls = cx(buttonClass(variant, size, block), className);
  if (external) {
    return (
      <a href={href} className={cls} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {children}
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
export type BadgeTone = "sage" | "cream" | "neutral" | "warm" | "success" | "danger" | "lock";
const badgeClass: Record<BadgeTone, string> = {
  sage: s.badgeSage,
  cream: s.badgeCream,
  neutral: s.badgeNeutral,
  warm: s.badgeWarm,
  success: s.badgeSuccess,
  danger: s.badgeDanger,
  lock: s.badgeLock,
};
export function Badge({ tone = "sage", dot, children }: { tone?: BadgeTone; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className={cx(s.badge, badgeClass[tone])}>
      {dot && <span className={s.badgeDot} />}
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
export function Collapsible({
  title,
  hint,
  icon,
  defaultOpen,
  right,
  children,
  id,
}: {
  title: React.ReactNode;
  hint?: React.ReactNode;
  icon?: LucideIcon;
  defaultOpen?: boolean;
  right?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <details className={s.section} open={defaultOpen} id={id}>
      <summary className={s.sectionSummary}>
        {icon && <IconBubble icon={icon} size={36} />}
        <span className={s.sectionTitle}>
          {title}
          {hint && <span className={s.sectionHint}>{hint}</span>}
        </span>
        {right}
        <ChevronDown size={20} strokeWidth={1.5} className={s.chevron} aria-hidden="true" />
      </summary>
      <div className={s.sectionBody}>{children}</div>
    </details>
  );
}

/* -------------------------------------------------------------------------- */
export function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={s.empty}>
      <div className={s.emptyArt} aria-hidden="true">
        <Icon size={32} strokeWidth={1.25} />
      </div>
      <p className={s.emptyTitle}>{title}</p>
      {text && <p className={s.emptyText}>{text}</p>}
      {action && <div className={s.emptyAction}>{action}</div>}
    </div>
  );
}

export function Skeleton({ h = 16, w = "100%", r, style }: { h?: number; w?: number | string; r?: number; style?: React.CSSProperties }) {
  return <div className={s.skeleton} style={{ height: h, width: w, borderRadius: r, ...style }} aria-hidden="true" />;
}

export function Gauge({ value, onCream, label }: { value: number; onCream?: boolean; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      className={cx(s.gauge, onCream && s.gaugeOnCream)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div className={s.gaugeFill} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  lead,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className={s.pageHeader}>
      <div>
        {eyebrow && <p className={s.pageEyebrow}>{eyebrow}</p>}
        <h1 className={s.pageTitle}>{title}</h1>
        {lead && <p className={s.pageLead}>{lead}</p>}
      </div>
      {actions && <div className={s.row}>{actions}</div>}
    </header>
  );
}

export function Notice({
  tone = "info",
  icon: Icon,
  children,
}: {
  tone?: "info" | "warn" | "lock";
  icon?: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div className={cx(s.notice, tone === "warn" && s.noticeWarn, tone === "lock" && s.noticeLock)}>
      {Icon && <Icon size={18} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <span className={s.label}>{children}</span>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <p className={s.muted} style={style}>
      {children}
    </p>
  );
}

export const ui = s;
