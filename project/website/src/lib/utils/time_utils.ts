import dayjs from "#lib/dayjs.ts";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function get_next_month() {
  return MONTHS[(new Date().getMonth() + 1) % 12];
}

export function month_string_from_getMonth(num: number) {
  return MONTHS[num];
}

export function shortdate_string_from_date(
  d: Date,
  always_year: boolean = false,
) {
  const _dayjs = dayjs(d);

  const month = MONTHS[d.getMonth()].slice(0, 3);
  const day = _dayjs.get("date");
  const year = _dayjs.get("year");

  return `${month} ${day}${year != dayjs().get("year") || always_year ? " " + year : ""}`;
}
