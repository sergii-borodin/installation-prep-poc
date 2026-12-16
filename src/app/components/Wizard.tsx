"use client";
import { useEffect, useRef, useState } from "react";
import {
  initialAnswers,
  missingFor,
  photosFor,
  type Answers,
  type Audience,
  type MissingKey,
  type Plan,
} from "../lib/data";
import { useI18n } from "../i18n/i18n";
import { fill } from "../i18n/strings";
import { compressPhoto, uploadPhoto } from "../lib/photo-upload";
import { Loader } from "./Loader";
import {
  DoneScreen,
  InstallStep,
  MachineStep,
  PhotosStep,
  SummaryStep,
  type Shot,
  type ShotState,
} from "./ui";

const STEP_COUNT = 4;
/** Wait this long after the last change before saving the draft. */
const SAVE_DELAY_MS = 800;

type SaveState = "idle" | "saving" | "saved" | "failed";
/** Why the link stopped working while the form was open. */
type Closed = "invalid" | "expired" | "revoked" | "submitted";

/**
 * The customer's form. Everything order-specific comes in `plan`, built on
 * the server. Answers are saved as a draft while the customer types, so
 * everyone who opens the same link sees them; Send checks and sends them.
 * Each photo is uploaded as soon as it is taken (see lib/photo-upload.ts).
 */
