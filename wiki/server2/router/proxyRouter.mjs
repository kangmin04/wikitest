import { Router } from "express";
import { proxyWiki } from "../controller/proxy.mjs";

const router = Router(); 

router.get('/:code' , proxyWiki)

export default router