import { Link } from 'react-router-dom';

export function Artist() {
  return (
    <div className="artist-page">
      <section className="artist-intro" aria-labelledby="artist-title">
        <p className="artist-intro__label">One artist</p>
        <h1 id="artist-title">Demo Artist</h1>
        <p className="artist-intro__bio">
          A sample collection of original paintings created for the Art Gallery demo.
        </p>
      </section>
      <section className="artist-notes" aria-label="Gallery notes">
        <div>
          <h2>Original, physical work</h2>
          <p>
            Each painting in the catalog is a single physical object. Once a work has an owner,
            it leaves the available collection.
          </p>
        </div>
        <div>
          <h2>Measured before shown</h2>
          <p>
            Medium, dimensions, year, framing, and price are shown beside each work. Nothing here
            is a digital edition or a print.
          </p>
        </div>
        <div>
          <h2>Contact</h2>
          <p>
            For enquiries, write to <a href="mailto:artist@example.com">artist@example.com</a>.
            An account can be opened now; cart and checkout are not part of this storefront yet.
          </p>
        </div>
      </section>
      <Link className="text-button artist-link" to="/works">
        See available works
      </Link>
    </div>
  );
}