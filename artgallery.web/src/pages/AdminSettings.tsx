import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Navigate, NavLink } from 'react-router-dom';
import { getAdminSettings, updateAdminSettings } from '../api/adminSettingsApi';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../lib/problem';
import type { AdminSiteSettings, UpdateSiteSettingsInput } from '../types/api';

type SettingsForm = Omit<AdminSiteSettings, 'flatShippingFee' | 'reservationMinutes'> & {
  flatShippingFee: string;
  reservationMinutes: string;
};

const emptySettings: SettingsForm = {
  shopName: '',
  artistName: '',
  artistBio: '',
  artistPhotoUrl: '',
  logoUrl: '',
  primaryColor: '',
  contactEmail: '',
  bankAccountInfo: '',
  returnPolicy: '',
  flatShippingFee: '0',
  reservationMinutes: '20',
};

function toForm(settings: AdminSiteSettings): SettingsForm {
  return {
    ...settings,
    artistBio: settings.artistBio ?? '',
    artistPhotoUrl: settings.artistPhotoUrl ?? '',
    logoUrl: settings.logoUrl ?? '',
    primaryColor: settings.primaryColor ?? '',
    contactEmail: settings.contactEmail ?? '',
    bankAccountInfo: settings.bankAccountInfo ?? '',
    returnPolicy: settings.returnPolicy ?? '',
    flatShippingFee: String(settings.flatShippingFee),
    reservationMinutes: String(settings.reservationMinutes),
  };
}

export function AdminSettings() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SettingsForm>(emptySettings);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['admin-settings'],
    queryFn: getAdminSettings,
    enabled: session?.roles.includes('Admin') === true,
  });

  useEffect(() => {
    if (settingsQuery.data) setForm(toForm(settingsQuery.data));
  }, [settingsQuery.data]);

  const saveMutation = useMutation({
    mutationFn: updateAdminSettings,
    onSuccess: (settings) => {
      queryClient.setQueryData(['admin-settings'], settings);
      void queryClient.invalidateQueries({ queryKey: ['public-settings'] });
      setError(null);
      setSaved(true);
    },
  });

  if (!session) return <Navigate to="/login" replace />;
  if (!session.roles.includes('Admin')) return <Navigate to="/" replace />;

  function updateField<K extends keyof SettingsForm>(field: K, value: SettingsForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(false);
    try {
      const input: UpdateSiteSettingsInput = {
        ...form,
        artistBio: form.artistBio?.trim() || null,
        artistPhotoUrl: form.artistPhotoUrl?.trim() || null,
        logoUrl: form.logoUrl?.trim() || null,
        primaryColor: form.primaryColor?.trim() || null,
        contactEmail: form.contactEmail?.trim() || null,
        bankAccountInfo: form.bankAccountInfo?.trim() || null,
        returnPolicy: form.returnPolicy?.trim() || null,
        flatShippingFee: Number(form.flatShippingFee),
        reservationMinutes: Number(form.reservationMinutes),
        shopName: form.shopName.trim(),
        artistName: form.artistName.trim(),
      };
      await saveMutation.mutateAsync(input);
    } catch (caught) {
      setError(apiErrorMessage(caught, 'Settings could not be saved.'));
    }
  }

  if (settingsQuery.isPending) {
    return <div className="admin-state" role="status">Loading shop settings…</div>;
  }

  if (settingsQuery.isError) {
    return (
      <div className="admin-state">
        <p>Could not load shop settings.</p>
        <button className="text-button" type="button" onClick={() => void settingsQuery.refetch()}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <section className="admin-page admin-settings">
      <header className="admin-heading">
        <h1>Shop settings</h1>
      </header>
      <nav className="admin-section-nav" aria-label="Admin sections">
        <NavLink to="/admin/paintings">Paintings</NavLink>
        <NavLink to="/admin/settings">Settings</NavLink>
      </nav>

      <form className="admin-settings-form" onSubmit={handleSubmit}>
        <fieldset disabled={saveMutation.isPending}>
          <legend>Gallery identity</legend>
          <div className="admin-settings-form__grid">
            <label>
              <span>Shop name</span>
              <input required maxLength={120} value={form.shopName} onChange={(event) => updateField('shopName', event.target.value)} />
            </label>
            <label>
              <span>Artist name</span>
              <input required maxLength={120} value={form.artistName} onChange={(event) => updateField('artistName', event.target.value)} />
            </label>
          </div>
          <label>
            <span>Artist biography</span>
            <textarea maxLength={4000} value={form.artistBio ?? ''} onChange={(event) => updateField('artistBio', event.target.value)} />
          </label>
        </fieldset>

        <fieldset disabled={saveMutation.isPending}>
          <legend>Images and visual identity</legend>
          <p className="admin-settings-form__hint">
            Use an image URL for now. File upload can be connected to image storage separately.
          </p>
          <div className="admin-settings-form__grid">
            <label>
              <span>Artist photo URL</span>
              <input type="url" maxLength={2048} value={form.artistPhotoUrl ?? ''} onChange={(event) => updateField('artistPhotoUrl', event.target.value)} />
            </label>
            <label>
              <span>Logo URL</span>
              <input type="url" maxLength={2048} value={form.logoUrl ?? ''} onChange={(event) => updateField('logoUrl', event.target.value)} />
            </label>
          </div>
          <label className="admin-settings-form__color">
            <span>Primary color</span>
            <input type="text" placeholder="#b9cfca" pattern="#[0-9A-Fa-f]{6}" maxLength={7} value={form.primaryColor ?? ''} onChange={(event) => updateField('primaryColor', event.target.value)} />
            <small>Enter a hex color such as #b9cfca.</small>
          </label>
        </fieldset>

        <fieldset disabled={saveMutation.isPending}>
          <legend>Contact and policy</legend>
          <label>
            <span>Contact email</span>
            <input type="email" maxLength={254} value={form.contactEmail ?? ''} onChange={(event) => updateField('contactEmail', event.target.value)} />
          </label>
          <label>
            <span>Return policy</span>
            <textarea maxLength={4000} value={form.returnPolicy ?? ''} onChange={(event) => updateField('returnPolicy', event.target.value)} />
          </label>
        </fieldset>

        <fieldset disabled={saveMutation.isPending}>
          <legend>Checkout and delivery</legend>
          <label>
            <span>Bank transfer instructions</span>
            <textarea maxLength={1000} value={form.bankAccountInfo ?? ''} onChange={(event) => updateField('bankAccountInfo', event.target.value)} />
            <small>Shown to a customer after placing a bank-transfer order.</small>
          </label>
          <div className="admin-settings-form__grid">
            <label>
              <span>Flat shipping fee (VND)</span>
              <input required type="number" min="0" max="9999999999.99" step="0.01" value={form.flatShippingFee} onChange={(event) => updateField('flatShippingFee', event.target.value)} />
            </label>
            <label>
              <span>Reservation time (minutes)</span>
              <input required type="number" min="1" max="1440" step="1" value={form.reservationMinutes} onChange={(event) => updateField('reservationMinutes', event.target.value)} />
            </label>
          </div>
        </fieldset>

        {error && <p className="admin-form__error" role="alert">{error}</p>}
        {saved && <p className="admin-settings-form__saved" role="status">Settings saved.</p>}
        <button className="admin-form__submit" type="submit" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? 'Saving…' : 'Save settings'}
        </button>
      </form>
    </section>
  );
}
