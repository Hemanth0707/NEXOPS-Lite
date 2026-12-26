const mongoose = require("mongoose");
const router = require("express").Router();
const Incident = require("../models/Incident");
const { requireAuth } = require("../middleware/auth");

const ALLOWED_STATUSES = Incident.schema.path("status").enumValues;

router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const incidents = await Incident.find().sort({ createdAt: -1 });
    res.status(200).json(incidents);
  } catch (error) {
    console.error("Failed to fetch incidents:", error.message);
    res.status(500).json({ error: "Could not load incidents" });
  }
});

router.post("/", async (req, res) => {
  try {
    const { title, service, severity, status } = req.body || {};
    const payload = { title, service };

    if (severity !== undefined) {
      payload.severity = severity;
    }
    if (status !== undefined) {
      payload.status = status;
    }

    const incident = await Incident.create(payload);
    res.status(201).json(incident);
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      const details = error.errors
        ? Object.values(error.errors)
            .map((err) => err.message)
            .join(", ")
        : error.message;
      return res.status(400).json({
        error: details || "Check the incident fields",
      });
    }

    console.error("Failed to create incident:", error.message);
    res.status(500).json({ error: "Could not save incident" });
  }
});

router.patch("/:id", async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ error: "Invalid incident ID" });
  }

  const { status } = req.body || {};

  if (typeof status !== "string" || !ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({
      error: `Status must be one of: ${ALLOWED_STATUSES.join(", ")}`,
    });
  }

  try {
    const incident = await Incident.findByIdAndUpdate(
      id,
      { status },
      { returnDocument: "after", runValidators: true }
    );

    if (!incident) {
      return res.status(404).json({ error: "Incident not found" });
    }

    res.status(200).json(incident);
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      const details = error.errors
        ? Object.values(error.errors)
            .map((err) => err.message)
            .join(", ")
        : error.message;
      return res.status(400).json({
        error: details || "Check the status field",
      });
    }

    console.error("Failed to update incident status:", error.message);
    res.status(500).json({ error: "Could not update incident status" });
  }
});

module.exports = router;
