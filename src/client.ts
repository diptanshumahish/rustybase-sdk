import { Database } from "./database";
import { RustyBaseError } from "./error";
import {
  LoginRequest,
  LoginResponse,
  CreateUserRequest,
  CreateUserResponse,
  RefreshTokenResponse,
  ListDatabasesResponse,
} from "./types";
import { signRequest } from "./utils/crypto";

export interface ClientConfig {
  connectionString?: string;
  baseUrl?: string;
  useRequestSigning?: boolean;
}

export class RustyBaseClient {
  private _baseUrl: string = "";
  private _connectionString: string | null = null;
  private _accessToken: string | null = null;
  private _refreshToken: string | null = null;
  private _useRequestSigning: boolean = false;
  private _maxPayloadSize: number = 2.5 * 1024 * 1024; // Default 4MB
  private _parsedCredentials: {
    username?: string;
    password?: string;
    database?: string;
    authSource?: string;
  } | null = null;

  constructor(config: ClientConfig) {
    if (config.connectionString) {
      this._connectionString = config.connectionString;
      this.parseConnectionString(config.connectionString);
    } else if (config.baseUrl) {
      this._baseUrl = config.baseUrl.replace(/\/$/, "");
    } else {
      // Fallback to environment variables
      const envUrl =
        typeof process !== "undefined"
          ? process.env.RUSTYBASE_URL || process.env.RUSTYBASE_CONN
          : undefined;
      if (envUrl) {
        if (envUrl.startsWith("rustybase://")) {
          this._connectionString = envUrl;
          this.parseConnectionString(envUrl);
        } else {
          this._baseUrl = envUrl.replace(/\/$/, "");
        }
      }
    }
    this._useRequestSigning = config.useRequestSigning || false;
  }

  private parseConnectionString(conn: string) {
    try {
      // rustybase://[user:pass@]host:port/database[?authSource=source]
      const regex =
        /^rustybase:\/\/(([^:]+):([^@]+)@)?([^:/]+)(:(\d+))?\/([^?]+)(\?authSource=(.+))?$/;
      const match = conn.match(regex);

      if (!match) {
        throw new Error("Invalid connection string format");
      }

      const [, , username, password, host, , port, database, , authSource] =
        match;
      const finalHost = host || "127.0.0.1";
      const finalPort = port || "3000";

      this._baseUrl = `http://${finalHost}:${finalPort}`;

      this._parsedCredentials = {
        username,
        password,
        database,
        authSource,
      };
    } catch (error) {
      throw new RustyBaseError(
        `Failed to parse connection string: ${(error as Error).message}`,
      );
    }
  }

  get baseUrl() {
    return this._baseUrl;
  }

  get maxPayloadSize() {
    return this._maxPayloadSize;
  }

  set maxPayloadSize(size: number) {
    this._maxPayloadSize = size;
  }

  async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${this._baseUrl}${path}`;
    const headers = new Headers(options.headers || {});

    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    // Header Selection Logic
    if (this._useRequestSigning && this._accessToken) {
      const body = options.body
        ? typeof options.body === "string"
          ? options.body
          : JSON.stringify(options.body)
        : "";
      const { signature, timestamp } = await signRequest(
        this._accessToken,
        options.method || "GET",
        path,
        body,
      );

      // Extract target database from path if possible (/db/:db/...)
      const dbMatch = path.match(/^\/db\/([^/]+)/);
      const targetDb = dbMatch
        ? dbMatch[1]
        : this._parsedCredentials?.database || "admin";

      headers.set("Authorization", `Bearer ${this._accessToken}`);
      headers.set("X-RB-Username", this._parsedCredentials?.username || "");
      headers.set("X-RB-Database", targetDb);
      headers.set("X-RB-Timestamp", timestamp);
      headers.set("X-RB-Signature", signature);

      // Robust logging for both Node and Browser
      const isDev =
        typeof process !== "undefined"
          ? process.env.NODE_ENV === "development"
          : (globalThis as any).import?.meta?.env?.MODE === "development" ||
            true;

      if (isDev) {
        console.debug(`[RustyBase] Signed Request:`, {
          method: options.method || "GET",
          path,
          targetDb,
          timestamp,
          signature,
        });
      }
    } else if (this._accessToken) {
      headers.set("Authorization", `Bearer ${this._accessToken}`);
    } else if (this._connectionString) {
      headers.set("X-Connection-String", this._connectionString);
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 && this._refreshToken) {
      // Try refresh
      const refreshed = await this.refreshTokens();
      if (refreshed) {
        // Retry once
        return this.request<T>(path, options);
      }
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new RustyBaseError(
        errorData.error || response.statusText,
        response.status,
        errorData.code,
      );
    }

    return response.json() as Promise<T>;
  }

  private async refreshTokens(): Promise<boolean> {
    try {
      const response = await fetch(`${this._baseUrl}/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: this._refreshToken }),
      });

      if (!response.ok) {
        this._accessToken = null;
        this._refreshToken = null;
        return false;
      }

      const data: RefreshTokenResponse = await response.json();
      this._accessToken = data.access_token;
      this._refreshToken = data.refresh_token;
      return true;
    } catch (err) {
      this._accessToken = null;
      this._refreshToken = null;
      return false;
    }
  }

  async login(credentials?: LoginRequest): Promise<LoginResponse> {
    const loginData = credentials || this._parsedCredentials;

    if (!loginData || !loginData.username || !loginData.password) {
      throw new RustyBaseError(
        "No credentials provided for login and no credentials found in connection string",
      );
    }

    const username = loginData.username;
    const password = loginData.password;
    let database = loginData.database || "admin";

    if (!credentials && this._parsedCredentials?.authSource) {
      database = this._parsedCredentials.authSource;
    }

    const data = await this.request<LoginResponse>("/login", {
      method: "POST",
      body: JSON.stringify({
        username,
        password,
        database,
      }),
    });

    if (data.success) {
      this._accessToken = data.access_token;
      this._refreshToken = data.refresh_token;
      this._connectionString = data.connection_string;

      // Update parsed credentials from the new connection string if available
      if (this._connectionString) {
        this.parseConnectionString(this._connectionString);
      }
    }

    return data;
  }

  db(dbName: string): Database {
    return new Database(this, dbName);
  }

  async listDatabases(): Promise<string[]> {
    const data = await this.request<ListDatabasesResponse>("/db");
    return data.databases;
  }

  async createDatabase(name: string): Promise<boolean> {
    await this.request("/db", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    return true;
  }

  admin = {
    createUser: async (
      user: CreateUserRequest,
    ): Promise<CreateUserResponse> => {
      return this.request<CreateUserResponse>("/admin/users/create", {
        method: "POST",
        body: JSON.stringify(user),
      });
    },
    wipeAllData: async (): Promise<boolean> => {
      await this.request("/admin/wipe-all-data", {
        method: "DELETE",
      });
      return true;
    },
  };
}
