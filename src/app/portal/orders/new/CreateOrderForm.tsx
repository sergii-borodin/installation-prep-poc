"use client";
import { useActionState } from "react";
import { createOrder, type CreateOrderState } from "../../actions";
import { showFact } from "../../text";

type Props = {
  customers: { id: string; number: string; displayName: string }[];
  brands: string[];
  models: string[];
  tiltrotatorBrands: string[];
  weeks: string[];
};

const initial: CreateOrderState = { error: null };

export function CreateOrderForm({ customers, brands, models, tiltrotatorBrands, weeks }: Props) {
  const [state, action, pending] = useActionState(createOrder, initial);

  return (
    <form action={action} className="portal-stack portal-form">
      <section className="portal-card">
        <h2>Customer</h2>
        <div className="portal-grid">
          <label>
            Existing customer
            <select name="customerId" defaultValue="">
              <option value="">New customer…</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.displayName} ({customer.number})
                </option>
              ))}
            </select>
          </label>
          <label>
            Or new customer name
            <input type="text" name="newCustomer" placeholder="Fake company name" />
          </label>
        </div>
        <p className="portal-muted">No real customer names in test data.</p>
      </section>

      <section className="portal-card">
        <h2>Order decisions</h2>
        <p className="portal-muted">Decided at the quote stage. They set the price and choose the customer&apos;s questions and photos.</p>
        <div className="portal-grid">
          <Choice name="systemType" label="System" options={[["TWO_D", "2D"], ["THREE_D", "3D"]]} />
          <Choice name="screen" label="Screen" options={[["INCH_8", "8″"], ["INCH_10", "10″"]]} />
          <Choice name="antennaPosition" label="Antenna" options={[["CAB_ROOF", "Cab roof"], ["COUNTERWEIGHT", "Counterweight"]]} />
          <Choice name="tiltrotator" label="Tiltrotator" options={[["yes", "Yes"], ["no", "No"]]} />
          <Choice name="swingBoom" label="Swing boom" options={[["yes", "Yes"], ["no", "No"]]} />
        </div>
      </section>

      <section className="portal-card">
        <h2>Machine facts (optional)</h2>
        <p className="portal-muted">What sales learned at the quote. Leave empty if not known.</p>
        <div className="portal-grid">
          <label>
            Brand
            <input type="text" name="brand" list="brands" />
            <datalist id="brands">{brands.map((brand) => <option key={brand} value={brand} />)}</datalist>
          </label>
          <label>
            Model
            <input type="text" name="model" list="models" />
            <datalist id="models">{models.map((model) => <option key={model} value={model} />)}</datalist>
          </label>
          <label>
            Operating weight (t)
            <input type="text" name="operatingWeight" inputMode="decimal" placeholder="e.g. 21,5" />
          </label>
          <label>
            Year
            <input type="text" name="year" inputMode="numeric" placeholder="e.g. 2019" />
          </label>
          <label>
            AC on cab roof
            <select name="acOnRoof" defaultValue="">
              <option value="">Not known</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>
          <label>
            Tiltrotator brand (if tiltrotator)
            <input type="text" name="tiltrotatorBrand" list="tilt-brands" />
            <datalist id="tilt-brands">{tiltrotatorBrands.map((brand) => <option key={brand} value={brand} />)}</datalist>
          </label>
          <label>
            Machine location
            <select name="machineLocation" defaultValue="">
              <option value="">Not known</option>
              <option value="YARD">Customer&apos;s yard</option>
              <option value="SITE">On a site</option>
              <option value="DEALER">At a dealer</option>
            </select>
          </label>
          <label>
            Installation week
            <select name="installationWeek" defaultValue="">
              <option value="">Not known</option>
              {weeks.map((week) => (
                <option key={week} value={week}>
                  {showFact("installationWeek", week)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Internal note (staff only, never shown to the customer)
          <input type="text" name="internalNote" />
        </label>
      </section>

      <label className="portal-inline">
        <input type="checkbox" name="createLink" defaultChecked /> Create the customer link now
      </label>

      {state.error ? (
        <p className="portal-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <div>
        <button className="btn btn-primary" disabled={pending}>
          {pending ? "Creating…" : "Create order"}
        </button>
      </div>
    </form>
  );
}

function Choice({ name, label, options }: { name: string; label: string; options: [string, string][] }) {
  return (
    <fieldset className="portal-choice">
      <legend>{label}</legend>
      {options.map(([value, text]) => (
        <label key={value}>
          <input type="radio" name={name} value={value} required /> {text}
        </label>
      ))}
    </fieldset>
  );
}
