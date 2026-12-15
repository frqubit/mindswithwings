export function enforce<T>(d: T) {
  return d;
}

export function mapRecord<K extends PropertyKey, V, U>(
  record: Record<K, V>,
  fn: (value: V, key: K) => U,
): Record<K, U> {
  const result = {} as Record<K, U>;
  for (const key in record) {
    if (Object.prototype.hasOwnProperty.call(record, key)) {
      result[key] = fn(record[key], key);
    }
  }

  return result;
}

export function is_enum<E extends Record<string, string>>(
  value: unknown,
  enum_: E,
): value is E {
  return typeof value === 'string' && Object.values(enum_).includes(value);
}

export type OptionalIfUndefined<T> = {
  [K in keyof T as undefined extends T[K] ? K : never]?: T[K];
} & {
  [K in keyof T as undefined extends T[K] ? never : K]: T[K];
} extends infer O
  ? { [K in keyof O]: O[K] }
  : never;

export type LastElement<T extends readonly any[]> = T extends readonly [
  ...any[],
  infer Last,
]
  ? Last
  : never;

export function isSameClass<T extends object>(a: unknown, b: T): a is T {
  if (
    typeof a !== 'object' ||
    a === null ||
    typeof b !== 'object' ||
    b === null
  ) {
    return false;
  }

  return a.constructor === b.constructor;
}
