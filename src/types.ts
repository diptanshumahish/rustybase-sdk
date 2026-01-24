/** Arbitrary JSON object representing a BSON document */
export interface Document {
  [key: string]: any;
}

export type Role = "read" | "readWrite" | "dbAdmin" | "userAdmin" | "root";

export interface ErrorResponse {
  error: string;
  code: number;
}

// Request Models
export interface LoginRequest {
  username: string;
  password: string;
  database: string;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

export interface CreateUserRequest {
  username: string;
  password: string;
  database: string;
  roles: Role[];
}

export interface InsertRequest {
  documents: Document[];
}

export interface FindRequest {
  filter?: Document;
  projection?: Document;
  sort?: Document;
  limit?: number;
  skip?: number;
}

export interface UpdateRequest {
  filter: Document;
  update: Document;
  upsert?: boolean;
}

export interface DeleteRequest {
  filter: Document;
}

export interface AggregateRequest {
  pipeline: Document[];
}

export interface RenameCollectionRequest {
  new_name: string;
}

export interface CreateDatabaseRequest {
  name: string;
}

// Response Models
export interface LoginResponse {
  success: boolean;
  username: string;
  connection_string: string;
  access_token: string;
  refresh_token: string;
  message: string;
}

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
}

export interface CreateUserResponse {
  user_id: string;
  username: string;
}

export interface InsertResponse {
  inserted_ids: string[];
  inserted_count: number;
}

export interface FindResponse {
  documents: Document[];
  count: number;
  total: number;
  total_count?: number;
}

export interface UpdateResponse {
  matched_count: number;
  modified_count: number;
}

export interface DeleteResponse {
  deleted_count: number;
}

export interface AggregateResponse {
  documents: Document[];
}

export interface SchemaResponse {
  schema: Document;
  document_count: number;
}

export interface ListDatabasesResponse {
  databases: string[];
}

export interface ListCollectionsResponse {
  collections: string[];
}

export interface FindOptions {
  projection?: Document;
  sort?: Document;
  limit?: number;
  skip?: number;
  autoIndexing?: boolean;
}
