"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Mail } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { TOPIC_SAFETY_SCENARIOS, isMentorEligible } from "@/components/TopicCompetenceMatrix";
import { UserAvatar } from "@/components/Ui";
import { ProfileEditor } from "@/components/ProfileEditor";
import { authPost, ClientApiError, clientGet, clientPatch, clientPut, cachedClientValue, hasCachedClientValues } from "@/lib/api";
import { instrumentOptions } from "@/lib/options";
import type { OwnProfile, SkillProfile, TopicCompetenceSnapshot, TopicCompetenceSnapshotItem, UserMe } from "@/lib/types";
import { SkillCatalogBoundary } from "@/components/SkillCatalogBoundary";
import { SkillMentorPreferences } from "@/components/SkillMentorPreferences";
import { MENTOR_RULES_VERSION, MentorRulesAcceptance } from "@/components/MentorRulesAcceptance";
import { ProfileCompletionBanner, incompleteProfileCompletion } from "@/components/ProfileCompletionBanner";
import { PersonalContext } from "@/components/PersonalContext";
import { MentorAlerts } from "@/components/MentorAlerts";
import { ONBOARDING_POLICY } from "@/lib/onboarding";
import { PrelaunchModeContext, preparationHref, type LaunchArea } from "@/lib/prelaunch";
import { useUnsavedChangesGuard } from "@/lib/use-unsaved-changes-guard";
import { EmailVerificationNotice } from "@/components/EmailVerificationNotice";

const GENERAL_MENTOR_GUARDRAIL_FLAGS = new Set([
  "advanced_topic_claim_with_weak_knowledge_guardrail",
  "advanced_topic_claim_with_weak_situational_guardrail",
  "delegated_autonomy_caps_initial_level_and_mentor_eligibility",
]);

