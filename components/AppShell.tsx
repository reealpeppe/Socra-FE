"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart2,
  Bell,
  ClipboardCheck,
  Compass,
  GraduationCap,
  Home,
  LogIn,
  LogOut,
  Route,
  Search,
  Settings,
  Star,
  Target,
  UserRound,
  WalletCards,
  X
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Brand } from "@/components/Brand";
import { UserAvatar } from "@/components/Ui";
import { authPost, ClientApiError, clientGet, clientPost, cachedClientValue } from "@/lib/api";
import { parseApiDate } from "@/lib/date";
import type { MatchRequestItem, NotificationItem, UserMe } from "@/lib/types";
import proposalStyles from "./ProposalBanner.module.css";
import { EmailVerificationNotice } from "@/components/EmailVerificationNotice";
import { InvitationFlowShell } from "@/components/InvitationFlowShell";
import { safeInvitationReturn } from "@/lib/invitations";

type NavItem = {
  id: string;
  href: string;
  label: string;
  icon: LucideIcon;
};

type AppShellContentProps = {
  children: React.ReactNode;
  currentTab: string | null;
  primaryAction?: {
    href: string;
    label: string;
  };
};

type SessionState = "loading" | "authenticated" | "unauthenticated" | "error";

function dismissedProposalsKey(userId: string): string {
  return `socra:dismissed-proposals:${userId}`;
}

function readDismissedProposals(userId: string): string[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(dismissedProposalsKey(userId)) || "[]");
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string").slice(-100) : [];
  } catch {
    return [];
  }
}

function clearDismissedProposals(userId: string | null): void {
  if (!userId) return;
  try { sessionStorage.removeItem(dismissedProposalsKey(userId)); } catch { /* Storage may be disabled. */ }
}

function buildNavGroups(userId?: string, isCoach?: boolean): Array<{ label: string; items: NavItem[] }> {
  return [
    {
      label: "Mentor",
      items: [
        { id: "mentor-profile", href: userId ? `/profiles/${userId}` : "/dashboard", label: isCoach ? "Profilo mentor" : "Stato mentor", icon: Star },
        { id: "mentor-paths", href: "/paths?tab=mentor", label: "Percorsi da mentor", icon: Route },
        { id: "experience", href: "/competenze", label: "La mia esperienza", icon: BarChart2 },
      ]
    },
    {
      label: "Apprendista",
      items: [
        { id: "mentee-paths", href: "/paths?tab=mentee", label: "Percorsi da apprendista", icon: GraduationCap },
        { id: "goals", href: "/goal", label: "Modifica obiettivi", icon: Target },
        { id: "matching", href: "/matching", label: "Matching", icon: Search },
      ]
    },
    {
      label: "Generale",
      items: [
        { id: "requests", href: "/requests", label: "Richieste", icon: ClipboardCheck },
        { id: "wallet", href: "/wallet", label: "Crediti", icon: WalletCards },
        { id: "settings", href: "/settings", label: "Impostazioni", icon: Settings },
      ]
    }
  ];
}

const mobileNav = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/matching", label: "Match", icon: Search },
  { href: "/requests", label: "Richieste", icon: ClipboardCheck },
  { href: "/paths", label: "Percorsi", icon: Route },
  { href: "/wallet", label: "Crediti", icon: WalletCards }
];

type AppShellProps = {
  children: React.ReactNode;
  primaryAction?: {
    href: string;
    label: string;
  };
};

function SearchAwareAppShell({ children, primaryAction }: AppShellProps) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const next = safeInvitationReturn(searchParams.get("next"));
  const focused = (pathname === "/inviti" && searchParams.get("elenco") !== "1") || /^\/inviti\/[a-f0-9-]+$/i.test(pathname)
    || (["/onboarding", "/competenze"].includes(pathname) && next);
  if (focused) return <InvitationFlowShell returnTo={next || pathname}>{children}</InvitationFlowShell>;
  return (
    <AppShellContent currentTab={searchParams.get("tab")} primaryAction={primaryAction}>
      {children}
    </AppShellContent>
  );
}

const ShellActionContext = createContext<((action: AppShellProps["primaryAction"]) => void) | null>(null);
const skipCommunityAction = () => {};

export function PersonalAppContent({ children }: { children: React.ReactNode }) {
  return <ShellActionContext.Provider value={skipCommunityAction}>{children}</ShellActionContext.Provider>;
}

