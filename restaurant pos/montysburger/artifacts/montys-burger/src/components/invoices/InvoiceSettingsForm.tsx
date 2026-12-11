import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Save, Trash2 } from 'lucide-react';
import { useOperations } from '../../operations';
import type { InvoiceSettingsInput, InvoiceTaxKey } from '../../invoices';

const taxFields: Array<{ key: InvoiceTaxKey; label: string }> = [
  { key: 'cgst', label: 'CGST' },
  { key: 'sgst', label: 'SGST' },
  { key: 'igst', label: 'IGST' },
  { key: 'other', label: 'Other tax' },
];

function resizeLogo(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) return Promise.reject(new Error('Choose an image file.'));
  if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error('Choose a logo smaller than 5 MB.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The logo file could not be read.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('This image format could not be opened.'));
      image.onload = () => {
        const scale = Math.min(1, 320 / image.width, 160 / image.height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) return reject(new Error('The logo could not be prepared in this browser.'));
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const result = canvas.toDataURL('image/png');
        if (result.length > 65_536) return reject(new Error('The resized logo is too large to save in this browser.'));
        resolve(result);
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function InvoiceSettingsForm() {
  const ops = useOperations();
  const [draft, setDraft] = useState<InvoiceSettingsInput>(() => {
    const { updatedAt: _updatedAt, ...input } = ops.state.invoiceSettings;
    return input;
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const { updatedAt: _updatedAt, ...input } = ops.state.invoiceSettings;
    setDraft(input);
  }, [ops.state.invoiceSettings]);

  function updateField<K extends keyof InvoiceSettingsInput>(key: K, value: InvoiceSettingsInput[K]) {
    setDraft(current => ({ ...current, [key]: value }));
    setMessage('');
    setError('');
  }

  async function onLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    try {
      updateField('logoDataUrl', await resizeLogo(file));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The logo could not be uploaded.');
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setError('');
    try {
      ops.updateInvoiceSettings(draft);
      setMessage('Invoice settings saved in this browser. New orders use these settings; existing invoices and totals are unchanged.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Invoice settings could not be saved.');
    }
  }

  const totalRate = Object.values(draft.taxRates).reduce((sum, rate) => sum + (Number(rate) || 0), 0);
  return <section className="invoice-settings-card">
    <header className="invoice-settings-heading">
      <div><span>OWNER SETTINGS</span><h2>Invoice identity &amp; tax</h2><p>Optional details are left blank until you provide verified business information.</p></div>
    </header>
    <form className="invoice-settings-form" onSubmit={submit}>
      <div className="invoice-settings-grid">
        <label>Restaurant name <span className="invoice-required">Required</span>
          <input required maxLength={100} value={draft.restaurantName} onChange={event => updateField('restaurantName', event.target.value)} />
        </label>
        <label>Legal business name <span>Optional</span>
          <input maxLength={120} value={draft.legalBusinessName} onChange={event => updateField('legalBusinessName', event.target.value)} />
        </label>
        <label className="invoice-settings-wide">Business address <span>Optional</span>
          <textarea rows={2} maxLength={300} value={draft.address} onChange={event => updateField('address', event.target.value)} />
        </label>
        <label>Business phone <span>Optional</span>
          <input type="tel" maxLength={40} value={draft.phone} onChange={event => updateField('phone', event.target.value)} />
        </label>
        <label>Business email <span>Optional</span>
          <input type="email" maxLength={120} value={draft.email} onChange={event => updateField('email', event.target.value)} />
        </label>
        <label>GSTIN <span>Optional · enter only if registered</span>
          <input maxLength={40} value={draft.gstin} onChange={event => updateField('gstin', event.target.value)} />
        </label>
        <label>FSSAI licence number <span>Optional · enter verified details only</span>
          <input maxLength={40} value={draft.fssaiNumber} onChange={event => updateField('fssaiNumber', event.target.value)} />
        </label>
        <label>Invoice prefix <span>1–8 letters, numbers, or hyphens</span>
          <input required pattern="[A-Za-z0-9-]{1,8}" maxLength={8} value={draft.invoicePrefix} onChange={event => updateField('invoicePrefix', event.target.value.toUpperCase())} />
        </label>
        <label>Default print format
          <select value={draft.defaultPrintFormat} onChange={event => updateField('defaultPrintFormat', event.target.value as InvoiceSettingsInput['defaultPrintFormat'])}>
            <option value="a4">A4 paper</option><option value="80mm">80 mm receipt</option><option value="58mm">58 mm receipt</option>
          </select>
        </label>
        <label className="invoice-settings-wide">Receipt footer <span>Optional</span>
          <textarea rows={2} maxLength={240} value={draft.invoiceFooter} onChange={event => updateField('invoiceFooter', event.target.value)} />
        </label>
      </div>

      <div className="invoice-logo-setting">
        <div className="invoice-logo-preview">{draft.logoDataUrl ? <img src={draft.logoDataUrl} alt="Invoice logo preview" /> : <ImagePlus size={22} />}</div>
        <div><strong>Restaurant logo</strong><p>Optional image, resized for browser-local storage and printed bills.</p>
          <label className="invoice-upload-button">Choose image<input type="file" accept="image/png,image/jpeg,image/webp" onChange={event => void onLogoChange(event)} /></label>
          {draft.logoDataUrl && <button type="button" className="invoice-remove-logo" onClick={() => updateField('logoDataUrl', undefined)}><Trash2 size={14} /> Remove</button>}
        </div>
      </div>

      <div className="invoice-tax-settings">
        <label className="invoice-tax-toggle"><input type="checkbox" checked={draft.taxEnabled} onChange={event => updateField('taxEnabled', event.target.checked)} /><span><strong>Apply configured tax to new orders</strong><small>Disabled by default. Enter verified rates; this will change totals on new orders only.</small></span></label>
        <div className="invoice-tax-rate-grid">{taxFields.map(field => <label key={field.key}>{field.label} rate
          <div><input type="number" min="0" max="100" step="0.01" value={draft.taxRates[field.key]} onChange={event => updateField('taxRates', { ...draft.taxRates, [field.key]: Number(event.target.value) })} /><span>%</span></div>
        </label>)}</div>
        <small className={totalRate > 100 ? 'invoice-tax-rate-error' : ''}>Combined configured rate: {totalRate.toFixed(2)}% · tax is calculated after any recorded discount.</small>
      </div>
      {error && <div className="invoice-settings-message is-error" role="alert">{error}</div>}
      {message && <div className="invoice-settings-message" role="status">{message}</div>}
      <div className="invoice-settings-actions"><p>Settings and logo are stored in this browser. They are not business verification or an accounting system.</p><button type="submit" className="fi-button fi-button-primary"><Save size={15} /> Save invoice settings</button></div>
    </form>
  </section>;
}