export default function SettingsPage() {
  const router = useRouter();
  const prelaunch = useContext(PrelaunchModeContext);
  const [initiallyReady, setInitiallyReady] = useState(false);
  const [me, setMe] = useState<UserMe | null>(() => cachedClientValue<UserMe>("/auth/me") ?? null);
  const [profile, setProfile] = useState<OwnProfile | null>(() => cachedClientValue<OwnProfile>("/profiles/me") ?? null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [savingMentorStatus, setSavingMentorStatus] = useState(false);
  const [mentorRulesChecked, setMentorRulesChecked] = useState(false);
  const [competences, setCompetences] = useState<TopicCompetenceSnapshot | null>(null);
  const [skills, setSkills] = useState<SkillProfile | null | undefined>(() => cachedClientValue<SkillProfile | null>("/skills/me"));
  const [savingTopic, setSavingTopic] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [loading, setLoading] = useState(() => !hasCachedClientValues("/auth/me", "/skills/me", "/profiles/me"));
  const [retryVersion, setRetryVersion] = useState(0);
  const needsMentorRules = me?.mentor_rules_version === null;
  const mentorRulesVersion = needsMentorRules && mentorRulesChecked ? MENTOR_RULES_VERSION : undefined;
  const mentorRulesAllowed = !needsMentorRules || !!mentorRulesVersion;
  const sharing = competences?.onboarding_policy === ONBOARDING_POLICY;
  const topicEligible = (item: TopicCompetenceSnapshotItem) => sharing ? item.mentor_eligible === true : isMentorEligible(item);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      if (!hasCachedClientValues("/auth/me", "/skills/me", "/profiles/me")) setLoading(true);
      setError(null);
    });
    Promise.all([
      clientGet<UserMe>("/auth/me"),
      clientGet<SkillProfile | null>("/skills/me").catch(err => { if (err instanceof ClientApiError && err.status === 404) return undefined; throw err; }),
      clientGet<OwnProfile>("/profiles/me").catch(() => null),
      prelaunch ? clientGet<LaunchArea>("/prelaunch/me") : Promise.resolve(null),
    ])
      .then(async ([user, skillProfile, ownProfile, area]) => {
        const topicSnapshot = skillProfile === undefined && !prelaunch ? await clientGet<TopicCompetenceSnapshot | null>("/surveys/competences-v2/me") : null;
        if (active) {
          setInitiallyReady(area?.preparation.next_step === "ready");
          setMe(user);
          setMentorRulesChecked(false);
          setCompetences(topicSnapshot);
          setSkills(skillProfile);
          setProfile(ownProfile);
        }
      })
      .catch(() => {
        if (active) {
          setMe(null);
          setError("Non riusciamo a caricare le impostazioni. Riprova.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryVersion, prelaunch]);

  async function logout() {
    setLoggingOut(true);
    setError(null);
    try {
      await authPost("logout");
      router.push("/login");
      router.refresh();
    } catch {
      setError("Disconnessione non riuscita. Riprova.");
      setLoggingOut(false);
    }
  }

  async function updateMentorStatus(isCoach: boolean) {
    if (!me || savingMentorStatus || (isCoach && !mentorRulesAllowed)) return;
    const previous = me;
    setSavingMentorStatus(true);
    setError(null);
    setMessage(null);
    setMe({ ...me, is_coach: isCoach });
    try {
      const updated = await clientPatch<UserMe>("/profiles/me/mentor-status", { is_coach: isCoach, mentor_rules_version: isCoach ? mentorRulesVersion : undefined });
      setMe(updated);
      setMessage(isCoach ? "Disponibilità come mentor attivata." : "Disponibilità come mentor disattivata.");
    } catch (err) {
      setMe(previous);
      setError(err instanceof ClientApiError ? err.message : "Preferenza mentor non salvata.");
    } finally {
      setSavingMentorStatus(false);
    }
  }

  async function saveMentorTopics(nextItems: TopicCompetenceSnapshotItem[], changedTopic: string) {
    if (!competences || savingTopic) return;
    const previous = competences;
    const wantsToMentor = nextItems.find(item => item.topic === changedTopic)?.wants_to_mentor;
    const submittedVersion = wantsToMentor ? mentorRulesVersion : undefined;
    setSavingTopic(changedTopic);
    setError(null);
    setMessage(null);
    setCompetences({ ...competences, instruments: nextItems });
    try {
      const updated = await clientPut<TopicCompetenceSnapshot>("/surveys/competences-v2/me/mentor-topics", {
        mentor_rules_version: submittedVersion,
        topics: instrumentOptions.map((option) => {
          const item = nextItems.find((candidate) => candidate.topic === option.value);
          return {
            topic: option.value,
            wants_to_mentor: item && topicEligible(item) ? item.wants_to_mentor : false,
            safety_scenario_answer: sharing ? null : item?.safety_scenario_answer || null,
          };
        }),
      });
      setCompetences(updated);
      setMe((current) => current ? { ...current, is_coach: updated.is_coach, mentor_rules_version: updated.mentor_rules_version ?? current.mentor_rules_version } : current);
      setMessage("Disponibilità per strumento aggiornata.");
    } catch (err) {
      setCompetences(previous);
      setError(err instanceof ClientApiError ? err.message : "Preferenze per strumento non salvate.");
    } finally {
      setSavingTopic(null);
    }
  }

  function updateTopicPreference(topic: string, wantsToMentor: boolean) {
    if (!competences || savingTopic) return;
    const nextItems = competences.instruments.map((item) => item.topic === topic
      ? {
          ...item,
          wants_to_mentor: wantsToMentor,
          safety_scenario_answer: wantsToMentor ? item.safety_scenario_answer : null,
        }
      : item);
    const nextItem = nextItems.find((item) => item.topic === topic);
    const scenario = !sharing && (topic === "forex" || topic === "derivatives") ? TOPIC_SAFETY_SCENARIOS[topic] : null;
    if (wantsToMentor && scenario && nextItem?.safety_scenario_answer !== scenario.pass) {
      setCompetences({ ...competences, instruments: nextItems });
      setMessage(null);
      return;
    }
    void saveMentorTopics(nextItems, topic);
  }

  function updateTopicSafety(topic: "forex" | "derivatives", answer: string) {
    if (!competences || savingTopic) return;
    const nextItems = competences.instruments.map((item) => item.topic === topic
      ? { ...item, wants_to_mentor: true, safety_scenario_answer: answer }
      : item);
    void saveMentorTopics(nextItems, topic);
  }

  const displayName = profile?.nickname || me?.nickname || "Account Socra";
  const accountStatus = me?.account_status === "active"
    ? "Attivo"
    : me?.account_status === "suspended"
      ? "Sospeso"
      : me?.account_status === "pending"
        ? "In verifica"
        : me?.account_status
          ? "Da verificare"
          : "—";
  const canEnableMentor = skills ? skills.mentor_skills.length > 0 : competences
    ? competences.instruments.some((item) => item.wants_to_mentor && item.mentor_eligible !== false)
    : false;
  const generalMentorGuardrailBlocked = competences?.consistency_flags?.some(
    (flag) => GENERAL_MENTOR_GUARDRAIL_FLAGS.has(flag)
  ) ?? false;
  const hasAvailableMentorTopic = competences?.instruments.some((item) => {
    if (!topicEligible(item)) return false;
    const highRisk = item.topic === "forex" || item.topic === "derivatives";
    const safetyCanBeCompleted = highRisk
      && !generalMentorGuardrailBlocked
      && (item.safety_scenario_passed === null || item.safety_scenario_passed === false);
    return item.mentor_eligible !== false || safetyCanBeCompleted;
  }) ?? false;

  return (
    <AppShell>
      <div className="settings-page">
        <h1 className="settings-heading">{prelaunch ? "I tuoi dati" : "Impostazioni"}</h1>
        {prelaunch ? <Link href="/dashboard">Torna alla tua area</Link> : null}

        {error && (
          <div className="settings-error" role="alert">
            <span>{error}</span>
            {!me ? <button className="button secondary" type="button" onClick={() => setRetryVersion((value) => value + 1)}>Riprova</button> : null}
          </div>
        )}
        {message && <div className="settings-success" role="status">{message}</div>}

        {loading ? <div className="card" role="status">Caricamento impostazioni…</div> : null}
        {me ? (
        <>
        {profile ? prelaunch ? <PrelaunchPersonalDetails key={profile.user_id} initialProfile={profile} initiallyReady={initiallyReady} navigationReady={!loading} onUpdated={setProfile} /> : <ProfileEditor key={profile.user_id} initialProfile={profile} user={me} onUpdated={setProfile} /> : !loading ? <div className="card"><p role="alert">Non riusciamo a caricare il profilo modificabile.</p><button className="button secondary" onClick={() => setRetryVersion(value => value + 1)}>Ricarica profilo</button></div> : null}
        <div className="card settings-card">
          <h2 className="settings-section-title">Il tuo account</h2>
          <div className="settings-profile-top">
            <UserAvatar name={displayName} src={profile?.avatar_url} size="lg" />
            <div className="settings-profile-name">
              <strong>{displayName}</strong>
            </div>
          </div>
          <div className="settings-fields">
            <div className="settings-field">
              <span className="settings-field-label">
                <Mail size={15} aria-hidden /> Email
              </span>
              <span className="settings-field-value">{me?.email || "-"}</span>
              {prelaunch && me.email_verified ? <span className="settings-account-note">Email confermata</span> : null}
            </div>
            {profile?.nickname !== undefined && (
              <div className="settings-field">
                <span className="settings-field-label">Nome visibile</span>
                <span className="settings-field-value">{profile.nickname || "-"}</span>
              </div>
            )}
            <div className="settings-field">
              <span className="settings-field-label">Stato account</span>
              <span className="settings-field-value">{accountStatus}</span>
            </div>
          </div>
        </div>

        {prelaunch && !me.email_verified ? <EmailVerificationNotice key={me.email} user={me} onEmailChanged={() => setRetryVersion(version => version + 1)} /> : null}

        <div className="card settings-card">
          <h2 className="settings-section-title">La tua esperienza</h2>
          <div className="settings-level-row">
            <p className="settings-level-text">
              {prelaunch ? "Aggiorna le attività che conosci e quelle su cui vuoi aiutare all’apertura di Socra." : "Le attività che conosci e i percorsi svolti raccontano la tua preparazione per ogni argomento."}
              {!prelaunch && me?.is_coach && " Sei attivo come mentor."}
            </p>
          </div>
          <div style={{ marginTop: 16 }}>
            <Link href="/competenze" className="button secondary">Aggiorna la tua esperienza</Link>
            {me && !prelaunch ? <Link href={`/profiles/${me.id}`} className="button secondary">Vedi il tuo profilo pubblico</Link> : null}
          </div>
        </div>

        {!prelaunch ? <div className="card settings-card">
          <h2 className="settings-section-title">Disponibilità come mentor</h2>
          {needsMentorRules && (skills?.known_skills.length || competences) ? <MentorRulesAcceptance
            checked={mentorRulesChecked} onChange={setMentorRulesChecked}
            disabled={savingMentorStatus || savingTopic !== null} /> : null}
          <div className="settings-switch-row">
            <label htmlFor="mentor-availability">
              <strong id="mentor-availability-name">Ricevi richieste compatibili</strong>
              <span id="mentor-availability-hint" className="settings-account-note">
                {!me?.is_coach && !canEnableMentor
                     ? "Seleziona prima almeno un’attività su cui vuoi aiutare."
                    : !me?.is_coach
                      ? "Attivala per ricevere richieste sugli strumenti che hai selezionato."
                    : "Puoi disattivarla in qualsiasi momento. I percorsi già aperti non vengono interrotti."}
              </span>
            </label>
            <span className="settings-switch">
              <input
                id="mentor-availability"
                type="checkbox"
                role="switch"
                aria-labelledby="mentor-availability-name"
                aria-describedby="mentor-availability-hint"
                checked={!!me?.is_coach}
                disabled={!me || savingMentorStatus || (!me.is_coach && (!canEnableMentor || !mentorRulesAllowed))}
                onChange={(event) => updateMentorStatus(event.target.checked)}
              />
              <span aria-hidden />
            </span>
          </div>
          {savingMentorStatus ? <p className="settings-account-note" role="status">Salvataggio preferenza…</p> : null}
          {skills ? <SkillCatalogBoundary legacy={null}>{catalog => <SkillMentorPreferences catalog={catalog} profile={skills} rulesAllowed={mentorRulesAllowed} rulesVersion={mentorRulesVersion} onSaved={(next, acceptedVersion) => {
            setSkills(next);
            setMessage(me?.is_coach && !next.mentor_available ? "Disponibilità come mentor disattivata." : null);
            setError(null);
            setMe(current => current ? { ...current, is_coach: next.mentor_available, mentor_rules_version: acceptedVersion ?? current.mentor_rules_version } : current);
          }} />}</SkillCatalogBoundary> : skills === null ? <p className="settings-account-note">Indica le attività che sai svolgere per scegliere quelle da offrire. <Link href="/competenze">Aggiorna la tua esperienza</Link></p> : null}
          {competences ? (
            <div className="settings-topic-preferences">
              <div>
                <strong>Strumenti su cui vuoi aiutare</strong>
                <p className="settings-account-note">
                  Scegli dove renderti disponibile. Le risposte private della survey non vengono mostrate agli altri utenti.
                </p>
              </div>
              {instrumentOptions.map((option) => {
                const item = competences.instruments.find((candidate) => candidate.topic === option.value);
                if (!item || !topicEligible(item)) return null;
                const highRisk = !sharing && (option.value === "forex" || option.value === "derivatives");
                const scenario = highRisk ? TOPIC_SAFETY_SCENARIOS[option.value as "forex" | "derivatives"] : null;
                const safetyCorrectable = highRisk && item.safety_scenario_passed === false;
                const safetyAnswerMissing = highRisk && item.safety_scenario_passed === null;
                const needsScenario = !!scenario && item.wants_to_mentor;
                const safetyCanBeCompleted = !generalMentorGuardrailBlocked && (safetyCorrectable || safetyAnswerMissing);
                const readOnly = item.mentor_eligible === false && !safetyCanBeCompleted;
                return (
                  <div className={readOnly ? "settings-topic-block unavailable" : "settings-topic-block"} key={option.value}>
                    <div className="settings-switch-row settings-topic-row">
                      <label htmlFor={`mentor-topic-${option.value}`}>
                        <strong>{option.label}</strong>
                        {safetyCorrectable ? <span className="settings-topic-warning">Rivedi lo scenario di sicurezza per renderti disponibile</span> : null}
                        {readOnly ? <span className="settings-topic-warning">Non disponibile per il profilo attuale</span> : null}
                      </label>
                      <span className="settings-switch">
                        <input
                          id={`mentor-topic-${option.value}`}
                          type="checkbox"
                          role="switch"
                          aria-label={`Mentorship su ${option.label}`}
                          checked={item.wants_to_mentor}
                          disabled={savingTopic !== null || readOnly || (!item.wants_to_mentor && !mentorRulesAllowed)}
                          onChange={(event) => updateTopicPreference(option.value, event.target.checked)}
                        />
                        <span aria-hidden />
                      </span>
                    </div>
                    {needsScenario && scenario ? (
                      <fieldset className="settings-safety-scenario">
                        <legend>{scenario.label}</legend>
                        <p>{scenario.question}</p>
                        {scenario.options.map((answerOption) => (
                          <label key={answerOption.value}>
                            <input
                              type="radio"
                              name={`settings-safety-${option.value}`}
                              value={answerOption.value}
                              checked={item.safety_scenario_answer === answerOption.value}
                              disabled={savingTopic !== null || (!mentorRulesAllowed && item.safety_scenario_passed !== true)}
                              onChange={() => updateTopicSafety(option.value as "forex" | "derivatives", answerOption.value)}
                            />
                            <span>{answerOption.label}</span>
                          </label>
                        ))}
                      </fieldset>
                    ) : null}
                  </div>
                );
              })}
              {!hasAvailableMentorTopic ? (
                <p className="settings-account-note">Non risultano ancora strumenti disponibili per la mentorship.</p>
              ) : null}
              {savingTopic ? <p className="settings-account-note" role="status">Salvataggio disponibilità…</p> : null}
            </div>
          ) : null}
        </div> : null}

        {!prelaunch && skills !== undefined && (skills === null || skills.profile_completion) ? <ProfileCompletionBanner completion={skills?.profile_completion ?? incompleteProfileCompletion} /> : null}
        {!prelaunch && !me.prelaunch_blocked ? <MentorAlerts key={me.id} ownerId={me.id} settings /> : null}
        {skills !== undefined ? <PersonalContext key={me?.id} profile={skills} onSaved={setSkills} navigationReady={!loading} /> : null}

        <div className="card settings-card">
          <h2 className="settings-section-title">Account</h2>
          <p className="settings-account-note">
            Accedi con username o email e password.
          </p>
          <button className="button danger" type="button" onClick={logout} disabled={loggingOut}>
            <LogOut size={16} aria-hidden />
            {loggingOut ? "Disconnessione…" : "Esci"}
          </button>
        </div>
        </>
        ) : null}
      </div>

      <style jsx global>{`
        .settings-page {
          max-width: 800px;
          margin: 0 auto;
          padding: 0;
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 24px;
          width: 100%;
          overflow-wrap: anywhere;
        }
        .settings-heading {
          font-size: 1.75rem;
          font-weight: 650;
          color: var(--ink);
          margin: 0;
        }
        .settings-error {
          align-items: center;
          background: #fee2e2;
          border: 1px solid #fca5a5;
          border-radius: var(--radius-sm);
          color: #dc2626;
          font-size: 0.875rem;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          justify-content: space-between;
          padding: 10px 14px;
        }
        .settings-success {
          background: var(--brand-blue-soft);
          border: 1px solid var(--brand-blue-line);
          border-radius: var(--radius-sm);
          color: var(--brand-blue);
          font-size: 0.875rem;
          padding: 10px 14px;
        }
        .settings-card {
          display: grid;
          gap: 16px;
        }
        .settings-section-title {
          font-size: 1rem;
          font-weight: 600;
          color: var(--ink);
          margin: 0;
          padding-bottom: 12px;
          border-bottom: 1px solid var(--line);
        }
        .settings-profile-top {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .settings-profile-name {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 2px;
        }
        .settings-profile-name strong {
          font-size: 1.0625rem;
          color: var(--ink);
        }
        .settings-username {
          font-size: 0.85rem;
          color: var(--muted);
        }
        .settings-fields {
          display: grid;
          gap: 0;
        }
        .settings-field {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 10px 0;
          border-bottom: 1px solid var(--line);
          gap: 12px;
        }
        .settings-field:last-child {
          border-bottom: none;
        }
        .settings-field-label {
          display: flex;
          flex-shrink: 0;
          white-space: nowrap;
          align-items: center;
          gap: 6px;
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--muted);
        }
        .settings-field-value {
          min-width: 0;
          font-size: 0.9375rem;
          color: var(--ink);
          font-weight: 500;
        }
        .settings-level-row {
          display: flex;
          align-items: flex-start;
          gap: 14px;
        }
        .settings-level-text {
          font-size: 0.9rem;
          color: var(--muted);
          margin: 0;
          line-height: 1.5;
        }
        .settings-account-note {
          font-size: 0.875rem;
          color: var(--muted);
          margin: 0;
        }
        .settings-switch-row {
          align-items: center;
          display: flex;
          gap: 20px;
          justify-content: space-between;
        }
        .settings-switch-row strong {
          color: var(--ink);
          display: block;
          margin-bottom: 5px;
        }
        .settings-switch-row > label:first-child {
          cursor: pointer;
          flex: 1;
        }
        .settings-switch {
          flex-shrink: 0;
          position: relative;
        }
        .settings-switch input {
          height: 100%;
          inset: 0;
          margin: 0;
          cursor: pointer;
          opacity: 0;
          position: absolute;
          width: 100%;
          z-index: 1;
        }
        .settings-switch input:disabled { cursor: not-allowed; }
        .settings-switch span {
          background: var(--control-line);
          border-radius: 999px;
          cursor: pointer;
          display: block;
          height: 30px;
          position: relative;
          transition: background 0.18s ease;
          width: 52px;
        }
        .settings-switch span::after {
          background: white;
          border-radius: 999px;
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
          content: "";
          height: 24px;
          left: 3px;
          position: absolute;
          top: 3px;
          transition: transform 0.18s ease;
          width: 24px;
        }
        .settings-switch input:checked + span {
          background: var(--brand-blue);
        }
        .settings-switch input:checked + span::after {
          transform: translateX(22px);
        }
        .settings-switch input:focus-visible + span {
          outline: 3px solid var(--brand-blue);
          outline-offset: 2px;
        }
        @media (forced-colors: active) {
          .settings-switch span { border: 2px solid ButtonText; }
          .settings-switch span::after { background: ButtonText; top: 1px; left: 1px; }
          .settings-switch input:checked + span { border-color: Highlight; }
          .settings-switch input:focus-visible + span { outline-color: Highlight; }
        }
        .settings-switch input:disabled + span {
          cursor: not-allowed;
          opacity: 0.55;
        }
        .settings-topic-preferences {
          border-top: 1px solid var(--line);
          display: grid;
          gap: 12px;
          padding-top: 16px;
        }
        .settings-topic-preferences > div:first-child > strong {
          color: var(--ink);
          display: block;
          margin-bottom: 5px;
        }
        .settings-topic-block {
          background: var(--paper);
          border: 1px solid var(--line);
          border-radius: 12px;
          display: grid;
          gap: 10px;
          padding: 11px 12px;
        }
        .settings-topic-block.unavailable {
          background: var(--brand-blue-soft);
          color: var(--muted);
        }
        .settings-topic-row strong {
          font-size: 0.86rem;
          margin: 0;
        }
        .settings-topic-warning {
          color: #9a4d1f;
          display: block;
          font-size: 0.72rem;
          margin-top: 3px;
        }
        .settings-safety-scenario {
          border: 0;
          display: grid;
          gap: 8px;
          margin: 0;
          padding: 4px 0 0;
        }
        .settings-safety-scenario legend {
          color: var(--ink);
          font-size: 0.76rem;
          font-weight: 650;
          padding: 0;
        }
        .settings-safety-scenario > p {
          color: var(--muted);
          font-size: 0.75rem;
          line-height: 1.4;
          margin: 0;
        }
        .settings-safety-scenario label {
          align-items: flex-start;
          background: white;
          border: 1px solid var(--line);
          border-radius: 9px;
          cursor: pointer;
          display: flex;
          font-size: 0.74rem;
          gap: 8px;
          line-height: 1.4;
          min-height: 44px;
          padding: 8px 9px;
        }
        .settings-safety-scenario input {
          accent-color: var(--brand-blue);
          flex: 0 0 auto;
          height: 18px;
          margin: 1px 0 0;
          width: 18px;
        }
      `}</style>
    </AppShell>
  );
}

function PrelaunchPersonalDetails({ initialProfile, initiallyReady, navigationReady, onUpdated }: {
  initialProfile: OwnProfile; initiallyReady: boolean; navigationReady: boolean; onUpdated: (profile: OwnProfile) => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ first_name: initialProfile.first_name || "", last_name: initialProfile.last_name || "", username: initialProfile.username || initialProfile.nickname || "" });
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const marker = () => { try { return localStorage.getItem("socra-session-change"); } catch { return null; } };
  const owner = useRef(marker());
  useUnsavedChangesGuard(dirty && !busy);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy || !navigationReady || owner.current !== marker()) return;
    setBusy(true); setError(null);
    try {
      const profile = await clientPatch<OwnProfile>("/profiles/me", {
        first_name: form.first_name.trim(), last_name: form.last_name.trim(), username: form.username.trim(),
      });
      if (owner.current !== marker()) return;
      onUpdated(profile); setDirty(false);
      const area = await clientGet<LaunchArea>("/prelaunch/me");
      if (owner.current !== marker()) return;
      router.push(area.phase === "open" || (initiallyReady && area.preparation.next_step === "ready")
        ? "/dashboard" : preparationHref(area.preparation));
    } catch (err) {
      if (owner.current === marker()) setError(err instanceof Error ? err.message : "Dati non salvati. Riprova.");
    } finally { if (owner.current === marker()) setBusy(false); }
  }

  return <section className="card settings-card">
    <h2 className="settings-section-title">Dati personali</h2>
    <p className="settings-account-note">Nome e cognome restano privati. Lo username identifica il tuo profilo e il tuo link di invito.</p>
    <form className="stack" onSubmit={save} aria-busy={busy}>
      <label className="stack" htmlFor="prelaunch-first-name">Nome<input id="prelaunch-first-name" className="input" autoComplete="given-name" required maxLength={80} value={form.first_name} disabled={busy} onChange={event => { setDirty(true); setForm(current => ({ ...current, first_name: event.target.value })); }} /></label>
      <label className="stack" htmlFor="prelaunch-last-name">Cognome<input id="prelaunch-last-name" className="input" autoComplete="family-name" required maxLength={80} value={form.last_name} disabled={busy} onChange={event => { setDirty(true); setForm(current => ({ ...current, last_name: event.target.value })); }} /></label>
      <label className="stack" htmlFor="prelaunch-username">Username<input id="prelaunch-username" className="input" autoComplete="username" required minLength={3} maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{2,79}" value={form.username} disabled={busy} onChange={event => { setDirty(true); setForm(current => ({ ...current, username: event.target.value })); }} /></label>
      {error ? <p className="error" role="alert">{error}</p> : null}
      <button className="button dark" type="submit" disabled={busy || !navigationReady}>{busy ? "Salvataggio…" : "Salva dati"}</button>
    </form>
  </section>;
}
