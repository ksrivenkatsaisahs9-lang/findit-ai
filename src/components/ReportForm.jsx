import { useState } from 'react';
import {
  Upload,
  Image as ImageIcon,
  Sparkles,
  Shield,
  Loader2,
  X,
} from 'lucide-react';
import { CATEGORIES, LOCATIONS } from '../shared/constants.js';
import {
  compressImageFile,
  extractColorSignature,
  createItemSvgDataUrl,
} from '../utils/imageUtils.js';

export default function ReportForm({ mode = 'lost', currentUser, onSubmitReport, onCancel }) {
  const isLost = mode === 'lost';
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [customLocation, setCustomLocation] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 16));

  // Found-only private clues (never exposed in public listings)
  const [distinctiveMark, setDistinctiveMark] = useState('');
  const [extraAccessory, setExtraAccessory] = useState('');

  const [imagePreview, setImagePreview] = useState('');
  const [colorSignature, setColorSignature] = useState([42, 64, 98]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressedUrl = await compressImageFile(file);
      const sig = await extractColorSignature(compressedUrl);
      setImagePreview(compressedUrl);
      setColorSignature(sig);
    } catch (err) {
      setError(err.message || 'Could not process selected image.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || title.trim().length < 3) {
      setError('Item title must be at least 3 characters.');
      return;
    }
    if (!description.trim() || description.trim().length < 5) {
      setError('Please provide a description of at least 5 characters.');
      return;
    }
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Please provide a valid date and time.');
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
      campusId: currentUser?.campusId || 'campus-north',
      ownerId: currentUser?.id,
      type: mode,
      title: title.trim(),
      category,
      description: description.trim(),
      location: finalLocation,
      date: parsedDate.toISOString(),
      reporterName: currentUser?.fullName || 'Campus User',
      imageUrl: imagePreview || fallbackImg,
      colorSignature,
      status: 'open',
      version: 1,
      createdAt: new Date().toISOString(),
    };

    const privateClues = !isLost
      ? {
          distinctiveMark: distinctiveMark.trim(),
          extraAccessory: extraAccessory.trim(),
        }
      : null;

    try {
      await onSubmitReport(newItem, privateClues);
    } catch (err) {
      setError(err.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillSample = () => {
    if (isLost) {
      setTitle('Navy Everyday Backpack 20L');
      setCategory('Bags & Backpacks');
      setDescription(
        'Lost my navy blue everyday tech backpack in the Innovation Hub lounge.'
      );
      setLocation('Innovation Hub Co-working Lounge');
    } else {
      setTitle('Silver Honda Key Fob with Blue Carabiner');
      setCategory('Keys');
      setDescription(
        'Found a silver keychain with a black Honda key fob, two brass keys, and a blue carabiner.'
      );
      setLocation('North Parking Garage - Level 3');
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
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                  : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
              }`}
            >
              {isLost ? 'Lost Item Report' : 'Found Item Report'}
            </span>
            <h2 className="font-display text-2xl font-bold text-white mt-2">
              {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Submitting runs campus-scoped matching and notifies potential owners.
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
          <div id="report-form-error" role="alert" className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" aria-describedby={error ? 'report-form-error' : undefined}>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-title" className="text-xs font-semibold text-slate-200 block">
                Item Title *
              </label>
              <input
                id="report-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isLost ? 'e.g. MacBook Pro 14" Space Black' : 'e.g. Black Sony Headphones in Case'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-category" className="text-xs font-semibold text-slate-200 block">
                Category *
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white"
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
            <label htmlFor="report-description" className="text-xs font-semibold text-slate-200 block">
              Public Description *
            </label>
            <textarea
              id="report-description"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Include colour, brand, and general appearance. Keep secret ownership details private."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white resize-none"
              required
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="report-location" className="text-xs font-semibold text-slate-200 block">
                Location *
              </label>
              <select
                id="report-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
                <option value="custom">Other / Custom Location...</option>
              </select>
              {location === 'custom' && (
                <div className="mt-2">
                  <label htmlFor="report-custom-location" className="sr-only">
                    Custom location
                  </label>
                  <input
                    id="report-custom-location"
                    type="text"
                    value={customLocation}
                    onChange={(e) => setCustomLocation(e.target.value)}
                    placeholder="Enter exact location..."
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="report-date" className="text-xs font-semibold text-slate-200 block">
                Approximate Date &amp; Time {isLost ? 'Lost' : 'Found'} *
              </label>
              <input
                id="report-date"
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-sm text-white"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="report-image-upload" className="text-xs font-semibold text-slate-200 block">
              Item Photo (Optional — compressed client-side for colour similarity)
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <label
                htmlFor="report-image-upload"
                className="flex-1 flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-slate-700 hover:border-sky-500/60 bg-slate-950/60 cursor-pointer transition"
              >
                <Upload className="w-5 h-5 text-sky-400" aria-hidden="true" />
                <span className="text-xs text-slate-200 font-medium">
                  Choose image (PNG, JPG, WEBP)
                </span>
                <input
                  id="report-image-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleImageChange}
                  className="sr-only"
                />
              </label>

              {imagePreview ? (
                <div className="relative w-full sm:w-40 h-28 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                  <img src={imagePreview} alt="Uploaded item preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImagePreview('')}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-950/85 text-slate-200 hover:text-white cursor-pointer"
                    aria-label="Remove uploaded image"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="w-full sm:w-40 h-28 rounded-xl border border-slate-800 bg-slate-950/50 flex flex-col items-center justify-center text-slate-400 text-xs gap-1 shrink-0">
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                  <span>No photo selected</span>
                </div>
              )}
            </div>
          </div>

          {!isLost && (
            <div className="rounded-xl bg-blue-950/30 border border-blue-500/25 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
                <Shield className="w-4 h-4" aria-hidden="true" />
                Private Verification Clues (Hidden from public listings)
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="private-mark" className="sr-only">
                    Distinctive mark or sticker
                  </label>
                  <input
                    id="private-mark"
                    type="text"
                    value={distinctiveMark}
                    onChange={(e) => setDistinctiveMark(e.target.value)}
                    placeholder="Distinctive mark / sticker / engraving"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="private-accessory" className="sr-only">
                    Contents or accessory
                  </label>
                  <input
                    id="private-accessory"
                    type="text"
                    value={extraAccessory}
                    onChange={(e) => setExtraAccessory(e.target.value)}
                    placeholder="Contents / accessory / ID digits"
                    className="w-full px-3 py-2 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-white"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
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
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Running Matching...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" aria-hidden="true" /> Submit Report
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