export function Wizard({
  token,
  plan,
  draft,
  savedPhotos,
  audience,
}: {
  token: string;
  plan: Plan;
  draft: Answers | null;
  savedPhotos: { slot: string; version: number }[];
  audience: Audience;
}) {
  const mainRef = useRef<HTMLElement | null>(null);
  const { copy, lang, setLang } = useI18n();
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Answers>(() => draft ?? initialAnswers(plan));
  // Photos saved earlier (by anyone with this link) come from our photo route.
  const [shots, setShots] = useState<Record<string, Shot>>(() =>
    Object.fromEntries(
      savedPhotos.map(({ slot, version }) => [
        slot,
        { url: `/api/prep/${token}/photos/${slot}?v=${version}`, state: "saved" as const },
      ]),
    ),
  );
  // The compressed photo per slot, kept for "Try again" after a failed upload.
  const pending = useRef<Record<string, Blob>>({});
  // Counts uploads per slot, so a slow earlier upload cannot overwrite a retake.
  const attempts = useRef<Record<string, number>>({});
  const [showMissing, setShowMissing] = useState(false);
  const [sent, setSent] = useState(false);
  const [unsaved, setUnsaved] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [serverMissing, setServerMissing] = useState<MissingKey[]>([]);
  const [closed, setClosed] = useState<Closed | null>(null);
  // Saves run one after another, so an older save never overwrites a newer one.
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0 });
  }, [step, sent, sending]);

  const photos = photosFor(plan, answers);
  const savedSlots = new Set(Object.keys(shots).filter((id) => shots[id]?.state === "saved"));
  const missing = missingFor(step, plan, answers, savedSlots);

  function saveDraft(form: Answers) {
    setUnsaved(false);
    setSaveState("saving");
    saveQueue.current = saveQueue.current.then(async () => {
      try {
        const response = await fetch(`/api/prep/${token}/draft`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
          keepalive: true,
        });
        if (response.ok) setSaveState("saved");
        else if (!(await closeIfLinkGone(response))) setSaveState("failed");
      } catch {
        setSaveState("failed");
      }
    });
  }

  /** The link was sent by someone else, expired or was revoked meanwhile. */
  async function closeIfLinkGone(response: Response): Promise<boolean> {
    if (response.status !== 404 && response.status !== 410) return false;
    const body = (await response.json().catch(() => ({}))) as { state?: string };
    const state = (["invalid", "expired", "revoked", "submitted"] as const).find(
      (value) => value === body.state,
    );
    setClosed(state ?? "invalid");
    return true;
  }

  // Save a short pause after the last change. Opening the page saves
  // nothing: the first change is the customer's first real action.
  useEffect(() => {
    if (!unsaved || closed) return;
    const timer = setTimeout(() => saveDraft(answers), SAVE_DELAY_MS);
    // Leaving the page before the pause ends still saves.
    const flush = () => saveDraft(answers);
    window.addEventListener("pagehide", flush);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", flush);
    };
    // saveDraft only uses state setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, unsaved, closed]);

  function change(patch: Partial<Answers>) {
    setAnswers((current) => ({ ...current, ...patch }));
    setUnsaved(true);
    setSendError(false);
    setServerMissing([]);
  }

  async function send() {
    setSending(true);
    setSendError(false);
    setServerMissing([]);
    try {
      const response = await fetch(`/api/prep/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(answers),
      });
      if (response.ok) {
        setUnsaved(false);
        setSent(true);
      } else if (response.status === 422) {
        const body = (await response.json().catch(() => ({}))) as { missing?: MissingKey[] };
        setServerMissing(body.missing?.filter((key) => key in copy.missing) ?? []);
        setSendError(true);
      } else if (!(await closeIfLinkGone(response))) {
        setSendError(true);
      }
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  }

  function setShot(id: string, shot: Shot) {
    setShots((current) => {
      const previous = current[id]?.url;
      if (previous && previous !== shot.url && previous.startsWith("blob:")) URL.revokeObjectURL(previous);
      return { ...current, [id]: shot };
    });
  }

  function setShotState(id: string, state: ShotState) {
    setShots((current) => {
      const shot = current[id];
      return shot ? { ...current, [id]: { ...shot, state } } : current;
    });
  }

  async function takePhoto(id: string, file: File) {
    const attempt = (attempts.current[id] ?? 0) + 1;
    attempts.current[id] = attempt;
    setShot(id, { url: URL.createObjectURL(file), state: "uploading" });
    try {
      pending.current[id] = await compressPhoto(file);
    } catch {
      if (attempts.current[id] === attempt) setShotState(id, "failed");
      return;
    }
    await sendPhoto(id, attempt);
  }

  async function sendPhoto(id: string, attempt: number) {
    const photo = pending.current[id];
    if (!photo) return;
    const result = await uploadPhoto(token, plan.ref, id, photo);
    if (attempts.current[id] !== attempt) return; // a newer photo replaced this one
    if (typeof result === "object") {
      const state = (["invalid", "expired", "revoked", "submitted"] as const).find((value) => value === result.closed);
      setClosed(state ?? "submitted");
      return;
    }
    if (result === "saved") delete pending.current[id];
    setShotState(id, result);
  }

  function retryPhoto(id: string) {
    const attempt = (attempts.current[id] ?? 0) + 1;
    attempts.current[id] = attempt;
    setShotState(id, "uploading");
    void sendPhoto(id, attempt);
  }

  function goTo(next: number) {
    if (unsaved) saveDraft(answers);
    setShowMissing(false);
    setSendError(false);
    setStep(next);
  }

  function goNext() {
    if (missing.length > 0) {
      setShowMissing(true);
      return;
    }
    if (step < STEP_COUNT) goTo(step + 1);
    else void send();
  }

  if (closed) {
    const text = copy.linkState[closed];
    return (
      <div className="app">
        <main className="main">
          <div className="card" role="alert">
            <h1>{text.title}</h1>
            <p>{text.text}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <div className="top">
        <header className="header">
          <div className="header-row">
            <h1>{copy.title}</h1>
            {sent ? null : (
              <p id="step-heading" aria-live="polite" aria-atomic="true">
                {fill(copy.step, { step, total: STEP_COUNT })}
              </p>
            )}
          </div>
          <div className="header-meta">
            <p className="quote-ref">
              {fill(copy.orderRef, { ref: plan.ref })}
              {sent || saveState === "idle" ? null : (
                <span
                  className={saveState === "failed" ? "save-status is-failed" : "save-status"}
                  aria-live="polite">
                  {copy.saveState[saveState]}
                </span>
              )}
            </p>
            <div className="lang-switch" role="group" aria-label={copy.language}>
              <button
                type="button"
                className={lang === "en" ? "is-selected" : undefined}
                aria-pressed={lang === "en"}
                onClick={() => setLang("en")}>
                {copy.langEn}
              </button>
              <button
                type="button"
                className={lang === "da" ? "is-selected" : undefined}
                aria-pressed={lang === "da"}
                onClick={() => setLang("da")}>
                {copy.langDa}
              </button>
            </div>
          </div>
          {sent ? null : (
            <div
              className="progress"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={STEP_COUNT}
              aria-valuenow={step}
              aria-labelledby="step-heading">
              <span style={{ width: `${(step / STEP_COUNT) * 100}%` }} />
            </div>
          )}
        </header>
      </div>

      <main ref={mainRef} className="main">
        {sent ? (
          <DoneScreen />
        ) : (
          <>
            {step === 1 ? <MachineStep audience={audience} plan={plan} answers={answers} onChange={change} /> : null}
            {step === 2 ? <PhotosStep
                photos={photos}
                shots={shots}
                onTake={(id, file) => void takePhoto(id, file)}
                onRetry={retryPhoto}
                markHref={`/prep/${token}/mark?lang=${lang}`}
              /> : null}
            {step === 3 ? <InstallStep plan={plan} answers={answers} onChange={change} /> : null}
            {step === 4 && sending ? <Loader label={copy.sending} delayed /> : null}
            {step === 4 && !sending ? <SummaryStep plan={plan} answers={answers} photos={photos} shots={shots} /> : null}
          </>
        )}
      </main>

      {sent ? null : (
        <div className="bar">
          {showMissing && missing.length > 0 ? (
            <p className="bar-missing" role="alert">
              {copy.stillMissing} {missing.map((key) => copy.missing[key]).join(", ")}
            </p>
          ) : null}
          {sendError ? (
            <p className="bar-missing" role="alert">
              {serverMissing.length > 0
                ? `${copy.stillMissing} ${serverMissing.map((key) => copy.missing[key]).join(", ")}`
                : copy.sendFailed}
            </p>
          ) : null}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => goTo(Math.max(1, step - 1))}
            disabled={step === 1 || sending}>
            {copy.back}
          </button>
          <button type="button" className="btn btn-primary" onClick={goNext} disabled={sending}>
            {step === STEP_COUNT ? (sending ? copy.sending : copy.send) : copy.next}
          </button>
        </div>
      )}
    </div>
  );
}
