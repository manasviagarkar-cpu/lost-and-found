import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import { createItemApi } from '../lib/api';
import { ProcessedImage, resizeImageToJpegBase64 } from '../lib/image';
import {
  getTodayInputDate,
  isValidEmail,
  isValidOptionalPhone,
  isValidPin,
} from '../lib/validation';
import { CATEGORIES, HoldingType, ItemType, LOCATIONS } from '../types';

interface ReportFormModalProps {
  initialType: ItemType;
  studentId: string;
  onClose: () => void;
  onCreated: (type: ItemType) => void;
}

export function ReportFormModal({
  initialType,
  studentId,
  onClose,
  onCreated,
}: ReportFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [type, setType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState<string>(LOCATIONS[0]);
  const [date, setDate] = useState(getTodayInputDate());
  const [holding, setHolding] = useState<HoldingType>('with_me');
  const [place, setPlace] = useState('');
  const [department, setDepartment] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [code, setCode] = useState('');

  const [photo, setPhoto] = useState<ProcessedImage | null>(null);
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitting, onClose]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset input so re-selecting the same file triggers onChange
    e.target.value = '';
    if (!file) return;

    setPhotoError('');
    setError('');
    setPhotoLoading(true);
    try {
      const processed = await resizeImageToJpegBase64(file);
      setPhoto(processed);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      setPhotoLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting || photoLoading) return;
    setError('');

    if (!title.trim()) {
      setError('Enter a clear title for the item.');
      return;
    }
    if (!description.trim()) {
      setError('Add a short description (color, brand, distinguishing marks).');
      return;
    }
    if (!date) {
      setError('Choose the date.');
      return;
    }
    if (type === 'found') {
      if (!photo) {
        setError('A photo is required for found items.');
        return;
      }
      if (holding === 'submitted' && (!place.trim() || !department.trim())) {
        setError('Enter the place and department where the item was submitted.');
        return;
      }
    }
    if (!name.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isValidOptionalPhone(phone)) {
      setError('Phone number must be exactly 10 digits or left empty.');
      return;
    }
    if (!isValidPin(pin)) {
      setError('Choose a 4-digit PIN (used later to mark the item returned).');
      return;
    }
    if (!code.trim()) {
      setError('Enter the campus code to submit this report.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createItemApi(studentId, {
        code: code.trim(),
        type,
        title: title.trim(),
        category,
        description: description.trim(),
        location,
        date,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        pin: pin.trim(),
        image: photo ? photo.base64 : '',
        holding: type === 'found' ? holding : undefined,
        place: type === 'found' && holding === 'submitted' ? place.trim() : '',
        department: type === 'found' && holding === 'submitted' ? department.trim() : '',
      });

      if (!res.ok) {
        // Preserve all form data on failure
        setError(res.error || 'Could not submit report. Please try again.');
        return;
      }
      onCreated(type);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const isLost = type === 'lost';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#1D2939]/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="glass-modal w-full sm:max-w-[580px] rounded-t-3xl sm:rounded-3xl shadow-2xl animate-sheet-in flex flex-col max-h-[94dvh]">
        <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-[#E7ECF2] shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#CBD2D9] mx-auto mb-3 sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="report-form-title" className="text-lg font-semibold text-[#1D2939]">
                {isLost ? 'Report a Lost Item' : 'Report a Found Item'}
              </h2>
              <p className="text-xs text-[#526071] mt-0.5">
                {isLost
                  ? 'Describe what you misplaced so campus peers can help.'
                  : 'Add a clear photo and where the item is being kept.'}
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label="Close report form"
              className="-mr-2 min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center text-[#526071] hover:bg-[#ECEFF4] transition-colors shrink-0 disabled:opacity-50"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="mt-3.5 grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#EEF1F5]"
            role="tablist"
            aria-label="Report type"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isLost}
              disabled={submitting}
              onClick={() => {
                setType('lost');
                if (error) setError('');
              }}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                isLost
                  ? 'bg-[#4A6E8C] text-white shadow-sm'
                  : 'text-[#526071] hover:text-[#1D2939]'
              }`}
            >
              I Lost
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLost}
              disabled={submitting}
              onClick={() => {
                setType('found');
                if (error) setError('');
              }}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                !isLost
                  ? 'bg-[#C4563D] text-white shadow-sm'
                  : 'text-[#526071] hover:text-[#1D2939]'
              }`}
            >
              I Found
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto px-5 sm:px-6 py-4 space-y-4 flex-1">
            {/* Photo picker */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-sm font-medium text-[#1D2939]">
                  Photo{' '}
                  <span className="text-xs font-normal text-[#687586]">
                    {isLost ? '(optional)' : '(required)'}
                  </span>
                </label>
                {photo && (
                  <span className="text-[11px] text-[#687586] tabular-nums">
                    {photo.width}&times;{photo.height}px &middot; {photo.sizeKb} KB JPEG
                  </span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
                disabled={submitting || photoLoading}
              />

              {photo ? (
                <div className="relative rounded-2xl overflow-hidden bg-[#ECEFF4] aspect-[16/9]">
                  <img
                    src={photo.previewUrl}
                    alt="Selected item preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-2.5 right-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting || photoLoading}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white/92 backdrop-blur-md text-xs font-semibold text-[#1D2939] shadow-md hover:bg-white inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Replace
                    </button>
                    <button
                      type="button"
                      disabled={submitting || photoLoading}
                      onClick={() => setPhoto(null)}
                      aria-label="Remove photo"
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#B84C32]/92 text-white shadow-md hover:bg-[#9E3E27] flex items-center justify-center transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={submitting || photoLoading}
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full min-h-[120px] rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 p-4 text-center transition-colors disabled:opacity-60 ${
                    isLost
                      ? 'border-[#C7D6E4] bg-[#F5F8FB] hover:bg-[#EBF1F6] text-[#375772]'
                      : 'border-[#EBBFB3] bg-[#FDF6F4] hover:bg-[#FDF0EC] text-[#B84C32]'
                  }`}
                >
                  <ImagePlus className="w-7 h-7" strokeWidth={1.7} aria-hidden="true" />
                  <span className="text-sm font-medium">
                    {photoLoading ? 'Resizing photo...' : 'Tap to upload a photo'}
                  </span>
                  <span className="text-xs opacity-75">
                    Automatically resized to max 800px JPEG
                  </span>
                </button>
              )}

              {photoError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#9C3A24]">
                  {photoError}
                </p>
              )}
            </div>

            {/* Item title */}
            <div>
              <label htmlFor="report-title" className="block text-sm font-medium text-[#1D2939] mb-1">
                Item title
              </label>
              <input
                id="report-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder={isLost ? 'e.g. Black Sony headphones' : 'e.g. Silver college ID card'}
                disabled={submitting}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
              />
            </div>

            {/* Category & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="report-category"
                  className="block text-sm font-medium text-[#1D2939] mb-1"
                >
                  Category
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="report-location"
                  className="block text-sm font-medium text-[#1D2939] mb-1"
                >
                  Location
                </label>
                <select
                  id="report-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Date */}
            <div>
              <label htmlFor="report-date" className="block text-sm font-medium text-[#1D2939] mb-1">
                {isLost ? 'Date lost' : 'Date found'}
              </label>
              <input
                id="report-date"
                type="date"
                value={date}
                max={getTodayInputDate()}
                onChange={(e) => setDate(e.target.value)}
                disabled={submitting}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] tabular-nums focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
              />
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="report-description"
                className="block text-sm font-medium text-[#1D2939] mb-1"
              >
                Description
              </label>
              <textarea
                id="report-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={500}
                placeholder="Mention color, case, stickers, or where nearby it was last seen."
                disabled={submitting}
                className="w-full p-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none resize-none disabled:opacity-60"
              />
            </div>

            {/* Found custody */}
            {!isLost && (
              <div className="rounded-2xl bg-[#FDF6F4] border border-[#F2D8D0] p-4 space-y-3">
                <p className="text-sm font-medium text-[#1D2939]">
                  Is it with you or submitted somewhere?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setHolding('with_me')}
                    aria-pressed={holding === 'with_me'}
                    className={`min-h-[44px] px-3.5 rounded-xl text-sm font-medium transition-colors border ${
                      holding === 'with_me'
                        ? 'bg-[#C4563D] border-[#C4563D] text-white'
                        : 'bg-white border-[#E8CEC6] text-[#1D2939] hover:bg-[#FDF0EC]'
                    }`}
                  >
                    With me
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setHolding('submitted')}
                    aria-pressed={holding === 'submitted'}
                    className={`min-h-[44px] px-3.5 rounded-xl text-sm font-medium transition-colors border ${
                      holding === 'submitted'
                        ? 'bg-[#C4563D] border-[#C4563D] text-white'
                        : 'bg-white border-[#E8CEC6] text-[#1D2939] hover:bg-[#FDF0EC]'
                    }`}
                  >
                    Submitted somewhere
                  </button>
                </div>

                {holding === 'submitted' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="report-place"
                        className="block text-xs font-medium text-[#1D2939] mb-1"
                      >
                        Place / Desk
                      </label>
                      <input
                        id="report-place"
                        type="text"
                        value={place}
                        onChange={(e) => setPlace(e.target.value)}
                        placeholder="e.g. Security Cabin 2"
                        disabled={submitting}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#E8CEC6] text-sm text-[#1D2939] focus:border-[#C4563D] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="report-department"
                        className="block text-xs font-medium text-[#1D2939] mb-1"
                      >
                        Department
                      </label>
                      <input
                        id="report-department"
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Admin Office"
                        disabled={submitting}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#E8CEC6] text-sm text-[#1D2939] focus:border-[#C4563D] focus:outline-none disabled:opacity-60"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Contact info */}
            <div className="pt-2 border-t border-[#E7ECF2] space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1D2939]">Your contact details</h3>
                <p className="mt-0.5 text-xs text-[#526071]">
                  Your name, email, and phone number will be visible to logged-in students.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="report-name"
                    className="block text-xs font-medium text-[#1D2939] mb-1"
                  >
                    Your name
                  </label>
                  <input
                    id="report-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    disabled={submitting}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label
                    htmlFor="report-phone"
                    className="block text-xs font-medium text-[#1D2939] mb-1"
                  >
                    Phone <span className="font-normal text-[#687586]">(optional, 10 digits)</span>
                  </label>
                  <input
                    id="report-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    disabled={submitting}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] tabular-nums focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="report-email"
                    className="block text-xs font-medium text-[#1D2939] mb-1"
                  >
                    Email
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@campus.edu"
                    disabled={submitting}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label
                    htmlFor="report-pin"
                    className="block text-xs font-medium text-[#1D2939] mb-1"
                  >
                    4-digit PIN <span className="font-normal text-[#687586]">(to close post)</span>
                  </label>
                  <input
                    id="report-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="e.g. 4829"
                    disabled={submitting}
                    className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] tabular-nums tracking-[0.2em] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            {/* Campus code at the end */}
            <div className="pt-2 border-t border-[#E7ECF2]">
              <label htmlFor="report-code" className="block text-sm font-medium text-[#1D2939] mb-1">
                Campus code
              </label>
              <input
                id="report-code"
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoComplete="off"
                placeholder="Enter your department campus code"
                disabled={submitting}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F5F6F9] border border-[#DCE3EC] text-sm text-[#1D2939] focus:bg-white focus:border-[#4A6E8C] focus:outline-none disabled:opacity-60"
              />
              <p className="mt-1 text-xs text-[#687586]">
                Ask your department coordinator if you do not have the code.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-[#FDF0EC] border border-[#F2C9BC] px-3.5 py-2.5 text-sm text-[#9C3A24] font-medium"
              >
                {error}
              </div>
            )}
          </div>

          <div className="px-5 sm:px-6 py-3.5 border-t border-[#E7ECF2] bg-white/80 shrink-0 pb-safe flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[46px] px-4 rounded-2xl text-sm font-medium text-[#526071] bg-[#F0F2F6] hover:bg-[#E4E8EF] transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || photoLoading}
              className={`min-h-[46px] px-6 rounded-2xl text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                isLost
                  ? 'bg-[#4A6E8C] hover:bg-[#375772]'
                  : 'bg-[#C4563D] hover:bg-[#A6442D]'
              }`}
            >
              {submitting
                ? 'Submitting...'
                : isLost
                ? 'Post lost item'
                : 'Post found item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
