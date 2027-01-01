export interface CalendarInviteInput {
  propertyTitle: string;
  propertyLocation: string;
  preferredDate: string;
  preferredTime: string;
  tourType: string;
  assignedAdvisor?: string;
  advisorNote?: string;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function parseStartHour(preferredTime: string): number {
  const lower = preferredTime.toLowerCase();
  if (lower.includes('morning')) return 10;
  if (lower.includes('afternoon')) return 14;
  if (lower.includes('evening') || lower.includes('sunset')) return 17;
  const match = preferredTime.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (match) {
    let hour = Number(match[1]);
    const ampm = (match[3] || '').toLowerCase();
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23) return hour;
  }
  return 11;
}

function toIcsUtcStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function toIcsLocalStamp(dateStr: string, hour: number): { start: string; end: string } {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const now = new Date();
  const year = match ? Number(match[1]) : now.getFullYear();
  const month = match ? Number(match[2]) : now.getMonth() + 1;
  const day = match ? Number(match[3]) : now.getDate() + 2;
  const pad = (n: number) => String(n).padStart(2, '0');
  const startHour = Math.min(22, Math.max(8, hour));
  const endHour = Math.min(23, startHour + 1);
  return {
    start: `${year}${pad(month)}${pad(day)}T${pad(startHour)}0000`,
    end: `${year}${pad(month)}${pad(day)}T${pad(endHour)}0000`,
  };
}

export function downloadShowingCalendarInvite(input: CalendarInviteInput): void {
  const startHour = parseStartHour(input.preferredTime || '');
  const { start, end } = toIcsLocalStamp(input.preferredDate || '', startHour);
  const dtStamp = toIcsUtcStamp(new Date());
  const uid = `aurelian-showing-${Date.now()}-${Math.floor(Math.random() * 10000)}@aurelianestates.com`;

  const tourLabel =
    input.tourType === 'video'
      ? 'Private Live Video Walkthrough'
      : 'Private In-Person Viewing';
  const advisor = input.assignedAdvisor?.trim() || 'Aurelian Private Office';
  const descriptionParts = [
    `Aurelian Private Estates — ${tourLabel}`,
    `Residence: ${input.propertyTitle}`,
    `Location: ${input.propertyLocation}`,
    `Preferred Window: ${input.preferredTime}`,
    `Assigned Partner: ${advisor}`,
    'Direct Private Line: +1 645 219 1559',
  ];
  if (input.advisorNote?.trim()) {
    descriptionParts.push(`Advisor Note: ${input.advisorNote.trim()}`);
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Aurelian Private Estates//Private Viewing Concierge//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeIcsText(`Aurelian Private Viewing — ${input.propertyTitle}`)}`,
    `LOCATION:${escapeIcsText(input.propertyLocation || 'Private Residence')}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const safeSlug = (input.propertyTitle || 'private-viewing')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const link = document.createElement('a');
  link.href = url;
  link.download = `aurelian-viewing-${safeSlug || 'appointment'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
