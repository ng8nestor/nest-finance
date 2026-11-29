import { useEffect, useId, useRef, useState } from "react";

// Add and edit share one form, so the two can't drift apart. See
// docs/NOTES.md#n044.

// Controlled from the first render: every field exists as a string.
const BLANK = {
  name: "",
  issuer: "",
  balance: "",
  apr_pct: "",
  credit_limit: "",
  min_due: "",
  due_date: "",
};

// Stored row to form values: numbers to strings, null to "".
function toValues(card) {
  if (!card) return BLANK;

  return {
    name: card.name ?? "",
    issuer: card.issuer ?? "",
    balance: String(card.balance ?? ""),
    apr_pct: String(card.apr_pct ?? ""),
    credit_limit: String(card.credit_limit ?? ""),
    min_due: String(card.min_due ?? ""),
    // No conversion: a `date` column arrives as "YYYY-MM-DD", which is exactly
    // what <input type="date"> holds. null — a card with no due date — becomes
    // the empty field it should be.
    due_date: card.due_date ?? "",
  };
}

// Number("") is 0; a blank field must fail validation, not save as zero.
function toNumber(raw) {
  if (raw.trim() === "") return Number.NaN;
  return Number(raw);
}

// Mirrors the table's CHECK constraints so errors appear next to the field; the
// database still has the final say. See docs/NOTES.md#n048.
function validate(values) {
  const errors = {};

  if (values.name.trim() === "") {
    errors.name = "Give this card a name so you can tell it apart.";
  }

  const balance = toNumber(values.balance);
  if (Number.isNaN(balance)) {
    errors.balance = "Enter the balance as a number, like 1250.40.";
  } else if (balance < 0) {
    errors.balance = "A balance can't be less than zero.";
  }

  const apr = toNumber(values.apr_pct);
  if (Number.isNaN(apr)) {
    // Said as a percent, because that is how it is written on a statement and
    // how it is stored — 24.99 for 24.99%, never 0.2499.
    errors.apr_pct = "Enter the APR as a percent, like 24.99.";
  } else if (apr < 0 || apr > 99.999) {
    errors.apr_pct = "The APR has to be between 0 and 99.999.";
  }

  const limit = toNumber(values.credit_limit);
  if (Number.isNaN(limit)) {
    errors.credit_limit = "Enter the credit limit as a number, like 5000.";
  } else if (limit <= 0) {
    errors.credit_limit = "A credit limit has to be more than zero.";
  }

  const minDue = toNumber(values.min_due);
  if (Number.isNaN(minDue)) {
    errors.min_due = "Enter the minimum payment as a number, like 35.";
  } else if (minDue < 0) {
    errors.min_due = "A minimum payment can't be less than zero.";
  }

  // Due date is optional; only a non-empty value is checked.
  if (
    values.due_date.trim() !== "" &&
    Number.isNaN(Date.parse(values.due_date))
  ) {
    errors.due_date = "That isn't a date we can read. Write it as 2026-09-15.";
  }

  return errors;
}

