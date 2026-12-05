const express = require("express");
const logger = require("morgan");
const indexRouter = require("./server/routes");
const errorHandler = require("./server/middleware/errorHandler");
const AppError = require("./server/utils/AppError");

const app = express();

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use("/api/v1", indexRouter);

app.use((req, res, next) => next(new AppError(404, "Route not found")));
app.use(errorHandler);

module.exports = app;
