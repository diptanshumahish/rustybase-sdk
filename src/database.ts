import { RustyBaseClient } from "./client";
import { Collection } from "./collection";
import { ListCollectionsResponse } from "./types";

export class Database {
  constructor(
    public readonly client: RustyBaseClient,
    public readonly name: string,
  ) {}

  collection(name: string): Collection {
    return new Collection(this, name);
  }

  async listCollections(): Promise<string[]> {
    const data = await this.client.request<ListCollectionsResponse>(
      `/db/${this.name}/collections`,
    );
    return data.collections;
  }
}
