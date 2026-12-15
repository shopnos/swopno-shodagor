// cPanel Passenger entry point. Next.js standalone output starts its own HTTP server.
process.env.NODE_ENV = "production";
process.env.HOSTNAME = process.env.HOSTNAME || "0.0.0.0";
import("./.next/standalone/server.js").catch((error) => {
  console.error("Unable to start the Siyabah Next.js server:", error);
  process.exit(1);
});
