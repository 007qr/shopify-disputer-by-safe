const errorToString = (err: unknown): string => {
    if (err instanceof Error) {
      return err.message || "An unknown error occurred.";
    }
    if (typeof err === "string") {
      return err;
    }
    if (err && typeof err === "object" && "message" in err) {
      return String(err.message) || "An unknown error occurred.";
    }
    return "An unexpected error occurred.";
  };
  
  export const ErrorUtil = {
    errorToString,
  };
  