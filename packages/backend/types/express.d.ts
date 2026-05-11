// types/express.d.ts
declare global {
  namespace Express {
    interface Request {
      user: {
        userId: string;
        username: string;
      };
    }
  }
}

export {}; // makes this a module, required for declaration merging to work
