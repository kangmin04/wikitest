import { Router } from "express";
import { proxySearch, proxyWiki } from "../controller/proxy.mjs";

const router = Router(); 

router.get('/:code' , proxyWiki)
router.get('/:code/wiki/:title' , proxySearch)
export default router