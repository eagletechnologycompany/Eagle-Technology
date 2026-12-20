export interface DatabaseAdapter {
  readonly dialect: "sqlite" | "postgresql" | "mongodb";
  healthCheck(): boolean;
  close(): void;
}
