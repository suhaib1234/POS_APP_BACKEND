const DEFAULT_TZ = 'Asia/Kolkata';

/** YYYY-MM-DD in the given IANA timezone (defaults to Asia/Kolkata). */
export function todayInTimezone(timeZone = DEFAULT_TZ): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
}

/** UTC Date range covering one calendar day in the given timezone. */
export function dayRangeInTimezone(date?: string, timeZone = DEFAULT_TZ) {
  const day = date ?? todayInTimezone(timeZone);
  const start = new Date(`${day}T00:00:00+05:30`);
  const end = new Date(`${day}T23:59:59.999+05:30`);
  return { day, start, end };
}

export interface ReportDateRange {
  from: string;
  to: string;
  start: Date;
  end: Date;
}

/** Resolve a single day or inclusive from–to range in IST. */
export function reportDateRange(
  opts?: { date?: string; from?: string; to?: string },
  timeZone = DEFAULT_TZ,
): ReportDateRange {
  const today = todayInTimezone(timeZone);

  if (opts?.from || opts?.to) {
    const rawFrom = opts.from ?? opts.to ?? today;
    const rawTo = opts.to ?? opts.from ?? today;
    const from = rawFrom <= rawTo ? rawFrom : rawTo;
    const to = rawFrom <= rawTo ? rawTo : rawFrom;
    return {
      from,
      to,
      start: new Date(`${from}T00:00:00+05:30`),
      end: new Date(`${to}T23:59:59.999+05:30`),
    };
  }

  const { day, start, end } = dayRangeInTimezone(opts?.date, timeZone);
  return { from: day, to: day, start, end };
}

/** List every YYYY-MM-DD between from and to inclusive. */
export function eachDayInRange(from: string, to: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${from}T12:00:00+05:30`);
  const end = new Date(`${to}T12:00:00+05:30`);

  while (cursor <= end) {
    days.push(
      new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TZ }).format(cursor),
    );
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
}
