import { AccessPayload } from "../utils/tokens";

declare global {
  namespace Express {
    interface Request {
      user?: AccessPayload;
      rawBody?: Buffer;
    }
  }
}

export {};
