import { Router } from "express";
import { indexpage } from "../controller/index.mjs";

const router = Router(); 

router.get('/' , indexpage)

export default router