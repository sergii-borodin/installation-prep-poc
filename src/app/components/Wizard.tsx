"use client";
import { useEffect, useRef, useState } from "react";
import {
  initialAnswers,
  missingFor,
  photosFor,
  type Answers,
  type Audience,
  type Plan,
} from "../lib/data";
import { useI18n } from "../i18n/i18n";
import { fill } from "../i18n/strings";
import {
  DoneScreen,
  InstallStep,
  MachineStep,
  PhotosStep,
  SummaryStep,
  type Shot,
} from "./ui";

const STEP_COUNT = 4;

/**
 * The customer's form. Everything order-specific comes in `plan`, built on
 * the server. Answers and photos stay in this browser for now; saving them
 * to a Submission comes in the next step.
 */
export function Wizard({ plan, audience }: { plan: Plan; audience: Audience }) {
  const mainRef = useRef<HTMLElement | null>(null);
  const { copy, lang, setLang } = useI18n();
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState<Answers>(() => initialAnswers(plan));
  const [shots, setShots] = useState<Record<string, Shot>>({});
  const [showMissing, setShowMissing] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0 });
  }, [step, sent]);

  const photos = photosFor(plan, answers.oldSystem);
  const missing = missingFor(step, plan, answers, new Set(Object.keys(shots)));

  function change(patch: Partial<Answers>) {
    setAnswers((current) => ({ ...current, ...patch }));
  }

  function takePhoto(id: string, file: File) {
    const url = URL.createObjectURL(file);
    setShots((current) => {
      const previous = current[id]?.url;
      if (previous) URL.revokeObjectURL(previous);
      return { ...current, [id]: { url } };
    });
  }

  function goTo(next: number) {
    setShowMissing(false);
    setStep(next);
  }

  function goNext() {
    if (missing.length > 0) {
      setShowMissing(true);
      return;
    }
    if (step < STEP_COUNT) goTo(step + 1);
    else setSent(true); // Saving to the server comes in the next step.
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
            <p className="quote-ref">{fill(copy.orderRef, { ref: plan.ref })}</p>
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
            {step === 2 ? <PhotosStep photos={photos} shots={shots} onTake={takePhoto} /> : null}
            {step === 3 ? <InstallStep plan={plan} answers={answers} onChange={change} /> : null}
            {step === 4 ? <SummaryStep plan={plan} answers={answers} photos={photos} shots={shots} /> : null}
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
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => goTo(Math.max(1, step - 1))}
            disabled={step === 1}>
            {copy.back}
          </button>
          <button type="button" className="btn btn-primary" onClick={goNext}>
            {step === STEP_COUNT ? copy.send : copy.next}
          </button>
        </div>
      )}
    </div>
  );
}
