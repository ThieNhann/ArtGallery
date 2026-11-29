import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <section className="not-found">
      <h1>This wall is empty</h1>
      <p>The page you asked for is not part of the gallery.</p>
      <Link className="text-button" to="/">Return to the collection</Link>
    </section>
  );
}