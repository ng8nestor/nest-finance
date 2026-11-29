import { Link } from "react-router-dom";
import "./NotFound.css";

function NotFound() {
  return (
    <main className="not-found">
      <p className="not-found__code">404</p>
      <h1 className="not-found__title">Page not found</h1>
      <p className="not-found__message">
        That URL doesn&rsquo;t match anything here.
      </p>
      <Link className="button button--secondary not-found__link" to="/">
        Back home
      </Link>
    </main>
  );
}

export default NotFound;
