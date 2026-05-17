import "express";

// types/express.d.ts
declare global {
  namespace Express {
    interface Request {
      user: {
        userId: number;
        username: string;
      };
    }
  }
}
