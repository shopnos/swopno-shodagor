// cPanel Passenger entry point. Next.js standalone output starts its own HTTP server.
process.env.NODE_ENV = "production";
process.env.HOSTNAME = process.env.HOSTNAME || "0.0.0.0";
require("./.next/standalone/server.js");