// Label, input and error wired together (aria-invalid, aria-describedby) once,
// for all six fields.
function Field({ id, label, error, hint, children }) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="card-form__field">
      <label className="card-form__label" htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? errorId : hint ? hintId : undefined,
      })}
      {hint && !error && (
        <p className="card-form__hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="card-form__field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}

// `card` present means editing. onSubmit resolves to an error sentence or null.
function CardForm({ card, onSubmit, onCancel }) {
  const editing = Boolean(card);

  const [values, setValues] = useState(() => toValues(card));
  const [errors, setErrors] = useState({});
  // No field is marked wrong until the first submit. See docs/NOTES.md#n044.
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  // The one the server sent back, as opposed to the ones found here.
  const [serverError, setServerError] = useState(null);

  // Unique per instance, so the create form and an open edit form can be on the
  // page together without two elements sharing an id — which silently breaks
  // every label/input pairing on the second one.
  const formId = useId();
  const fieldId = (name) => `${formId}-${name}`;

  // The button that opened this form unmounted, so move focus into the form
  // rather than leave it on <body>.
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  function handleChange(name, value) {
    const next = { ...values, [name]: value };
    setValues(next);
    // Re-check only once the form has been submitted at least once: this is
    // what clears a message as its field is corrected, without raising one at
    // someone still typing.
    if (checked) setErrors(validate(next));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const found = validate(values);
    setErrors(found);
    setChecked(true);
    setServerError(null);

    // Stop here on a bad form. Nothing is sent, so nothing can half-save.
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);

    // Parsed exactly once, here, after the values are known to be numbers.
    // apr_pct goes across as typed: 24.99 stays 24.99. Nothing divides it.
    const message = await onSubmit({
      name: values.name,
      issuer: values.issuer,
      balance: Number(values.balance),
      apr_pct: Number(values.apr_pct),
      credit_limit: Number(values.credit_limit),
      min_due: Number(values.min_due),
      // Passed through as the string it is. cards.js turns an empty one into
      // null; there is no date object anywhere in this path, and so no zone for
      // one to be misread in.
      due_date: values.due_date,
    });

    if (message) {
      setServerError(message);
      setSubmitting(false);
      return;
    }

    // No cleanup on success on purpose: saving removes this form from the page,
    // so resetting state here would be tidying a component on its way out.
  }

  return (
    <form className="card-form" onSubmit={handleSubmit} noValidate>
      <h3 className="card-form__title">
        {editing ? "Edit card" : "Add a card"}
      </h3>

      <Field id={fieldId("name")} label="Name" error={errors.name}>
        {(props) => (
          <input
            {...props}
            ref={nameRef}
            className="input"
            name="name"
            type="text"
            autoComplete="off"
            value={values.name}
            onChange={(event) => handleChange("name", event.target.value)}
            disabled={submitting}
          />
        )}
      </Field>

      <Field
        id={fieldId("issuer")}
        label="Issuer"
        hint="Optional — the bank that issued the card."
        error={errors.issuer}
      >
        {(props) => (
          <input
            {...props}
            className="input"
            name="issuer"
            type="text"
            autoComplete="off"
            value={values.issuer}
            onChange={(event) => handleChange("issuer", event.target.value)}
            disabled={submitting}
          />
        )}
      </Field>

      {/* type=number for the keypad, inputMode=decimal for the iOS decimal
          point, step so cents aren't rejected. */}
      <div className="card-form__row">
        <Field id={fieldId("balance")} label="Balance" error={errors.balance}>
          {(props) => (
            <input
              {...props}
              className="input input--mono"
              name="balance"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={values.balance}
              onChange={(event) => handleChange("balance", event.target.value)}
              disabled={submitting}
            />
          )}
        </Field>

        <Field
          id={fieldId("credit_limit")}
          label="Credit limit"
          error={errors.credit_limit}
        >
          {(props) => (
            <input
              {...props}
              className="input input--mono"
              name="credit_limit"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={values.credit_limit}
              onChange={(event) =>
                handleChange("credit_limit", event.target.value)
              }
              disabled={submitting}
            />
          )}
        </Field>
      </div>

      <div className="card-form__row">
        <Field
          id={fieldId("apr_pct")}
          label="APR"
          hint="A percent, as written on your statement — 24.99 for 24.99%."
          error={errors.apr_pct}
        >
          {(props) => (
            <input
              {...props}
              className="input input--mono"
              name="apr_pct"
              type="number"
              inputMode="decimal"
              // Three decimals, matching numeric(6,3) on the column.
              step="0.001"
              min="0"
              max="99.999"
              value={values.apr_pct}
              onChange={(event) => handleChange("apr_pct", event.target.value)}
              disabled={submitting}
            />
          )}
        </Field>

        <Field
          id={fieldId("min_due")}
          label="Minimum due"
          error={errors.min_due}
        >
          {(props) => (
            <input
              {...props}
              className="input input--mono"
              name="min_due"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              value={values.min_due}
              onChange={(event) => handleChange("min_due", event.target.value)}
              disabled={submitting}
            />
          )}
        </Field>
      </div>

      <Field
        id={fieldId("due_date")}
        label="Due date"
        hint="Optional — when the next payment is due."
        error={errors.due_date}
      >
        {(props) => (
          <input
            {...props}
            className="input input--mono card-form__input--date"
            name="due_date"
            type="date"
            value={values.due_date}
            onChange={(event) => handleChange("due_date", event.target.value)}
            disabled={submitting}
          />
        )}
      </Field>

      {serverError && (
        <p className="card-form__error" role="alert">
          {serverError}
        </p>
      )}

      <div className="card-form__actions">
        <button
          className="button button--primary"
          type="submit"
          disabled={submitting}
        >
          {submitting ? "Saving…" : editing ? "Save changes" : "Add card"}
        </button>
        <button
          className="button button--secondary"
          type="button"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default CardForm;