export function PersistentAppShell({ children }: { children: React.ReactNode }) {
  const [action, setAction] = useState<AppShellProps["primaryAction"]>();
  return <ShellActionContext.Provider value={setAction}><ShellFrame primaryAction={action}>{children}</ShellFrame></ShellActionContext.Provider>;
}

export function AppShell({ children, primaryAction }: AppShellProps) {
  const setAction = useContext(ShellActionContext);
  const href = primaryAction?.href;
  const label = primaryAction?.label;
  useEffect(() => {
    if (!setAction) return;
    setAction(href && label ? { href, label } : undefined);
    return () => setAction(undefined);
  }, [setAction, href, label]);
  return setAction ? <>{children}</> : <ShellFrame primaryAction={primaryAction}>{children}</ShellFrame>;
}

function ShellFrame({ children, primaryAction }: AppShellProps) {
  return (
    <Suspense fallback={<AppShellContent currentTab={null} primaryAction={primaryAction}>{children}</AppShellContent>}>
      <SearchAwareAppShell primaryAction={primaryAction}>{children}</SearchAwareAppShell>
    </Suspense>
  );
}

function AppShellContent({ children, currentTab, primaryAction }: AppShellContentProps) {
  const pathname = usePathname();
  const isOnboarding = pathname === "/onboarding";
  const router = useRouter();
  const [user, setUser] = useState<UserMe | null>(() => cachedClientValue<UserMe>("/auth/me") ?? null);
  const [sessionState, setSessionState] = useState<SessionState>(() => cachedClientValue<UserMe>("/auth/me") ? "authenticated" : "loading");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeIncomingRequestIds, setActiveIncomingRequestIds] = useState<string[]>([]);
  const [notificationsError, setNotificationsError] = useState<string | null>(null);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dismissedProposalIds, setDismissedProposalIds] = useState<string[]>([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const notificationsWrapRef = useRef<HTMLDivElement>(null);
  const accountWrapRef = useRef<HTMLDivElement>(null);
  const notificationsButtonRef = useRef<HTMLButtonElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const notificationsDialogRef = useRef<HTMLDivElement>(null);
  const accountDialogRef = useRef<HTMLDivElement>(null);
  const notificationOwnerRef = useRef<string | null>(null);
  const canReadRequestsRef = useRef(false);
  const prelaunchBlockedRef = useRef(false);
  const notificationGenerationRef = useRef(0);
  const unreadCount = useMemo(() => notifications.filter((notification) => !notification.read_at).length, [notifications]);
  const incomingProposals = useMemo(() => notifications.filter((notification) =>
    !notification.read_at
    && ["mentor_proposal_received", "match_request_received"].includes(notification.type)
    && typeof notification.payload.request_id === "string"
    && activeIncomingRequestIds.includes(notification.payload.request_id)
  ), [notifications, activeIncomingRequestIds]);
  const visibleProposal = incomingProposals.find((notification) => !dismissedProposalIds.includes(notification.id));
  const navGroups = useMemo(() => buildNavGroups(user?.id, user?.is_coach), [user?.id, user?.is_coach]);
  const shortcut = primaryAction || { href: "/matching", label: "Trova mentor compatibili" };
  const ShortcutIcon = shortcut.href.startsWith("/paths") ? Route : Compass;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const isNavActive = (item: NavItem) => {
    if (item.id === "mentor-paths") return pathname === "/paths" && currentTab === "mentor";
    if (item.id === "mentee-paths") return pathname === "/paths" && currentTab !== "mentor";
    if (item.id === "settings") return pathname === "/settings";
    if (item.id === "mentor-profile" && user?.id) return pathname === `/profiles/${user.id}`;
    return isActive(item.href.split("?")[0]);
  };

  const refreshNotifications = useCallback(async () => {
    const owner = notificationOwnerRef.current;
    if (!owner || prelaunchBlockedRef.current) return;
    const generation = ++notificationGenerationRef.current;
    setNotificationsLoading(true);
    try {
      const [items, requests] = await Promise.all([
        clientGet<NotificationItem[]>("/notifications/me"),
        canReadRequestsRef.current ? clientGet<MatchRequestItem[]>("/matching/requests/me?role=all") : Promise.resolve([]),
      ]);
      if (owner !== notificationOwnerRef.current || generation !== notificationGenerationRef.current) return;
      const currentRequests = Array.isArray(requests) ? requests : [];
      setNotifications(Array.isArray(items) ? items : []);
      setActiveIncomingRequestIds(currentRequests.filter((request) =>
        request.status === "pending"
        && parseApiDate(request.expires_at).getTime() > Date.now()
        && (request.initiator_role === "mentor" ? request.mentee_id === owner : request.mentor_id === owner)
      ).map((request) => request.id));
      setNotificationsError(null);
      // Mounted request pages reuse this verified snapshot instead of polling again.
      if (canReadRequestsRef.current) window.dispatchEvent(new CustomEvent("socra:requests-updated", {
        detail: { userId: owner, requests: currentRequests },
      }));
    } catch {
      if (owner !== notificationOwnerRef.current || generation !== notificationGenerationRef.current) return;
      setActiveIncomingRequestIds([]);
      setNotificationsError("Notifiche non aggiornate. Riprova.");
    } finally {
      if (owner === notificationOwnerRef.current && generation === notificationGenerationRef.current)
        setNotificationsLoading(false);
    }
  }, []);

  useEffect(() => () => {
    notificationOwnerRef.current = null;
    notificationGenerationRef.current += 1;
  }, []);

  useEffect(() => {
    let active = true;
    let generation = 0;
    function refreshSession() {
      const requestGeneration = ++generation;
      clientGet<UserMe>("/auth/me")
      .then((currentUser) => {
        if (!active || requestGeneration !== generation) return;
        if (notificationOwnerRef.current !== currentUser.id) {
          clearDismissedProposals(notificationOwnerRef.current);
          notificationOwnerRef.current = currentUser.id;
          notificationGenerationRef.current += 1;
          setNotifications([]);
          setActiveIncomingRequestIds([]);
          setNotificationsError(null);
          setDismissedProposalIds(readDismissedProposals(currentUser.id));
        }
        setUser(currentUser);
        prelaunchBlockedRef.current = currentUser.prelaunch_blocked === true;
        canReadRequestsRef.current = currentUser.email_verified || !currentUser.email_verification_required;
        setSessionState("authenticated");
        if (!isOnboarding) void refreshNotifications();
      })
      .catch((error: unknown) => {
        if (!active || requestGeneration !== generation) return;
        if (error instanceof ClientApiError && error.status === 401) {
          clearDismissedProposals(notificationOwnerRef.current);
          notificationOwnerRef.current = null;
          notificationGenerationRef.current += 1;
          setNotifications([]);
          setActiveIncomingRequestIds([]);
          setDismissedProposalIds([]);
          setUser(null);
          setSessionState("unauthenticated");
        } else {
          setSessionState((current) => current === "authenticated" ? current : "error");
        }
      });
    }
    refreshSession();
    window.addEventListener("socra:session-refresh", refreshSession);
    return () => {
      active = false;
      window.removeEventListener("socra:session-refresh", refreshSession);
    };
  }, [refreshNotifications, isOnboarding]);

  useEffect(() => {
    if (isOnboarding) return;
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshNotifications();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("socra:proposals-refresh", refreshNotifications);
    const interval = window.setInterval(refreshWhenVisible, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("socra:proposals-refresh", refreshNotifications);
      window.clearInterval(interval);
    };
  }, [isOnboarding, refreshNotifications]);

  useEffect(() => {
    // The frame persists while pages change, but transient menus should not.
    queueMicrotask(() => { setNotificationsOpen(false); setAccountOpen(false); });
  }, [pathname]);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (!notificationsWrapRef.current?.contains(target)) setNotificationsOpen(false);
      if (!accountWrapRef.current?.contains(target)) setAccountOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (notificationsOpen) {
        setNotificationsOpen(false);
        notificationsButtonRef.current?.focus();
      }
      if (accountOpen) {
        setAccountOpen(false);
        accountButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountOpen, notificationsOpen]);

  useEffect(() => {
    const dialog = notificationsOpen
      ? notificationsDialogRef.current
      : accountOpen
        ? accountDialogRef.current
        : null;
    if (!dialog) return;

    const animationFrame = window.requestAnimationFrame(() => {
      const firstControl = dialog.querySelector<HTMLElement>(
        "a[href], button:not(:disabled), [tabindex]:not([tabindex='-1'])"
      );
      (firstControl || dialog).focus();
    });

    return () => window.cancelAnimationFrame(animationFrame);
  }, [accountOpen, notificationsOpen]);

  async function markNotificationRead(notification: NotificationItem) {
    if (!notification.read_at) {
      try {
        await clientPost(`/notifications/${notification.id}/read`);
        setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, read_at: new Date().toISOString() } : item));
        setNotificationsError(null);
      } catch {
        setNotificationsError("Non siamo riusciti a segnare la notifica come letta.");
      }
    }
    const link = notification.payload.link;
    if (typeof link === "string") {
      setNotificationsOpen(false);
      router.push(link);
    }
  }

  async function markAllRead() {
    try {
      await clientPost("/notifications/read-all");
      const now = new Date().toISOString();
      setNotifications((current) => current.map((notification) => ({ ...notification, read_at: notification.read_at || now })));
      setNotificationsError(null);
    } catch {
      setNotificationsError("Non siamo riusciti a segnare le notifiche come lette.");
    }
  }

  async function logout() {
    setLogoutError(null);
    setLogoutLoading(true);
    try {
      await authPost("logout");
      clearDismissedProposals(notificationOwnerRef.current);
      notificationOwnerRef.current = null;
      notificationGenerationRef.current += 1;
      setNotifications([]);
      setActiveIncomingRequestIds([]);
      setDismissedProposalIds([]);
      setUser(null);
      setSessionState("unauthenticated");
      setAccountOpen(false);
      router.push("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(
        error instanceof ClientApiError
          ? error.message
          : "Non siamo riusciti a terminare la sessione. Riprova."
      );
      setAccountOpen(true);
    } finally {
      setLogoutLoading(false);
    }
  }

  const accountLinks: NavItem[] = [
    {
      id: "account-profile",
      href: user ? `/profiles/${user.id}` : "/settings",
      label: "Il tuo profilo",
      icon: UserRound
    },
    {
      id: "account-settings",
      href: "/settings",
      label: "Impostazioni",
      icon: Settings
    },
    {
      id: "account-levels",
      href: "/competenze",
      label: "La mia esperienza",
      icon: BarChart2
    },
    {
      id: "account-mentor-paths",
      href: "/paths?tab=mentor",
      label: "Percorsi da mentor",
      icon: Route
    },
    {
      id: "account-mentees",
      href: user?.is_coach ? "/matching/mentees" : "/settings",
      label: user?.is_coach
        ? "Trova apprendisti"
        : "Disponibilità mentor",
      icon: GraduationCap
    }
  ];

  const hasAuthenticatedUser = sessionState === "authenticated" && user !== null;
  const accountName = hasAuthenticatedUser
    ? user.nickname || "Utente Socra"
    : null;
  const currentHref = pathname === "/paths" && currentTab
    ? `${pathname}?tab=${encodeURIComponent(currentTab)}`
    : pathname;
  const loginHref = `/login?next=${encodeURIComponent(currentHref)}`;
  const sessionCopy = sessionState === "unauthenticated"
    ? {
        title: "Sessione scaduta",
        body: "Accedi per continuare a usare Socra."
      }
    : {
        title: "Profilo non disponibile",
        body: "Non riusciamo a verificare la sessione. Riprova."
      };
  const accountButtonLabel = hasAuthenticatedUser
    ? `Apri il menu account di ${accountName}`
    : sessionState === "loading"
      ? "Caricamento del profilo"
      : "Apri le opzioni di accesso";
  const notificationLabel = unreadCount === 0
    ? "Notifiche: nessuna non letta"
    : `Notifiche: ${unreadCount} ${unreadCount === 1 ? "non letta" : "non lette"}`;

  function dismissIncomingProposals() {
    const next = Array.from(new Set([...dismissedProposalIds, ...incomingProposals.map((item) => item.id)])).slice(-100);
    const owner = notificationOwnerRef.current;
    if (owner) {
      try { sessionStorage.setItem(dismissedProposalsKey(owner), JSON.stringify(next)); } catch { /* Storage may be disabled. */ }
    }
    setDismissedProposalIds(next);
  }

  if (isOnboarding) return <div className="onboarding-shell">
    <a className="skip-link" href="#main-content">Vai al contenuto principale</a>
    <header className="onboarding-header">
      <Link prefetch={true} href="/" aria-label="Socra, vai alla home"><Brand variant="dark" /></Link>
      <div className="cluster"><Link prefetch={true} href="/settings" className="button secondary">Account</Link><button className="button secondary" onClick={logout} disabled={logoutLoading}>{logoutLoading ? "Uscita…" : "Esci"}</button></div>
    </header>
    {logoutError ? <p className="error" role="alert">{logoutError}</p> : null}
    <main id="main-content" tabIndex={-1} className="onboarding-main">{children}</main>
  </div>;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Vai al contenuto principale</a>
      <aside className="sidebar">
        <Link prefetch={true} className="sidebar-brand-link" href="/dashboard" aria-label="Socra, vai alla dashboard">
          <Brand variant="dark" />
        </Link>
        <div className="sidebar-intro">
          <span className="sidebar-dot" aria-hidden />
          <span>Mentorship peer-to-peer</span>
        </div>
        <nav className="nav-list" aria-label="Navigazione principale">
          <Link prefetch={true} href="/dashboard" className={`nav-link ${pathname === "/dashboard" ? "active" : ""}`} aria-current={pathname === "/dashboard" ? "page" : undefined}>
            <Home size={18} aria-hidden />
            <span>Dashboard</span>
          </Link>
          {navGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link prefetch={true}
                    key={item.id}
                    href={item.href}
                    className={`nav-link ${active ? "active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon size={18} aria-hidden />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-level-card">
          {hasAuthenticatedUser && accountName ? (
            <>
              <div className="sidebar-account-row">
                <UserAvatar name={accountName} size="sm" />
                <div className="sidebar-account-copy">
                  <strong>{accountName}</strong>
                  <small title={user.email}>{user.email}</small>
                </div>
              </div>
              <Link prefetch={true} href={`/profiles/${user.id}`}>Vedi il tuo profilo <span aria-hidden>→</span></Link>
            </>
          ) : (
            <div
              className="sidebar-session-state"
              role={sessionState === "loading" ? "status" : undefined}
              aria-live="polite"
            >
              <UserRound size={18} aria-hidden />
              <div>
                <strong>{sessionState === "loading" ? "Verifica della sessione" : sessionCopy.title}</strong>
                <small>{sessionState === "loading" ? "Caricamento profilo…" : sessionCopy.body}</small>
              </div>
              {sessionState === "unauthenticated" ? <Link prefetch={true} href={loginHref}>Accedi</Link> : null}
              {sessionState === "error" ? <button className="text-button" type="button" onClick={() => window.dispatchEvent(new Event("socra:session-refresh"))}>Riprova</button> : null}
            </div>
          )}
        </div>
      </aside>

      <div className="app-content">
        {visibleProposal ? (
          <div className={proposalStyles.banner} role="status" aria-label="Nuova proposta">
            <div className={proposalStyles.icon} aria-hidden><Bell size={20} /></div>
            <div className={proposalStyles.copy}>
              <strong>{incomingProposals.length === 1 ? "Hai una nuova proposta" : `Hai ${incomingProposals.length} nuove proposte`}</strong>
              <span>{visibleProposal.payload.message || "Una persona vuole iniziare un percorso con te."} Rispondi dalla pagina delle richieste.</span>
            </div>
            <Link prefetch={true} className={proposalStyles.action} href="/requests">Vedi proposte <span aria-hidden>→</span></Link>
            <button
              className={proposalStyles.dismiss}
              type="button"
              aria-label="Chiudi avviso"
              onClick={dismissIncomingProposals}
            ><X size={18} aria-hidden /></button>
          </div>
        ) : null}
        <header className="topbar">
          <Link prefetch={true} className="topbar-brand" href="/dashboard" aria-label="Socra, vai alla dashboard">
            <Brand compact variant="dark" />
          </Link>
          <div className="topbar-actions">
            <Link prefetch={true} className="topbar-shortcut" href={shortcut.href}>
              <ShortcutIcon size={17} aria-hidden />
              <span>{shortcut.label}</span>
            </Link>

            <div className="menu-wrap" ref={notificationsWrapRef}>
              <button
                ref={notificationsButtonRef}
                className="icon-button"
                type="button"
                aria-label={notificationLabel}
                aria-expanded={notificationsOpen}
                aria-controls={notificationsOpen ? "notifications-menu" : undefined}
                aria-haspopup="dialog"
                onClick={() => {
                  setAccountOpen(false);
                  setNotificationsOpen((open) => {
                    const nextOpen = !open;
                    if (nextOpen) void refreshNotifications();
                    return nextOpen;
                  });
                }}
              >
                <Bell size={19} aria-hidden />
                {unreadCount > 0 ? <span className="badge" aria-hidden>{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
              </button>
              {notificationsOpen ? (
                <div
                  ref={notificationsDialogRef}
                  id="notifications-menu"
                  className="dropdown notifications-menu"
                  role="dialog"
                  aria-labelledby="notifications-menu-title"
                  tabIndex={-1}
                >
                  <div className="row">
                    <p className="eyebrow" id="notifications-menu-title">Notifiche</p>
                    <button className="text-button" type="button" onClick={markAllRead} disabled={unreadCount === 0 || notificationsLoading}>
                      Segna tutte come lette
                    </button>
                  </div>
                  {notificationsError ? (
                    <div className="notification-error" role="alert">
                      <span>{notificationsError}</span>
                      <button className="text-button" type="button" onClick={() => void refreshNotifications()}>
                        Riprova
                      </button>
                    </div>
                  ) : null}
                  {notificationsLoading && notifications.length === 0 ? (
                    <p className="muted" role="status">Aggiornamento notifiche…</p>
                  ) : notifications.length === 0 ? (
                    <p className="muted">Non hai ancora ricevuto notifiche.</p>
                  ) : (
                    <div className="notification-list">
                      {notifications.slice(0, 8).map((notification) => (
                        <button
                          key={notification.id}
                          className={`notification-item ${notification.read_at ? "" : "unread"}`}
                          type="button"
                          onClick={() => markNotificationRead(notification)}
                        >
                          <span>{notification.payload.message || "Aggiornamento Socra"}</span>
                          {!notification.read_at ? <small>Nuova</small> : null}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            <div className="menu-wrap" ref={accountWrapRef}>
              <button
                ref={accountButtonRef}
                className="account-button"
                type="button"
                aria-label={accountButtonLabel}
                aria-expanded={accountOpen}
                aria-controls={accountOpen ? "account-menu" : undefined}
                aria-haspopup="dialog"
                disabled={sessionState === "loading"}
                onClick={() => {
                  setNotificationsOpen(false);
                  setAccountOpen((open) => !open);
                }}
              >
                {hasAuthenticatedUser && accountName ? (
                  <>
                    <span className="account-avatar" aria-hidden>{accountName.slice(0, 1).toUpperCase()}</span>
                    <span className="account-copy">
                      <strong>{accountName}</strong>
                      <small>{user.is_coach ? "Mentor" : "Community"}</small>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="account-avatar account-avatar-session" aria-hidden>
                      <UserRound size={18} />
                    </span>
                    <span className="account-copy">
                      <strong>{sessionState === "loading" ? "Caricamento" : "Sessione"}</strong>
                      <small>{sessionState === "loading" ? "Attendi" : sessionState === "error" ? "Riprova" : "Accedi"}</small>
                    </span>
                  </>
                )}
              </button>
              {accountOpen ? (
                <div
                  ref={accountDialogRef}
                  id="account-menu"
                  className="dropdown account-menu"
                  role="dialog"
                  aria-labelledby="account-menu-title"
                  tabIndex={-1}
                >
                  {hasAuthenticatedUser && accountName ? (
                    <>
                      <div className="account-menu-header">
                        <strong id="account-menu-title">{accountName}</strong>
                        <span>{user.email}</span>
                      </div>
                      <nav className="account-menu-links" aria-label="Collegamenti account">
                        {accountLinks.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link prefetch={true}
                              className="account-menu-link"
                              href={item.href}
                              key={item.id}
                              onClick={() => setAccountOpen(false)}
                            >
                              <Icon size={17} aria-hidden />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                      </nav>
                      <div className="account-menu-divider" />
                      {logoutError ? <p className="account-menu-error" role="alert">{logoutError}</p> : null}
                      <button
                        className="button secondary account-menu-logout"
                        type="button"
                        onClick={logout}
                        disabled={logoutLoading}
                        aria-busy={logoutLoading || undefined}
                      >
                        <LogOut size={16} aria-hidden />
                        {logoutLoading ? "Uscita in corso…" : "Esci"}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="account-menu-header">
                        <strong id="account-menu-title">{sessionCopy.title}</strong>
                        <span>{sessionCopy.body}</span>
                      </div>
                      {sessionState === "error" ? (
                        <button className="button primary account-menu-login" type="button" onClick={() => {
                          setAccountOpen(false);
                          window.dispatchEvent(new Event("socra:session-refresh"));
                        }}>Riprova</button>
                      ) : (
                        <Link prefetch={true} className="button primary account-menu-login" href={loginHref} onClick={() => setAccountOpen(false)}>
                          <LogIn size={16} aria-hidden />
                          Accedi
                        </Link>
                      )}
                    </>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="main" id="main-content" tabIndex={-1}>
          {user ? <EmailVerificationNotice key={user.id} user={user} /> : null}
          {children}
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Navigazione mobile">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link prefetch={true}
              key={item.href}
              href={item.href}
              className={active ? "active" : ""}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={18} aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
