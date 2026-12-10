import { useState } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  Shield,
  Loader2,
  CheckCircle2,
  X,
} from 'lucide-react';
import { CATEGORIES, LOCATIONS } from '../data/demoData';
import {
  fileToDataUrl,
  extractColorSignature,
  createItemSvgDataUrl,
} from '../utils/imageUtils';

export default function ReportForm({ mode = 'lost', onSubmitReport, onCancel }) {
  const isLost = mode === 'lost';
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [customLocation, setCustomLocation] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [reporterName, setReporterName] = useState('');
  const [reporterContact, setReporterContact] = useState('');

  // Found-only secret verification details
  const [distinctiveMark, setDistinctiveMark] = useState('');
  const [extraAccessory, setExtraAccessory] = useState('');

  // Image upload & preview
  const [imagePreview, setImagePreview] = useState('');
  const [colorSignature, setColorSignature] = useState([42, 64, 98]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    setError('');
    const dataUrl = await fileToDataUrl(file);
    const sig = await extractColorSignature(dataUrl);
    setImagePreview(dataUrl);
    setColorSignature(sig);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !reporterName.trim()) {
      setError('Please fill in item title, description, and your name.');
      return;
    }
    setError('');
    setSubmitting(true);

    const finalLocation = location === 'custom' ? customLocation.trim() || 'Campus Grounds' : location;
    const fallbackImg = createItemSvgDataUrl({
      label: title.slice(0, 18),
      accent: isLost ? '#f43f5e' : '#38bdf8',
      icon: category === 'Electronics' ? 'laptop' : category === 'Keys' ? 'keys' : 'box',
    });

    const newItem = {
      id: `${mode}-${Date.now().toString(36)}`,
      type: mode,
      title: title.trim(),
      category,
      description: description.trim(),
      location: finalLocation,
      date,
      reporterName: reporterName.trim(),
      reporterContact: reporterContact.trim() || 'user@findit.ai',
      imageUrl: imagePreview || fallbackImg,
      colorSignature,
      status: 'open',
      createdAt: new Date().toISOString(),
      ...(mode === 'found'
        ? {
            verificationSecret: {
              distinctiveMark: distinctiveMark.trim(),
              extraAccessory: extraAccessory.trim(),
            },
          }
        : {}),
    };

    try {
      await onSubmitReport(newItem);
    } finally {
      setSubmitting(false);
    }
  };

  const fillSample = () => {
    if (isLost) {
      setTitle('Navy Peak Design Backpack 20L');
      setCategory('Bags & Backpacks');
      setDescription(
        'Lost my navy blue Peak Design Everyday Backpack with a red paracord pull tab on the top zipper, Moleskine notebook, and Anker 65W charger inside.'
      );
      setLocation('Innovation Hub Co-working Lounge');
      setReporterName('Rohan Kapoor');
      setReporterContact('rohan.k@university.edu');
    } else {
      setTitle('Silver Honda Key Fob with Blue Carabiner');
      setCategory('Keys');
      setDescription(
        'Found a silver keychain with a black Honda key fob, two brass keys, and a blue anodized carabiner near the elevator.'
      );
      setLocation('North Parking Garage - Level 3');
      setReporterName('Security Patrol');
      setReporterContact('patrol@university.edu');
      setDistinctiveMark('Blue anodized aluminum carabiner');
      setExtraAccessory('Two brass apartment keys');
    }
  };

  return (
    <div className="max-w-3xl mx-auto animate-slide-up">
      <div className="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                isLost
                  ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                  : 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
              }`}
            >
              {isLost ? 'Lost Item Report' : 'Found Item Report'}
            </span>
            <h2 className="font-display text-2xl font-bold text-white mt-2">
              {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Submitting automatically triggers our 4-agent Matching, Verification, Notification &amp; Recovery pipeline.
            </p>
          </div>

          <button
            type="button"
            onClick={fillSample}
            className="self-start px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-sky-300 font-medium transition cursor-pointer"
          >
            Fill Demo Sample
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Item Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isLost ? 'e.g. MacBook Pro 14" Space Black' : 'e.g. Black Sony Headphones in Case'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">Detailed Description *</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include color, brand, size, stickers, case, or unique marks for higher match confidence..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white resize-none"
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Location *</label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
                <option value="custom">Other / Custom Location...</option>
              </select>
              {location === 'custom' && (
                <input
                  type="text"
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  placeholder="Enter exact location..."
                  className="mt-2 w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                />
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Date &amp; Time {isLost ? 'Lost' : 'Found'} *
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                required
              />
            </div>
          </div>

          {/* Image Upload & Preview */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">
              Item Photo (Optional — improves visual similarity scoring)
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <label className="flex-1 flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-slate-700 hover:border-sky-500/60 bg-slate-950/60 cursor-pointer transition">
                <Upload className="w-5 h-5 text-sky-400" />
                <span className="text-xs text-slate-300 font-medium">
                  Click to upload image (PNG, JPG, WEBP)
                </span>
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
              </label>

              {imagePreview ? (
                <div className="relative w-full sm:w-40 h-28 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImagePreview('')}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-950/80 text-slate-200 hover:text-white cursor-pointer"
                    aria-label="Remove image"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="w-full sm:w-40 h-28 rounded-xl border border-slate-800 bg-slate-950/50 flex flex-col items-center justify-center text-slate-500 text-xs gap-1 shrink-0">
                  <ImageIcon className="w-5 h-5" />
                  <span>No photo yet</span>
                </div>
              )}
            </div>
          </div>

          {/* Found-only verification secret */}
          {!isLost && (
            <div className="rounded-xl bg-blue-950/30 border border-blue-500/25 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <Shield className="w-4 h-4" />
                Hidden Ownership Verification Details (Used by Verification Agent)
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={distinctiveMark}
                  onChange={(e) => setDistinctiveMark(e.target.value)}
                  placeholder="Distinctive mark / sticker / engraving"
                  className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-xs text-white"
                />
                <input
                  type="text"
                  value={extraAccessory}
                  onChange={(e) => setExtraAccessory(e.target.value)}
                  placeholder="Contents / accessory / ID digits"
                  className="px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-xs text-white"
                />
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Your Name *</label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Contact Email / Phone</label>
              <input
                type="text"
                value={reporterContact}
                onChange={(e) => setReporterContact(e.target.value)}
                placeholder="email@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 focus:border-sky-500 focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white text-sm font-semibold shadow-lg shadow-blue-600/25 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Running Detective Agents...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" /> Submit &amp; Run AI Matching
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
