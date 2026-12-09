import { useState } from "react";
import { CameraScreen, ExamplePhoto } from "./camera";
import {
  FEEDBACK_URL,
  checklistIds,
  nextStepIds,
  weekParts,
  type AttachmentId,
  type Audience,
  type ChecklistId,
  type MissingField,
  type MissingId,
  type NextStepId,
  type PhotoRequest,
  type Quote,
  type QuoteFieldId,
  type TriState,
  type WhereOption,
} from "../lib/data";
import { useI18n } from "../i18n/i18n";
import { fill, quoteLabel, type Copy, type Locale } from "../i18n/strings";

export type Shot = {
  status: "done" | "skipped";
  url?: string;
};

type AttachmentMap = Record<AttachmentId, TriState>;

type PhotoView = PhotoRequest & {
  title: string;
  tip: string;
  note?: string;
  reasonText?: string;
};

export function MachineStep({
  audience,
  fields,
  askTilt,
  askAntenna,
  askScreen,
  attachments,
  onAttachment,
  other,
  onOther,
  antenna,
  onAntenna,
  screen,
  onScreen,
  correction,
  onCorrection,
}: {
  audience: Audience;
  fields: { id: QuoteFieldId; value: string }[];
  askTilt: boolean;
  askAntenna: boolean;
  askScreen: boolean;
  attachments: AttachmentMap;
  onAttachment: (id: AttachmentId, value: TriState) => void;
  other: string;
  onOther: (value: string) => void;
  antenna: string;
  onAntenna: (value: string) => void;
  screen: string;
  onScreen: (value: string) => void;
  correction: string;
  onCorrection: (value: string) => void;
}) {
  const { copy } = useI18n();
  const [correctionOpen, setCorrectionOpen] = useState(correction.trim().length > 0);

  return (
    <section className="screen">
      <h2 aria-live="polite">{copy.headline}</h2>
      <p className="lede">{audience === "dealer" ? copy.introDealer : copy.introCustomer}</p>
      <p className="pill">{copy.incentive}</p>

      <article className="card stack">
        <h3>{copy.fromQuote}</h3>
        <ul className="kv">
          {fields.map((field) => (
            <li key={field.id}>
              <span className="k">{quoteFieldLabel(copy, field.id)}</span>
              <span className="v">{quoteLabel(copy, field.value)}</span>
            </li>
          ))}
        </ul>
        {correctionOpen ? (
          <div>
            <label className="field-label" htmlFor="correction">
              {copy.correctionLabel}
            </label>
            <textarea
              id="correction"
              rows={3}
              value={correction}
              onChange={(event) => onCorrection(event.target.value)}
            />
          </div>
        ) : (
          <button type="button" className="text-button" onClick={() => setCorrectionOpen(true)}>
            {copy.somethingWrong}
          </button>
        )}
      </article>

      <article className="card stack">
        <h3>{copy.attachments}</h3>
        {askTilt ? (
          <Segmented
            name="tiltrotator"
            label={copy.quoteTiltrotator}
            value={attachments.tiltrotator}
            onChange={(value) => onAttachment("tiltrotator", value)}
          />
        ) : null}
        <Segmented
          name="quickCoupler"
          label={copy.quickCoupler}
          value={attachments.quickCoupler}
          onChange={(value) => onAttachment("quickCoupler", value)}
        />
        <Segmented
          name="oldSystem"
          label={copy.oldSystem}
          value={attachments.oldSystem}
          onChange={(value) => onAttachment("oldSystem", value)}
        />
        {askAntenna ? (
          <div>
            <label className="field-label" htmlFor="antenna">
              {copy.quoteAntenna}
            </label>
            <input
              id="antenna"
              type="text"
              value={antenna}
              autoComplete="off"
              onChange={(event) => onAntenna(event.target.value)}
            />
          </div>
        ) : null}
        {askScreen ? (
          <div>
            <label className="field-label" htmlFor="screen-size">
              {copy.quoteScreen}
            </label>
            <input
              id="screen-size"
              type="text"
              value={screen}
              autoComplete="off"
              onChange={(event) => onScreen(event.target.value)}
            />
          </div>
        ) : null}
        <div>
          <label className="field-label" htmlFor="other-attachments">
            {copy.otherAttachments}
          </label>
          <input
            id="other-attachments"
            type="text"
            value={other}
            placeholder={copy.optional}
            autoComplete="off"
            onChange={(event) => onOther(event.target.value)}
          />
        </div>
      </article>
    </section>
  );
}

