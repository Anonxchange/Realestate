import React, { useEffect, useState } from 'react';
import { Calendar, CalendarPlus, CheckCircle2, MapPin, Video, X } from 'lucide-react';
import {
  useFirebase,
  type ShowingTourType,
} from '../context/FirebaseContext';
import type { VelorasProperty } from '../data/velorasData';
import { downloadShowingCalendarInvite } from '../utils/calendarInvite';

interface PrivateShowingModalProps {
  property: VelorasProperty | null;
  onClose: () => void;
}

const TIME_WINDOWS = [
  '10:00 AM – 11:30 AM',
  '12:00 PM – 1:30 PM',
  '2:00 PM – 3:30 PM',
  '4:00 PM – 5:30 PM',
  'Private Evening Appointment',
];

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function PrivateShowingModal({
  property,
  onClose,
}: PrivateShowingModalProps) {
  const { user, profile, createShowingRequest } = useFirebase();
  const [tourType, setTourType] = useState<ShowingTourType>('in_person');
  const [preferredDate, setPreferredDate] = useState(getTomorrowIso);
  const [preferredTime, setPreferredTime] = useState(TIME_WINDOWS[1]);
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [confirmedRef, setConfirmedRef] = useState('');

  useEffect(() => {
    if (!property) return;
    setClientName(profile?.displayName || user?.displayName || '');
    setClientEmail(profile?.email || user?.email || '');
    setClientPhone(profile?.phone || '');
    setPreferredDate(getTomorrowIso());
    setNotes('');
    setErrorText('');
    setConfirmedRef('');
  }, [property, profile, user]);

  useEffect(() => {
    if (!property) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [property, onClose]);

  if (!property) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!property) return;
    setErrorText('');
    if (!clientName.trim() || !clientEmail.trim() || !preferredDate) {
      setErrorText('Please complete your name, email, and preferred date.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createShowingRequest({
        clientName,
        clientEmail,
        clientPhone,
        propertyId: property.id,
        propertyTitle: property.title,
        propertyLocation: property.location,
        preferredDate,
        preferredTime,
        tourType,
        notes,
      });
      setConfirmedRef(created.id);
    } catch (err) {
      setErrorText(
        err instanceof Error
          ? err.message
          : 'Unable to submit private showing request right now.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="veloras-receipt-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Schedule private showing for ${property.title}`}
      onClick={onClose}
    >
      <div
        className="veloras-showing-modal-shell"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="veloras-showing-modal-head">
          <div>
            <p className="veloras-showing-kicker">
              Aurelian Private Concierge
            </p>
            <h2 className="veloras-showing-title">
              Schedule a Private Viewing
            </h2>
            <p className="veloras-showing-sub">
              {property.title} · {property.price}
            </p>
          </div>
          <button
            type="button"
            className="veloras-receipt-close-btn"
            onClick={onClose}
            aria-label="Close scheduler"
          >
            <X size={18} />
          </button>
        </div>

        {confirmedRef ? (
          <div className="veloras-showing-success">
            <CheckCircle2 size={38} className="veloras-showing-success-icon" />
            <h3>Private Viewing Requested</h3>
            <p>
              Your{' '}
              <strong>
                {tourType === 'video'
                  ? 'Live Video Walkthrough'
                  : 'In-Person Private Showing'}
              </strong>{' '}
              for <strong>{property.title}</strong> on{' '}
              <strong>{preferredDate}</strong> ({preferredTime}) has been
              received by our Private Desk.
            </p>
            <p className="veloras-showing-ref">Reference ID: {confirmedRef}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              <button
                type="button"
                className="veloras-portal-outline-btn"
                onClick={() =>
                  downloadShowingCalendarInvite({
                    propertyTitle: property.title,
                    propertyLocation: property.location,
                    preferredDate,
                    preferredTime,
                    tourType,
                    assignedAdvisor: 'Aurelian Private Office',
                  })
                }
              >
                <CalendarPlus size={15} />
                <span>Add to Calendar (.ics)</span>
              </button>
              <button
                type="button"
                className="veloras-portal-primary-btn"
                onClick={onClose}
              >
                Return to Residence
              </button>
            </div>
          </div>
        ) : (
          <form className="veloras-showing-form" onSubmit={handleSubmit}>
            <div className="veloras-showing-type-row" role="radiogroup" aria-label="Viewing format">
              <button
                type="button"
                className={`veloras-showing-type-card${
                  tourType === 'in_person' ? ' is-selected' : ''
                }`}
                onClick={() => setTourType('in_person')}
              >
                <MapPin size={18} />
                <div>
                  <strong>In-Person Private Showing</strong>
                  <span>Discreet on-site walkthrough with a senior advisor</span>
                </div>
              </button>
              <button
                type="button"
                className={`veloras-showing-type-card${
                  tourType === 'video' ? ' is-selected' : ''
                }`}
                onClick={() => setTourType('video')}
              >
                <Video size={18} />
                <div>
                  <strong>Live Video Walkthrough</strong>
                  <span>Private FaceTime, Zoom, or WhatsApp live tour</span>
                </div>
              </button>
            </div>

            <div className="veloras-admin-form-grid">
              <div className="single-field-wrapper">
                <label htmlFor="shw-date">
                  <Calendar size={13} style={{ display: 'inline', marginRight: 5 }} />
                  Preferred Date *
                </label>
                <input
                  id="shw-date"
                  type="date"
                  className="form-field w-input"
                  min={new Date().toISOString().slice(0, 10)}
                  required
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="shw-time">Preferred Time Window *</label>
                <select
                  id="shw-time"
                  className="form-field w-select"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                >
                  {TIME_WINDOWS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="shw-name">Full Name *</label>
                <input
                  id="shw-name"
                  type="text"
                  className="form-field w-input"
                  placeholder="Alex Morgan"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
              </div>

              <div className="single-field-wrapper">
                <label htmlFor="shw-email">Email Address *</label>
                <input
                  id="shw-email"
                  type="email"
                  className="form-field w-input"
                  placeholder="alex@familyoffice.com"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
              </div>

              <div className="single-field-wrapper veloras-field-span-2">
                <label htmlFor="shw-phone">Direct Phone / WhatsApp</label>
                <input
                  id="shw-phone"
                  type="tel"
                  className="form-field w-input"
                  placeholder="+1 645 219 1559"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                />
              </div>

              <div className="single-field-wrapper veloras-field-span-2">
                <label htmlFor="shw-notes">
                  Security, Timing, or Video Platform Preferences
                </label>
                <textarea
                  id="shw-notes"
                  className="form-field message w-input"
                  rows={3}
                  placeholder="Share preferred video platform, attendees, or private arrival notes..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            {errorText && (
              <p className="veloras-portal-error" role="alert">
                {errorText}
              </p>
            )}

            <div className="veloras-form-footer-row">
              <button
                type="submit"
                className="veloras-portal-primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? 'Confirming Request...'
                  : 'Confirm Showing Request'}
              </button>
              <button
                type="button"
                className="veloras-portal-outline-btn"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
