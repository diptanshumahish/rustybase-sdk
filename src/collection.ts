import { Database } from "./database";
import {
  Document,
  InsertResponse,
  FindResponse,
  FindOptions,
  UpdateResponse,
  DeleteResponse,
  SchemaResponse,
  AggregateResponse,
  FindRequest,
} from "./types";

export class Collection {
  constructor(
    public readonly db: Database,
    public readonly name: string,
  ) {}

  private get path() {
    return `/db/${this.db.name}/collection/${this.name}`;
  }

  async insertOne(doc: Document): Promise<string> {
    const response = await this.insertMany([doc]);
    return response.inserted_ids[0];
  }

  async insertMany(
    docs: Document[],
    options: { chunkSize?: number } = {},
  ): Promise<InsertResponse> {
    const results: InsertResponse = {
      inserted_ids: [],
      inserted_count: 0,
    };

    let index = 0;
    while (index < docs.length) {
      let chunkSize = options.chunkSize || this.db.client.maxPayloadSize;
      let count = 0;
      let size = 0;

      for (let i = index; i < docs.length; i++) {
        const docSize = JSON.stringify(docs[i]).length + 1;
        if (size + docSize > chunkSize && count > 0) break;
        size += docSize;
        count++;
      }

      const chunk = docs.slice(index, index + count);

      try {
        const response = await this.db.client.request<InsertResponse>(
          `${this.path}/insert`,
          {
            method: "POST",
            body: JSON.stringify({ documents: chunk }),
          },
        );

        results.inserted_ids.push(...(response.inserted_ids || []));
        results.inserted_count += response.inserted_count || 0;
        index += count;
      } catch (error: any) {
        if (
          (error.status === 412 || error.status === 413) &&
          chunk.length > 1
        ) {
          this.db.client.maxPayloadSize = Math.floor(size * 0.5);
          continue;
        }
        throw error;
      }
    }

    return results;
  }

  async find(
    filter: Document = {},
    options: FindOptions = {},
  ): Promise<{ documents: Document[]; count: number; total: number }> {
    const { autoIndexing, ...restOptions } = options;
    const body: any = {
      filter,
      ...restOptions,
    };
    if (autoIndexing !== undefined) {
      body.auto_indexing = autoIndexing;
    }
    const response = await this.db.client.request<FindResponse>(
      `${this.path}/find`,
      {
        method: "POST",
        body: JSON.stringify(body),
      },
    );
    return {
      documents: response.documents,
      count: response.count,
      total: response.total ?? response.total_count ?? 0,
    };
  }

  async findOne(filter: Document = {}): Promise<Document | null> {
    const { documents } = await this.find(filter, { limit: 1 });
    return documents.length > 0 ? documents[0] : null;
  }

  async updateOne(
    filter: Document,
    update: Document,
    options?: { upsert?: boolean },
  ): Promise<UpdateResponse> {
    return this.db.client.request<UpdateResponse>(`${this.path}/update`, {
      method: "POST",
      body: JSON.stringify({ filter, update, ...options }),
    });
  }

  async deleteOne(filter: Document): Promise<DeleteResponse> {
    return this.db.client.request<DeleteResponse>(`${this.path}/delete`, {
      method: "POST",
      body: JSON.stringify({ filter }),
    });
  }

  async aggregate(pipeline: Document[]): Promise<Document[]> {
    const response = await this.db.client.request<AggregateResponse>(
      `${this.path}/aggregate`,
      {
        method: "POST",
        body: JSON.stringify({ pipeline }),
      },
    );
    return response.documents;
  }

  async getSchema(): Promise<SchemaResponse> {
    return this.db.client.request<SchemaResponse>(`${this.path}/schema`);
  }

  async drop(): Promise<boolean> {
    await this.db.client.request(this.path, {
      method: "DELETE",
    });
    return true;
  }

  async rename(newName: string): Promise<boolean> {
    await this.db.client.request(this.path, {
      method: "PUT",
      body: JSON.stringify({ new_name: newName }),
    });
    return true;
  }
}
