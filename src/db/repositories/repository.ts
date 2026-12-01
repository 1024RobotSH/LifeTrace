import type { Table, UpdateSpec } from "dexie";
import { createId } from "../../utils/id";
import type { EntityBase, EntityCreate } from "../models";

export class Repository<T extends EntityBase> {
  protected readonly table: Table<T, string>;
  private readonly now: () => number;
  private readonly idFactory: () => string;

  constructor(
    table: Table<T, string>,
    now: () => number = Date.now,
    idFactory: () => string = createId,
  ) {
    this.table = table;
    this.now = now;
    this.idFactory = idFactory;
  }

  async create(input: EntityCreate<T>): Promise<T> {
    const timestamp = this.now();
    const entity = {
      ...input,
      id: input.id ?? this.idFactory(),
      createdAt: input.createdAt ?? timestamp,
      updatedAt: input.updatedAt ?? timestamp,
      deletedAt: input.deletedAt ?? null,
    } as unknown as T;

    await this.table.add(entity);
    return entity;
  }

  async getById(id: string): Promise<T | undefined> {
    const entity = await this.table.get(id);
    return entity?.deletedAt === null ? entity : undefined;
  }

  async getAll(): Promise<T[]> {
    return this.table
      .toCollection()
      .filter((entity) => entity.deletedAt === null)
      .toArray();
  }

  async findBy<K extends keyof T>(index: K, value: T[K]): Promise<T[]> {
    const indexName = String(index);
    if (
      value !== null &&
      this.table.schema.indexes.some(
        (candidate) => candidate.name === indexName,
      )
    ) {
      return this.table
        .where(indexName)
        .equals(value as never)
        .filter((entity) => entity.deletedAt === null)
        .toArray();
    }

    return this.table
      .toCollection()
      .filter((entity) => entity.deletedAt === null && entity[index] === value)
      .toArray();
  }

  async update(
    id: string,
    changes: Partial<Omit<T, "id" | "createdAt">>,
  ): Promise<boolean> {
    const entity = await this.getById(id);
    if (!entity) return false;

    await this.table.update(id, {
      ...changes,
      updatedAt: this.now(),
    } as UpdateSpec<T>);
    return true;
  }

  async softDelete(id: string): Promise<boolean> {
    const entity = await this.getById(id);
    if (!entity) return false;

    const timestamp = this.now();
    await this.table.update(id, {
      deletedAt: timestamp,
      updatedAt: timestamp,
    } as unknown as UpdateSpec<T>);
    return true;
  }
}
