"use client";
import { useState, type ReactNode } from "react";
import { CameraScreen, ExamplePhoto } from "./camera";
import {
  FEEDBACK_URL,
  brands,
  checklistIds,
  machineLocations,
  modelsByBrand,
  nextStepIds,
  parseWeight,
  tiltrotatorBrands,
  weekParts,
  type Answers,
  type Audience,
  type MachineLocation,
  type PhotoRequest,
  type Plan,
  type TriState,
  type YesNo,
} from "../lib/data";
import { useI18n } from "../i18n/i18n";
import { fill, type Copy } from "../i18n/strings";

/**
 * A photo for one slot. `url` is a preview on this phone while uploading,
 * or our photo route once saved. Only "saved" photos count as taken.
 */
export type Shot = { url: string; state: ShotState };
export type ShotState = "uploading" | "saved" | "failed";

type OnChange = (patch: Partial<Answers>) => void;

// ---------------------------------------------------------------------------
// Step 1: machine facts. Known values are pre-filled for the customer to check.

export function MachineStep({
  audience,
  plan,
  answers,
  onChange,
}: {
  audience: Audience;
  plan: Plan;
  answers: Answers;
  onChange: OnChange;
}) {
  const { copy } = useI18n();
  const known = plan.known;
  const models = modelsByBrand[answers.brand] ?? [];

  return (
    <section className="screen">
      <p className="kicker">{copy.greeting}</p>
      <h2 aria-live="polite">{copy.headline}</h2>
      <p className="lede">{audience === "dealer" ? copy.introDealer : copy.introCustomer}</p>

      <article className="card stack">
        <div>
          <h3>{copy.machineTitle}</h3>
          <p className="lede">{copy.machineLede}</p>
        </div>

        <Field id="brand" label={copy.brand} known={known.brand !== null} value={answers.brand}>
          <ChoiceWithOther
            id="brand"
            options={brands}
            value={answers.brand}
            onChange={(brand) => onChange({ brand, model: "" })}
          />
        </Field>

        <Field id="model" label={copy.model} known={known.model !== null} value={answers.model}>
          {models.length > 0 ? (
            <ChoiceWithOther
              key={answers.brand}
              id="model"
              options={models}
              value={answers.model}
              onChange={(model) => onChange({ model })}
            />
          ) : (
            <input
              id="model"
              type="text"
              autoComplete="off"
              value={answers.model}
              onChange={(event) => onChange({ model: event.target.value })}
            />
          )}
        </Field>

        <Field id="operatingWeight" label={copy.operatingWeight} known={known.operatingWeight !== null} value={answers.operatingWeight}>
          <input
            id="operatingWeight"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder={copy.weightHint}
            value={answers.operatingWeight}
            onChange={(event) => onChange({ operatingWeight: event.target.value })}
          />
        </Field>

        <Field id="year" label={copy.year} known={known.year !== null} value={answers.year}>
          <input
            id="year"
            type="text"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            placeholder={copy.yearHint}
            value={answers.year}
            onChange={(event) => onChange({ year: event.target.value })}
          />
        </Field>

        <Segmented<YesNo>
          name="acOnRoof"
          label={copy.acOnRoof}
          known={known.acOnRoof !== null}
          value={answers.acOnRoof}
          options={[
            { value: "yes", label: copy.yes },
            { value: "no", label: copy.no },
          ]}
          onChange={(acOnRoof) => onChange({ acOnRoof })}
        />

        {plan.askTiltrotatorBrand ? (
          <Field id="tiltrotatorBrand" label={copy.tiltrotatorBrand} known={known.tiltrotatorBrand !== null} value={answers.tiltrotatorBrand}>
            <ChoiceWithOther
              id="tiltrotatorBrand"
              options={tiltrotatorBrands}
              value={answers.tiltrotatorBrand}
              onChange={(tiltrotatorBrand) => onChange({ tiltrotatorBrand })}
            />
          </Field>
        ) : null}

        <Segmented<TriState>
          name="oldSystem"
          label={copy.oldSystem}
          known={false}
          value={answers.oldSystem}
          options={[
            { value: "yes", label: copy.yes },
            { value: "no", label: copy.no },
            { value: "not-sure", label: copy.notSure },
          ]}
          onChange={(oldSystem) => onChange({ oldSystem })}
        />
      </article>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Step 2: photos. All required, one per slot, a retake replaces it.

/** The printable measuring mark, offered with the left-side photo (made by `npm run mark:pdf`). */
const MARK_PDF = "/measuring-mark.pdf";

export function PhotosStep({
  photos,
  shots,
  onTake,
  onRetry,
}: {
  photos: PhotoRequest[];
  shots: Record<string, Shot>;
  onTake: (id: string, file: File) => void;
  onRetry: (id: string) => void;
}) {
  const { copy } = useI18n();
  const [openId, setOpenId] = useState<string | null>(null);
  const openPhoto = photos.find((photo) => photo.id === openId) ?? null;

  return (
    <section className="screen">
      <h2 aria-live="polite">{copy.photosTitle}</h2>
      <p className="lede">{copy.photosLede}</p>
      <ul className="photo-list">
        {photos.map((photo) => {
          const text = copy.photosText[photo.id];
          const shot = shots[photo.id];
          const url = shot?.url;
          return (
            <li key={photo.id} className="photo-block">
              <article className="card">
                <div className="photo-head">
                  <span className="photo-icon">
                    <IconCamera />
                  </span>
                  <h3>{text.title}</h3>
                  <ExamplePhoto src={photo.example} alt="" className="example-card" fallback={copy.exampleComing} />
                  <Status state={shot?.state ?? "todo"} />
                </div>
                <p className="tip">{text.tip}</p>
                {photo.id === "side-left" ? (
                  <p className="tip mark-hint">
                    {copy.markHint}{" "}
                    <a href={MARK_PDF} target="_blank" rel="noreferrer">
                      {copy.markLink}
                    </a>
                  </p>
                ) : null}
                {url ? <img className="thumb" src={url} alt={fill(copy.photoAlt, { title: text.title })} /> : null}
                <div className="actions">
                  {shot?.state === "failed" ? (
                    <button type="button" className="btn btn-primary" onClick={() => onRetry(photo.id)}>
                      {copy.tryAgain}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={url ? "btn btn-secondary" : "btn btn-primary"}
                    onClick={() => setOpenId(photo.id)}>
                    {url ? copy.retake : copy.takePhoto}
                  </button>
                </div>
              </article>
              {photo.becauseCatD6 ? <p className="reason">{copy.becauseCatD6}</p> : null}
            </li>
          );
        })}
      </ul>
      {openPhoto ? (
        <CameraScreen
          photo={{ ...openPhoto, title: copy.photosText[openPhoto.id].title }}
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

// ---------------------------------------------------------------------------
// Step 3: installation, contact on site and the readiness checklist.

export function InstallStep({
  plan,
  answers,
  onChange,
}: {
  plan: Plan;
  answers: Answers;
  onChange: OnChange;
}) {
  const { copy } = useI18n();

  return (
    <section className="screen">
      <h2 aria-live="polite">{copy.installTitle}</h2>

      {plan.askMachineLocation || plan.askInstallationWeek ? (
        <article className="card stack">
          {plan.askMachineLocation ? (
            <Field id="machineLocation" label={copy.machineLocation} known={false} value={answers.machineLocation}>
              <select
                id="machineLocation"
                value={answers.machineLocation}
                onChange={(event) => onChange({ machineLocation: event.target.value as MachineLocation | "" })}>
                <option value="">{copy.chooseOne}</option>
                {machineLocations.map((location) => (
                  <option key={location} value={location}>
                    {copy.locations[location]}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          {plan.askInstallationWeek ? (
            <Field id="installationWeek" label={copy.installationWeek} known={false} value={answers.installationWeek}>
              <select
                id="installationWeek"
                value={answers.installationWeek}
                onChange={(event) => onChange({ installationWeek: event.target.value })}>
                <option value="">{copy.chooseOne}</option>
                {plan.weekOptions.map((week) => {
                  const parts = weekParts(week);
                  return (
                    <option key={week} value={week}>
                      {parts ? fill(copy.weekValue, parts) : week}
                    </option>
                  );
                })}
              </select>
            </Field>
          ) : null}
        </article>
      ) : null}

      <article className="card stack">
        <h3>{copy.contactTitle}</h3>
        <Field id="contactName" label={copy.contactName} known={false} value={answers.contactName}>
          <input
            id="contactName"
            type="text"
            autoComplete="given-name"
            value={answers.contactName}
            onChange={(event) => onChange({ contactName: event.target.value })}
          />
        </Field>
        <Field id="contactPhone" label={copy.contactPhone} known={false} value={answers.contactPhone}>
          <input
            id="contactPhone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={answers.contactPhone}
            onChange={(event) => onChange({ contactPhone: event.target.value })}
          />
        </Field>
      </article>

      <div className="stack">
        <h3 className="section-title">{copy.beforeVisit}</h3>
        <p className="lede">{copy.checklistHint}</p>
        <div className="card">
          <ul className="checks">
            {checklistIds.map((item) => (
              <li key={item}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={answers.checklist[item]}
                    onChange={(event) =>
                      onChange({ checklist: { ...answers.checklist, [item]: event.target.checked } })
                    }
                  />
                  <span>{copy.checks[item]}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Step 4: summary before sending.

export function SummaryStep({
  plan,
  answers,
  photos,
  shots,
  onChange,
}: {
  plan: Plan;
  answers: Answers;
  photos: PhotoRequest[];
  shots: Record<string, Shot>;
  onChange: (patch: Partial<Answers>) => void;
}) {
  const { copy } = useI18n();
  const weight = parseWeight(answers.operatingWeight);
  const week = weekParts(answers.installationWeek);
  const taken = photos.flatMap((photo) => {
    const url = shots[photo.id]?.url;
    return url ? [{ id: photo.id, title: copy.photosText[photo.id].title, url }] : [];
  });
  const checked = checklistIds.filter((item) => answers.checklist[item]).length;

  const machineRows: [string, string][] = [
    [copy.brand, answers.brand],
    [copy.model, answers.model],
    [copy.operatingWeight, weight === null ? "" : answers.operatingWeight.trim()],
    [copy.year, answers.year],
    [copy.acOnRoof, yesNoText(copy, answers.acOnRoof)],
    ...(plan.askTiltrotatorBrand ? [[copy.tiltrotatorBrand, answers.tiltrotatorBrand] as [string, string]] : []),
    [copy.oldSystem, yesNoText(copy, answers.oldSystem)],
  ];
  const installRows: [string, string][] = [
    ...(plan.askMachineLocation
      ? [[copy.machineLocation, answers.machineLocation ? copy.locations[answers.machineLocation] : ""] as [string, string]]
      : []),
    ...(plan.askInstallationWeek
      ? [[copy.installationWeek, week ? fill(copy.weekValue, week) : ""] as [string, string]]
      : []),
  ];
  // Its own block, so the name is not read as the person who filled in the form.
  const contactRows: [string, string][] = [
    [copy.contactName, answers.contactName],
    [copy.contactPhone, answers.contactPhone],
  ];

  return (
    <section className="screen">
      <h2 aria-live="polite">{copy.summaryTitle}</h2>
      <p className="lede">{copy.summaryLede}</p>
      <article className="card summary-card">
        <SummaryBlock title={copy.machine} rows={machineRows} empty={copy.notAnswered} />
        <div className="summary-block">
          <h3>{copy.photos}</h3>
          <p className="summary-value">{fill(copy.photosTaken, { taken: taken.length, total: photos.length })}</p>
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
        {installRows.length > 0 ? (
          <SummaryBlock title={copy.installation} rows={installRows} empty={copy.notAnswered} />
        ) : null}
        <SummaryBlock title={copy.contactTitle} rows={contactRows} empty={copy.notAnswered} />
        <div className="summary-block">
          <h3>{copy.checklist}</h3>
          <p className="summary-value">{fill(copy.checkedCount, { checked, total: checklistIds.length })}</p>
        </div>
      </article>
      <article className="card stack">
        <h3>{copy.filledByTitle}</h3>
        <p className="lede">{copy.filledByHint}</p>
        <Field id="filledBy" label={copy.filledByName} known={false} value={answers.filledBy}>
          <input
            id="filledBy"
            type="text"
            autoComplete="given-name"
            value={answers.filledBy}
            onChange={(event) => onChange({ filledBy: event.target.value })}
          />
        </Field>
      </article>
    </section>
  );
}

// ---------------------------------------------------------------------------
// After sending.

export function DoneScreen() {
  const { copy } = useI18n();
  return (
    <section className="screen">
      <div className="thanks">
        <div className="thanks-icon" aria-hidden="true">
          <IconCheck large />
        </div>
        <h2 aria-live="polite">{copy.thanks}</h2>
      </div>
      <article className="card">
        <h3>{copy.whatNext}</h3>
        <ol className="next-steps">
          {nextStepIds.map((item) => (
            <li key={item}>{copy.nextSteps[item]}</li>
          ))}
        </ol>
      </article>
      {FEEDBACK_URL ? (
        <a className="btn btn-secondary" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
          {copy.feedback}
        </a>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Building blocks.

function Field({
  id,
  label,
  known,
  value,
  children,
}: {
  id: string;
  label: string;
  known: boolean;
  value: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="field-head">
        <label htmlFor={id}>{label}</label>
        <FieldTag known={known} empty={value.trim() === ""} />
      </div>
      {children}
    </div>
  );
}

/** "Please check" for values sales knew; "Missing" only while still empty. */
function FieldTag({ known, empty }: { known: boolean; empty: boolean }) {
  const { copy } = useI18n();
  if (known) return <span className="tag tag-known">{copy.tagKnown}</span>;
  if (empty) return <span className="tag">{copy.tagMissing}</span>;
  return null;
}

const OTHER = "__other";

/** A list of options with "Other – write it" last, which opens a text box. */
function ChoiceWithOther({
  id,
  options,
  value,
  onChange,
}: {
  id: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  const { copy } = useI18n();
  const [otherOpen, setOtherOpen] = useState(value !== "" && !options.includes(value));
  const selected = otherOpen ? OTHER : value;

  return (
    <div className="stack-tight">
      <select
        id={id}
        value={selected}
        onChange={(event) => {
          const next = event.target.value;
          if (next === OTHER) {
            setOtherOpen(true);
            onChange("");
          } else {
            setOtherOpen(false);
            onChange(next);
          }
        }}>
        <option value="">{copy.chooseOne}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
        <option value={OTHER}>{copy.other}</option>
      </select>
      {otherOpen ? (
        <input
          type="text"
          aria-label={copy.other}
          autoComplete="off"
          placeholder={copy.otherPlaceholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : null}
    </div>
  );
}

function Segmented<T extends string>({
  name,
  label,
  known,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  known: boolean;
  value: T | "";
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="segment-field">
      <div className="field-head">
        <legend>{label}</legend>
        <FieldTag known={known} empty={value === ""} />
      </div>
      <div className="segment">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <label key={option.value} className={selected ? "segment-option is-selected" : "segment-option"}>
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
              />
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function SummaryBlock({ title, rows, empty }: { title: string; rows: [string, string][]; empty: string }) {
  return (
    <div className="summary-block">
      <h3>{title}</h3>
      <ul className="kv">
        {rows.map(([label, value]) => (
          <li key={label}>
            <span className="k">{label}</span>
            <span className="v">{value.trim() || empty}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Status({ state }: { state: ShotState | "todo" }) {
  const { copy } = useI18n();
  if (state === "uploading") {
    return <span className="status status-todo">{copy.statusUploading}</span>;
  }
  if (state === "failed") {
    return <span className="status status-failed">{copy.statusFailed}</span>;
  }
  return state === "saved" ? (
    <span className="status status-done">
      <IconCheck />
      {copy.statusDone}
    </span>
  ) : (
    <span className="status status-todo">
      <IconCircle />
      {copy.statusTodo}
    </span>
  );
}

function yesNoText(copy: Copy, value: TriState | ""): string {
  if (value === "yes") return copy.yes;
  if (value === "no") return copy.no;
  if (value === "not-sure") return copy.notSure;
  return "";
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
