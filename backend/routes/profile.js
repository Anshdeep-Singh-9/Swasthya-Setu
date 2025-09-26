import express from "express";
import  { add_doc, fetch_doc } from "../controllers/profileController.js"
const router= express.Router();
import multer from "multer"

const upload= multer();

router.post("/add_doc", upload.single("document"), add_doc);

router.get("/fetch_doc", fetch_doc);

export default router;