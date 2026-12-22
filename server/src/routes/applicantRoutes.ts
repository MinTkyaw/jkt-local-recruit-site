import express from "express";
import {
	storeApplicant,
	getApplicantsByJob,
	downloadCvsAsZip,
	removeApplicants,
	changeApplicantStatus,
} from "../controllers/applicantController.js";
import { uploadApplicationCV } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/", uploadApplicationCV, storeApplicant);
router.get("/job/:jobId", getApplicantsByJob);
router.get("/job/:jobId/download-zip", downloadCvsAsZip);
router.patch("/:id/status", changeApplicantStatus);
router.delete("/", removeApplicants);
router.delete("/:id", removeApplicants);

export default router;
