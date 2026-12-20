import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { authMiddleware } from "./middleware/auth.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { attendanceRouter } from "./routes/attendance.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { breakRecordRouter } from "./routes/break-record.routes.js";
import { companyRouter } from "./routes/company.routes.js";
import { documentRouter } from "./routes/document.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { reportRouter } from "./routes/report.routes.js";
import { settingsRouter } from "./routes/settings.routes.js";
import { studentRouter } from "./routes/student.routes.js";
import { summaryRouter } from "./routes/summary.routes.js";

export const app = express();

app.use(
  cors({
    origin: env.FRONTEND_URL,
  }),
);
app.use(express.json());
app.use("/api/health", healthRouter);
app.use("/api", authMiddleware);
app.use("/api", authRouter);
app.use("/api/students", studentRouter);
app.use("/api/companies", companyRouter);
app.use("/api/documents", documentRouter);
app.use("/api/attendance", attendanceRouter);
app.use("/api", breakRecordRouter);
app.use("/api/settings", settingsRouter);
app.use("/api", summaryRouter);
app.use("/api/reports", reportRouter);

app.use(errorHandler);
