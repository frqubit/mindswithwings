import dayjs from 'dayjs';

export const MS_IN = {
  second: 1000,
  minute: 1000 * 60,
  hour: 1000 * 60 * 60,
  day: 1000 * 60 * 60 * 24,
  week: 1000 * 60 * 60 * 24 * 7,
};

/// Gets the earliest session in the set
export function get_earliest_session<T extends { date: Date }>(
  sessions: T[],
  reverse: boolean = false,
): [T, T[]] {
  const rest: T[] = [];
  let choice = sessions[0];

  for (let i = 1; i < sessions.length; i++) {
    const this_one = sessions[i];
    if (this_one.date.getTime() < choice.date.getTime()) {
      if (reverse) {
        rest.push(this_one);
      } else {
        rest.push(choice);
        choice = this_one;
      }
    } else {
      if (reverse) {
        rest.push(choice);
        choice = this_one;
      } else {
        rest.push(this_one);
      }
    }
  }

  return [choice, rest];
}

export function get_next_session<
  T extends { date: Date; every: number; ends: Date | null; index: number },
>(session: T, reverse: boolean = false): T | null {
  if (session.every == 0 || (reverse && session.index == 0)) {
    return null;
  }

  const days_directioned = reverse ? -7 : 7;

  const date = dayjs(session.date)
    .tz('America/New_York')
    .add(days_directioned * session.every, 'days')
    .toDate();

  if (!reverse && session.ends && date > session.ends) {
    return null;
  }

  const next_session: T = {
    ...session,
    index: reverse ? session.index - 1 : session.index + 1,
    date,
  };

  return next_session;
}

export function get_n_occurrences<
  T extends { date: Date; every: number; ends: Date | null; index: number },
>(session: T, num: number): T[] {
  const output = [session];

  for (let i = 1; i < num; i++) {
    const next_session = get_next_session(output[output.length - 1]);
    if (next_session != null) {
      output.push(next_session);
    } else {
      break;
    }
  }

  return output;
}

export function repeat_dates_weekly<
  T extends { date: Date; every: number; ends: Date | null; index: number },
>(dates_input: T[], max_num: number): T[] {
  let dates = dates_input;
  const output: T[] = [];

  for (let i = 0; i < max_num; i++) {
    if (dates.length == 0) break;

    // Get latest session
    const [latest_session, rest] = get_earliest_session(dates);
    dates = rest;

    output.push(latest_session);

    // Add new session to list if required
    const after_latest = get_next_session(latest_session);
    if (after_latest != null) {
      dates.push(after_latest);
    }
  }

  return output;
}

export function reversed_repeat_dates_until<
  T extends { date: Date; every: number; ends: Date | null; index: number },
>(dates_input: T[], max_num: number, until?: Date): T[] {
  let dates = dates_input;
  const output: T[] = [];

  for (let i = 0; i < max_num; i++) {
    if (dates.length == 0) break;

    // Get latest session
    const [latest_session, rest] = get_earliest_session(dates, true);
    dates = rest;

    if (until && latest_session.date > until) break;

    output.push(latest_session);

    // Add new session to list if required
    const after_latest = get_next_session(latest_session, true);
    if (after_latest != null) {
      dates.push(after_latest);
    }
  }

  return output.toReversed();
}

export function repeat_dates_until<
  T extends { date: Date; every: number; ends: Date | null; index: number },
>(dates_input: T[], max_num: number, until?: Date): T[] {
  let dates = dates_input;
  const output: T[] = [];

  for (let i = 0; i < max_num; i++) {
    if (dates.length == 0) break;

    // Get latest session
    const [latest_session, rest] = get_earliest_session(dates);
    dates = rest;

    if (until && latest_session.date > until) break;

    output.push(latest_session);

    // Add new session to list if required
    const after_latest = get_next_session(latest_session);
    if (after_latest != null) {
      dates.push(after_latest);
    }
  }

  return output;
}
