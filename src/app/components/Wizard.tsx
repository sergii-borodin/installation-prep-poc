"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  defaultAttachments,
  filledQuoteFields,
  machineFlags,
  parseTri,
  photosFor,
  pickMissingFields,
  readLaunch,
  type AttachmentId,
  type MissingField,
  type TriState,
} from "../lib/data";
import { useI18n } from "../i18n/i18n";
import { fill } from "../i18n/strings";
import {
  DoneStep,
  MachineStep,
  MissingStep,
  PhotosStep,
  type Shot,
} from "./ui";

const STEP_COUNT = 4;

export function Wizard({
  token,
  search,
  initialMissingFields,
}: {
  token: string;
  search: string;
  initialMissingFields: MissingField[];
}) {
  const mainRef = useRef<HTMLElement | null>(null);
  const launch = useMemo(() => {
    const fromQuery = readLaunch(search);
    return { ...fromQuery, quote: { ...fromQuery.quote, ref: token } };
  }, [token, search]);
  const { copy, lang, setLang } = useI18n();
  const [step, setStep] = useState(1);
  const [attachments, setAttachments] = useState(defaultAttachments);
  const [otherAttachments, setOtherAttachments] = useState("");
  const [antenna, setAntenna] = useState("");
  const [screen, setScreen] = useState("");
  const [correction, setCorrection] = useState("");
  const [shots, setShots] = useState<Record<string, Shot>>({});
  const [missingFields, setMissingFields] =
    useState<MissingField[]>(initialMissingFields);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [completedAt, setCompletedAt] = useState<string | null>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, left: 0 });
  }, [step]);

  const flags = machineFlags(launch.quote.machine);
  const quoteTilt = parseTri(launch.quote.tiltrotator);
  const tiltrotator = quoteTilt ?? attachments.tiltrotator;
  const photos = photosFor({
    swingBoom: flags.swingBoom,
    midi: flags.midi,
    tiltrotator,
    oldSystem: attachments.oldSystem,
  });
  const quoteFields = filledQuoteFields(launch.quote);

  function setAttachment(id: AttachmentId, value: TriState) {
    setAttachments((current) => ({ ...current, [id]: value }));
  }

  function takePhoto(id: string, file: File) {
    const url = URL.createObjectURL(file);
    setShots((current) => {
      const previous = current[id]?.url;
      if (previous) URL.revokeObjectURL(previous);
      return { ...current, [id]: { status: "done", url } };
    });
  }

  function removePhoto(id: string) {
    setShots((current) => {
      const previous = current[id]?.url;
      if (previous) URL.revokeObjectURL(previous);
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function skipPhoto(id: string) {
    setShots((current) => {
      const previous = current[id]?.url;
      if (previous) URL.revokeObjectURL(previous);
      return { ...current, [id]: { status: "skipped" } };
    });
  }

  function goNext() {
    setStep((current) => {
      const next = Math.min(STEP_COUNT, current + 1);
      if (next === STEP_COUNT) setCompletedAt(new Date().toISOString());
      return next;
    });
  }

  function startOver() {
    setShots((current) => {
      for (const shot of Object.values(current)) {
        if (shot.url) URL.revokeObjectURL(shot.url);
      }
      return {};
    });
    setAttachments(defaultAttachments());
    setOtherAttachments("");
    setAntenna("");
    setScreen("");
    setCorrection("");
    setMissingFields(pickMissingFields());
    setAnswers({});
    setChecks({});
    setCompletedAt(null);
    setStep(1);
  }

  return (
    <div className="app">
      <div className="top">
        <p className="banner">{copy.banner}</p>
        <header className="header">
          <div className="header-row">
            <h1>{copy.title}</h1>
            <p id="step-heading" aria-live="polite" aria-atomic="true">
              {fill(copy.step, { step, total: STEP_COUNT })}
            </p>
          </div>
          <div className="header-meta">
            <p className="quote-ref">
              {fill(copy.quoteRef, { ref: launch.quote.ref })}
            </p>
            <div
              className="lang-switch"
              role="group"
              aria-label={copy.language}>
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
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={STEP_COUNT}
            aria-valuenow={step}
            aria-labelledby="step-heading">
            <span style={{ width: `${(step / STEP_COUNT) * 100}%` }} />
          </div>
        </header>
      </div>

      <main ref={mainRef} className="main">
        {step === 1 ? (
          <MachineStep
            audience={launch.audience}
            fields={quoteFields}
            askTilt={quoteTilt === null}
            askAntenna={launch.quote.antenna.trim() === ""}
            askScreen={launch.quote.screen.trim() === ""}
            attachments={attachments}
            onAttachment={setAttachment}
            other={otherAttachments}
            onOther={setOtherAttachments}
            antenna={antenna}
            onAntenna={setAntenna}
            screen={screen}
            onScreen={setScreen}
            correction={correction}
            onCorrection={setCorrection}
          />
        ) : null}
        {step === 2 ? (
          <PhotosStep
            photos={photos}
            shots={shots}
            onTake={takePhoto}
            onRemove={removePhoto}
            onSkip={skipPhoto}
          />
        ) : null}
        {step === 3 ? (
          <MissingStep
            fields={missingFields}
            answers={answers}
            onAnswer={(id, value) => {
              setAnswers((current) => ({ ...current, [id]: value }));
            }}
            checks={checks}
            onCheck={(id, checked) => {
              setChecks((current) => ({ ...current, [id]: checked }));
            }}
          />
        ) : null}
        {step === 4 ? (
          <DoneStep
            quote={launch.quote}
            audience={launch.audience}
            lang={lang}
            attachments={attachments}
            tiltrotator={tiltrotator}
            other={otherAttachments}
            antenna={antenna}
            screen={screen}
            correction={correction}
            photos={photos}
            shots={shots}
            fields={missingFields}
            answers={answers}
            checks={checks}
            completedAt={completedAt}
            onStartOver={startOver}
          />
        ) : null}
      </main>

      <div className="bar">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setStep((current) => Math.max(1, current - 1))}
          disabled={step === 1}>
          {copy.back}
        </button>
        {step < STEP_COUNT ? (
          <button type="button" className="btn btn-primary" onClick={goNext}>
            {step === 3 ? copy.send : copy.next}
          </button>
        ) : null}
      </div>
    </div>
  );
}
