export class RustyBaseError extends Error {
  constructor(
    public message: string,
    public status?: number,
    public code?: number,
  ) {
    super(message);
    this.name = "RustyBaseError";
    Object.setPrototypeOf(this, RustyBaseError.prototype);
  }
}
