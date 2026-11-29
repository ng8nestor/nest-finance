import "./Wordmark.css";

// The nest wordmark, traced from the brand PNG into
// public/brand/nest-wordmark.svg. Drawn as a CSS mask filled with
// currentColor, so it takes the text colour of wherever it sits and the SVG
// stays one cached file. Pass `label` when the mark is the only name for its
// container; leave it out when the container is already labelled.
function Wordmark({ className = "", label }) {
  return (
    <span
      className={`wordmark ${className}`.trim()}
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
    />
  );
}

export default Wordmark;
