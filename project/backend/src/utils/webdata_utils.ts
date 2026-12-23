import {
  BuiltinSerdeType,
  DeFailure,
  MappedToSerde,
  Serde,
  SerdeT,
  SerFailure,
  UnmappedFromSerde,
} from './serde_utils';
import { LastElement } from './type_utils';

type MappedToSerdeVersionables<T extends readonly MappedToSerde<any>[]> = {
  -readonly [K in keyof T]: Serde<UnmappedFromSerde<T[K]>>;
};

function map_to_serde_versionables<
  const T extends readonly MappedToSerde<any>[],
>(arr: T): { -readonly [K in keyof T]: Serde<UnmappedFromSerde<T[K]>> } {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  return arr.map((v) => BuiltinSerdeType.versionable_object(v)) as any;
}

export class WebdataSchema<const T extends readonly MappedToSerde<any>[]> {
  private serde_table: MappedToSerdeVersionables<T>;
  private _any_serde: Serde<SerdeT<MappedToSerdeVersionables<T>[number]>>;
  private _latest_serde: LastElement<typeof this.serde_table>;

  public constructor(serde_table: T) {
    this.serde_table = map_to_serde_versionables(serde_table);
    this._any_serde = BuiltinSerdeType.versioned(this.serde_table);
    this._latest_serde = this.serde_table[
      this.serde_table.length - 1
    ] as LastElement<MappedToSerdeVersionables<T>>;
  }

  public get latest_serde(): LastElement<typeof this.serde_table> {
    return this._latest_serde;
  }

  public get any_serde(): Serde<SerdeT<MappedToSerdeVersionables<T>[number]>> {
    return this._any_serde;
  }

  public serialize(v: UnmappedFromSerde<LastElement<T>>): string | SerFailure {
    return this._any_serde.ser(
      v as SerdeT<MappedToSerdeVersionables<T>[number]>,
    );
  }

  public serialize_any(v: SerdeT<typeof this._any_serde>): string | SerFailure {
    return this._any_serde.ser(v);
  }

  public deserialize(v: string): SerdeT<typeof this._any_serde> | DeFailure {
    return this._any_serde.de(v);
  }
}

export type LatestWebdataSchemaT<T extends WebdataSchema<any>> =
  T extends WebdataSchema<infer S> ? UnmappedFromSerde<LastElement<S>> : never;

export type WebdataSchemaT<T extends WebdataSchema<any>> =
  T extends WebdataSchema<infer S>
    ? SerdeT<MappedToSerdeVersionables<S>[number]>
    : never;