export function PhotosStep({
  photos,
  shots,
  onTake,
  onRemove,
  onSkip,
}: {
  photos: PhotoRequest[];
  shots: Record<string, Shot>;
  onTake: (id: string, file: File) => void;
  onRemove: (id: string) => void;
  onSkip: (id: string) => void;
}) {
  const { copy } = useI18n();
  const [openId, setOpenId] = useState<string | null>(null);
  const views = withCopy(photos, copy);
  const openPhoto = views.find((item) => item.id === openId) ?? null;

  return (
    <section className="screen">
      <h2 aria-live="polite">{copy.photosTitle}</h2>
      <p className="lede">{copy.photosLede}</p>
      <ul className="photo-list">
        {views.map((photo) => {
          const shot = shots[photo.id];
          const status = shot?.status ?? "todo";
          const url = shot?.status === "done" ? shot.url : undefined;
          return (
            <li key={photo.id} className="photo-block">
              <article className="card">
                <div className="photo-head">
                  <span className="photo-icon">
                    <IconCamera />
                  </span>
                  <h3>{photo.title}</h3>
                  <ExamplePhoto
                    src={photo.example}
                    alt=""
                    className="example-card"
                    fallback={copy.exampleComing}
                  />
                  <Status status={status} />
                </div>
                {photo.needed ? <span className="tag tag-needed">{copy.needed}</span> : null}
                <p className="tip">{photo.tip}</p>
                {photo.needed ? <p className="callout">{copy.sensorLine}</p> : null}
                {photo.note ? <p className="note">{photo.note}</p> : null}
                {photo.needed && status === "skipped" ? (
                  <p className="callout">{copy.sensorSkip}</p>
                ) : null}
                {url ? (
                  <img className="thumb" src={url} alt={fill(copy.photoAlt, { title: photo.title })} />
                ) : null}
                <div className="actions">
                  {url ? (
                    <>
                      <button type="button" className="btn btn-primary" onClick={() => setOpenId(photo.id)}>
                        {copy.retake}
                      </button>
                      <button type="button" className="btn btn-secondary" onClick={() => onRemove(photo.id)}>
                        {copy.remove}
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={() => setOpenId(photo.id)}>
                      {copy.takePhoto}
                    </button>
                  )}
                  <button type="button" className="btn btn-secondary" onClick={() => onSkip(photo.id)}>
                    {copy.skip}
                  </button>
                </div>
              </article>
              {photo.reasonText ? <p className="reason">{photo.reasonText}</p> : null}
            </li>
          );
        })}
      </ul>
      <p className="lede">{copy.photosStay}</p>
      {openPhoto ? (
        <CameraScreen
          photo={openPhoto}
          onClose={() => setOpenId(null)}
          onUse={(file) => {
            onTake(openPhoto.id, file);
            setOpenId(null);
          }}
        />
      ) : null}
    </section>
  );
}

