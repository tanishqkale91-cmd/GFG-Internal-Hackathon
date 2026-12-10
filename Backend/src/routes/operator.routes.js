import { Router } from "express"
import { body, param } from "express-validator"
import { createOperator, listOperators, resetOperatorPassword, respondToOffer } from "../controllers/operator.controller.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import { USER_ROLES } from "../constants.js"
import validate from "../middlewares/validate.middleware.js"

const router = Router()

router.get("/", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), listOperators)

router.post("/", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    body("name").isString().trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().normalizeEmail().withMessage("A valid email is required"),
    body("password").isString().isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
], validate, createOperator)

router.patch("/:operatorId/password", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    param("operatorId").isMongoId().withMessage("Invalid operator ID"),
    body("password").isString().isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
], validate, resetOperatorPassword)

router.post("/dispatch/:requestId/respond", verifyJWT, authorizeRoles(USER_ROLES.OPERATOR), [
    param("requestId").isMongoId().withMessage("Invalid dispatch request ID"),
    body("action").isIn(["accepted", "declined"]).withMessage("Action must be accepted or declined")
], validate, respondToOffer)

export default router