import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getPublicSettings } from '../api/publicApi';

export function Artist() {
  const settingsQuery = useQuery({
    queryKey: ['public-settings'],
    queryFn: getPublicSettings,
  });
  const settings = settingsQuery.data;

  if (settingsQuery.isPending) {
    return <div className="artist-state" role="status">Loading artist details…</div>;
  }

  if (settingsQuery.isError || !settings) {
    return (
      <div className="artist-state">
        <p>Artist details could not be loaded.</p>
        <button className="text-button" type="button" onClick={() => void settingsQuery.refetch()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="artist-page">
      <section className="artist-intro" aria-labelledby="artist-title">
        <p className="artist-intro__label">One artist</p>
        <h1 id="artist-title">{settings.artistName}</h1>
        {settings.artistPhotoUrl && (
          <img className="artist-intro__portrait" src={settings.artistPhotoUrl} alt={settings.artistName} />
        )}
        {settings.artistBio && <p className="artist-intro__bio">{settings.artistBio}</p>}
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
            {settings.contactEmail
              ? <>For enquiries, write to <a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a>.</>
              : 'Contact details are not currently available.'}
          </p>
        </div>
        {settings.returnPolicy && (
          <div>
            <h2>Returns</h2>
            <p>{settings.returnPolicy}</p>
          </div>
        )}
      </section>
      <Link className="text-button artist-link" to="/works">
        See available works
      </Link>
    </div>
  );
}