export function MissingStep({
  fields,
  answers,
  onAnswer,
  checks,
  onCheck,
}: {
  fields: MissingField[];
  answers: Record<string, string>;
  onAnswer: (id: string, value: string) => void;
  checks: Record<string, boolean>;
  onCheck: (id: string, checked: boolean) => void;
}) {
  const { copy } = useI18n();

  return (
    <section className="screen">
      <h2 aria-live="polite">{copy.missingTitle}</h2>
      <div className="stack">
        <h3 className="section-title">{copy.salesLeft}</h3>
        {fields.map((field) => {
          const inputId = `missing-${field.id}`;
          return (
            <article key={field.id} className="card">
              <div className="field-head">
                <label htmlFor={inputId}>{missingLabel(copy, field.id)}</label>
                <span className="tag">{copy.missingTag}</span>
              </div>
              <MissingControl
                id={inputId}
                field={field}
                value={answers[field.id] ?? ""}
                onAnswer={onAnswer}
              />
            </article>
          );
        })}
      </div>

      <div className="stack">
        <h3 className="section-title">{copy.beforeVisit}</h3>
        <div className="card">
          <ul className="checks">
            {checklistIds.map((item) => (
              <li key={item}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={checks[item] ?? false}
                    onChange={(event) => onCheck(item, event.target.checked)}
                  />
                  <span>{checkLabel(copy, item)}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function DoneStep({
  quote,
  audience,
  lang,
  attachments,
  tiltrotator,
  other,
  antenna,
  screen,
  correction,
  photos,
  shots,
  fields,
  answers,
  checks,
  completedAt,
  onStartOver,
}: {
  quote: Quote;
  audience: Audience;
  lang: Locale;
  attachments: AttachmentMap;
  tiltrotator: TriState;
  other: string;
  antenna: string;
  screen: string;
  correction: string;
  photos: PhotoRequest[];
  shots: Record<string, Shot>;
  fields: MissingField[];
  answers: Record<string, string>;
  checks: Record<string, boolean>;
  completedAt: string | null;
  onStartOver: () => void;
}) {
  const { copy } = useI18n();
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const views = withCopy(photos, copy);
  const taken = views.flatMap((photo) => {
    const shot = shots[photo.id];
    if (shot?.status === "done" && shot.url) {
      return [{ id: photo.id, title: photo.title, url: shot.url }];
    }
    return [];
  });
  const answered = fields.flatMap((field) => {
    const value = (answers[field.id] ?? "").trim();
    if (!value) return [];
    return [{ id: field.id, label: missingLabel(copy, field.id), value: answerText(copy, field, value) }];
  });
  const checkedCount = checklistIds.filter((item) => checks[item]).length;
  const otherValue = other.trim();
  const record = buildRecord({
    copy,
    lang,
    quote,
    audience,
    attachments,
    tiltrotator,
    other,
    antenna,
    screen,
    correction,
    photos: views,
    shots,
    fields,
    answers,
    checks,
    completedAt,
  });

  async function copyJson() {
    try {
      await writeClipboard(JSON.stringify(record.json, null, 2));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section className="screen">
      <div className="thanks">
        <div className="thanks-icon" aria-hidden="true">
          <IconCheck large />
        </div>
        <h2 aria-live="polite">{copy.thanks}</h2>
      </div>
      <p className="pill">{copy.incentiveDone}</p>

      <article className="card summary-card">
        <h3>{copy.summary}</h3>
        <div className="summary-block">
          <h3>{copy.machine}</h3>
          <p className="summary-value">{quoteLabel(copy, quote.machine)}</p>
        </div>
        <div className="summary-block">
          <h3>{copy.attachments}</h3>
          <ul className="kv">
            <li>
              <span className="k">{copy.quoteTiltrotator}</span>
              <span className="v">{triText(copy, tiltrotator)}</span>
            </li>
            <li>
              <span className="k">{copy.quickCoupler}</span>
              <span className="v">{triText(copy, attachments.quickCoupler)}</span>
            </li>
            <li>
              <span className="k">{copy.oldSystem}</span>
              <span className="v">{triText(copy, attachments.oldSystem)}</span>
            </li>
            {otherValue ? (
              <li>
                <span className="k">{copy.otherAttachments}</span>
                <span className="v">{otherValue}</span>
              </li>
            ) : null}
          </ul>
        </div>
        <div className="summary-block">
          <h3>{copy.photos}</h3>
          <p className="summary-value">
            {fill(copy.photosTaken, { taken: taken.length, total: views.length })}
          </p>
          {taken.length > 0 ? (
            <ul className="thumbs">
              {taken.map((photo) => (
                <li key={photo.id}>
                  <img src={photo.url} alt={fill(copy.photoAlt, { title: photo.title })} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="summary-block">
          <h3>{copy.answeredMissing}</h3>
          {answered.length > 0 ? (
            <ul className="kv">
              {answered.map((field) => (
                <li key={field.id}>
                  <span className="k">{field.label}</span>
                  <span className="v">{field.value}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="lede">{copy.noneAnswered}</p>
          )}
        </div>
        <div className="summary-block">
          <h3>{copy.checklist}</h3>
          <p className="summary-value">
            {fill(copy.checkedCount, { checked: checkedCount, total: checklistIds.length })}
          </p>
        </div>
      </article>

      <details className="card record">
        <summary>{copy.recordTitle}</summary>
        <div className="record-body">
          <p className="lede">{copy.recordExample}</p>
          {record.sections.map((section) => (
            <div key={section.title} className="summary-block">
              <h3>{section.title}</h3>
              <ul className="kv">
                {section.rows.map((row) => (
                  <li key={row.label}>
                    <span className="k">{row.label}</span>
                    <span className="v">{row.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="lede">{copy.recordCloud}</p>
          <button type="button" className="btn btn-secondary" onClick={() => void copyJson()}>
            {copyState === "copied" ? copy.copied : copy.copyJson}
          </button>
          <p className="callout" aria-live="polite">
            {copyState === "failed" ? copy.copyFailed : ""}
          </p>
        </div>
      </details>

      <article className="card">
        <h3>{copy.whatNext}</h3>
        <ol className="next-steps">
          {nextStepIds.map((item) => (
            <li key={item}>{nextStepLabel(copy, item)}</li>
          ))}
        </ol>
      </article>

      <div className="stack">
        <button type="button" className="btn btn-primary" onClick={onStartOver}>
          {copy.startOver}
        </button>
        {FEEDBACK_URL ? (
          <a className="btn btn-secondary" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
            {copy.feedback}
          </a>
        ) : null}
      </div>
    </section>
  );
}

function withCopy(photos: PhotoRequest[], copy: Copy): PhotoView[] {
  return photos.map((photo) => {
    const text = copy.photosText[photo.id];
    return {
      ...photo,
      title: text.title,
      tip: text.tip,
      note: "note" in text ? text.note : undefined,
      reasonText: photo.reason ? copy.reasons[photo.reason] : undefined,
    };
  });
}

function buildRecord(input: {
  copy: Copy;
  lang: Locale;
  quote: Quote;
  audience: Audience;
  attachments: AttachmentMap;
  tiltrotator: TriState;
  other: string;
  antenna: string;
  screen: string;
  correction: string;
  photos: PhotoView[];
  shots: Record<string, Shot>;
  fields: MissingField[];
  answers: Record<string, string>;
  checks: Record<string, boolean>;
  completedAt: string | null;
}): {
  sections: { title: string; rows: { label: string; value: string }[] }[];
  json: Record<string, unknown>;
} {
  const { copy } = input;
  const sensor = input.photos.find((photo) => photo.id === "rotation-sensor");
  const sensorShot = sensor ? input.shots[sensor.id] : undefined;
  const sensorStatus = !sensor
    ? copy.notNeeded
    : sensorShot?.status === "done"
      ? copy.statusTaken
      : sensorShot?.status === "skipped"
        ? copy.statusSkipped
        : copy.statusNotTaken;
  const when = input.completedAt
    ? new Date(input.completedAt).toLocaleString(input.lang === "da" ? "da-DK" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";
  const antenna = input.quote.antenna.trim() || input.antenna.trim();
  const screen = input.quote.screen.trim() || input.screen.trim();
  const correction = input.correction.trim();

  const orderRows = [
    { label: copy.recordQuote, value: input.quote.ref },
    { label: copy.recordRecipient, value: input.audience === "dealer" ? copy.dealer : copy.customer },
    { label: copy.language, value: input.lang === "da" ? copy.languageDanish : copy.languageEnglish },
    { label: copy.machine, value: quoteLabel(copy, input.quote.machine) },
  ];
  if (correction) orderRows.push({ label: copy.recordCorrection, value: correction });
  if (antenna) orderRows.push({ label: copy.quoteAntenna, value: quoteLabel(copy, antenna) });
  if (screen) orderRows.push({ label: copy.quoteScreen, value: quoteLabel(copy, screen) });

  const attachmentRows = [
    { label: copy.quoteTiltrotator, value: triText(copy, input.tiltrotator) },
    { label: copy.recordSensor, value: sensorStatus },
    { label: copy.quickCoupler, value: triText(copy, input.attachments.quickCoupler) },
    { label: copy.oldSystem, value: triText(copy, input.attachments.oldSystem) },
    { label: copy.otherAttachments, value: input.other.trim() || copy.none },
  ];

  const photoRows = input.photos.map((photo) => {
    const shot = input.shots[photo.id];
    const status =
      shot?.status === "done" ? copy.statusTaken : shot?.status === "skipped" ? copy.statusSkipped : copy.statusNotTaken;
    return { label: photo.title, value: status };
  });

  const answerRows = input.fields.map((field) => {
    const value = (input.answers[field.id] ?? "").trim();
    return {
      label: missingLabel(copy, field.id),
      value: value ? answerText(copy, field, value) : copy.notAnswered,
    };
  });

  const ticked = checklistIds.filter((item) => input.checks[item]).map((item) => checkLabel(copy, item));
  const checklistRows =
    ticked.length > 0 ? ticked.map((item) => ({ label: item, value: copy.statusDone })) : [{ label: copy.none, value: copy.none }];

  const completedRows = [{ label: copy.recordCompleted, value: when }];

  const sections = [
    { title: copy.recordQuote, rows: orderRows },
    { title: copy.attachments, rows: attachmentRows },
    { title: copy.photos, rows: photoRows },
    { title: copy.recordAnswers, rows: answerRows },
    { title: copy.recordChecklist, rows: checklistRows },
    { title: copy.recordCompleted, rows: completedRows },
  ];

  const json = {
    [copy.recordQuote]: input.quote.ref,
    [copy.recordRecipient]: input.audience === "dealer" ? copy.dealer : copy.customer,
    [copy.language]: input.lang === "da" ? copy.languageDanish : copy.languageEnglish,
    [copy.machine]: quoteLabel(copy, input.quote.machine),
    ...(correction ? { [copy.recordCorrection]: correction } : {}),
    ...(antenna ? { [copy.quoteAntenna]: quoteLabel(copy, antenna) } : {}),
    ...(screen ? { [copy.quoteScreen]: quoteLabel(copy, screen) } : {}),
    [copy.attachments]: Object.fromEntries(attachmentRows.map((row) => [row.label, row.value])),
    [copy.photos]: photoRows.map((row) => ({ title: row.label, status: row.value })),
    [copy.recordAnswers]: answerRows.map((row) => ({ question: row.label, answer: row.value })),
    [copy.recordChecklist]: ticked,
    [copy.recordCompleted]: when,
  };

  return { sections, json };
}

async function writeClipboard(text: string): Promise<void> {
  try {
    if (!navigator.clipboard?.writeText) throw new Error("unavailable");
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.fontSize = "16px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    if (!ok) throw new Error("copy failed");
  }
}

function Segmented({
  name,
  label,
  value,
  onChange,
}: {
  name: string;
  label: string;
  value: TriState;
  onChange: (value: TriState) => void;
}) {
  const { copy } = useI18n();
  const choices: { value: TriState; label: string }[] = [
    { value: "yes", label: copy.yes },
    { value: "no", label: copy.no },
    { value: "not-sure", label: copy.notSure },
  ];

  return (
    <fieldset className="segment-field">
      <legend>{label}</legend>
      <div className="segment">
        {choices.map((choice) => {
          const selected = value === choice.value;
          return (
            <label key={choice.value} className={selected ? "segment-option is-selected" : "segment-option"}>
              <input
                type="radio"
                name={name}
                value={choice.value}
                checked={selected}
                onChange={() => onChange(choice.value)}
              />
              {choice.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function MissingControl({
  id,
  field,
  value,
  onAnswer,
}: {
  id: string;
  field: MissingField;
  value: string;
  onAnswer: (id: string, value: string) => void;
}) {
  const { copy } = useI18n();

  if (field.kind === "choice") {
    return (
      <select id={id} value={value} onChange={(event) => onAnswer(field.id, event.target.value)}>
        <option value="">{copy.chooseOne}</option>
        {field.options.map((option) => (
          <option key={option} value={option}>
            {whereLabel(copy, option)}
          </option>
        ))}
      </select>
    );
  }

  if (field.kind === "number") {
    return (
      <input
        id={id}
        type="number"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onAnswer(field.id, event.target.value)}
      />
    );
  }

  if (field.kind === "week") {
    return (
      <input
        id={id}
        type="week"
        autoComplete="off"
        value={value}
        onChange={(event) => onAnswer(field.id, event.target.value)}
      />
    );
  }

  return (
    <input
      id={id}
      type="text"
      autoComplete="off"
      value={value}
      onChange={(event) => onAnswer(field.id, event.target.value)}
    />
  );
}

function Status({ status }: { status: "todo" | "done" | "skipped" }) {
  const { copy } = useI18n();
  if (status === "done") {
    return (
      <span className="status status-done">
        <IconCheck />
        {copy.statusDone}
      </span>
    );
  }
  if (status === "skipped") {
    return (
      <span className="status status-skipped">
        <IconMinus />
        {copy.statusSkipped}
      </span>
    );
  }
  return (
    <span className="status status-todo">
      <IconCircle />
      {copy.statusTodo}
    </span>
  );
}

function triText(copy: Copy, value: TriState): string {
  if (value === "yes") return copy.yes;
  if (value === "no") return copy.no;
  return copy.notSure;
}

function quoteFieldLabel(copy: Copy, id: QuoteFieldId): string {
  switch (id) {
    case "machine":
      return copy.quoteMachine;
    case "tiltrotator":
      return copy.quoteTiltrotator;
    case "antenna":
      return copy.quoteAntenna;
    case "screen":
      return copy.quoteScreen;
    default: {
      const neverId: never = id;
      return neverId;
    }
  }
}

function missingLabel(copy: Copy, id: MissingId): string {
  switch (id) {
    case "year":
      return copy.missingYear;
    case "where":
      return copy.missingWhere;
    case "who":
      return copy.missingWho;
    case "week":
      return copy.missingWeek;
    case "tiltBrand":
      return copy.missingTiltBrand;
    default: {
      const neverId: never = id;
      return neverId;
    }
  }
}

function whereLabel(copy: Copy, id: WhereOption): string {
  switch (id) {
    case "yard":
      return copy.whereYard;
    case "site":
      return copy.whereSite;
    case "dealer":
      return copy.whereDealer;
    default: {
      const neverId: never = id;
      return neverId;
    }
  }
}

function answerText(copy: Copy, field: MissingField, value: string): string {
  if (field.kind === "choice") {
    if (value === "yard" || value === "site" || value === "dealer") return whereLabel(copy, value);
    return value;
  }
  if (field.kind === "week") {
    const parts = weekParts(value);
    if (parts) return fill(copy.weekValue, parts);
  }
  return value;
}

function checkLabel(copy: Copy, id: ChecklistId): string {
  switch (id) {
    case "battery":
      return copy.checkBattery;
    case "fuel":
      return copy.checkFuel;
    case "cab":
      return copy.checkCab;
    case "parked":
      return copy.checkParked;
    default: {
      const neverId: never = id;
      return neverId;
    }
  }
}

function nextStepLabel(copy: Copy, id: NextStepId): string {
  switch (id) {
    case "kit":
      return copy.nextKit;
    case "briefing":
      return copy.nextBriefing;
    case "date":
      return copy.nextDate;
    default: {
      const neverId: never = id;
      return neverId;
    }
  }
}

function IconCamera() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 8h3.2l1.6-2h6.4l1.6 2H20v11H4V8z" />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  );
}

function IconCheck({ large = false }: { large?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={large ? "icon-large" : undefined}>
      <path d="M5 12.5 10 17.5 19 7.5" />
    </svg>
  );
}

function IconCircle() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
    </svg>
  );
}

function IconMinus() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 12h12" />
    </svg>
  );
}
