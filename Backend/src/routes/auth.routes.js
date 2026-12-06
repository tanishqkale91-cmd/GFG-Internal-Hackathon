import { Router } from "express"
import { body } from "express-validator"
import { getCurrentUser, login, logout, register } from "../controllers/auth.controller.js"
import { verifyJWT } from "../middlewares/auth.middleware.js"

const router = Router()

const registerValidation = [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("password").isString().isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
]

const loginValidation = [
    body("email").trim().isEmail().withMessage("A valid email is required").normalizeEmail(),
    body("password").isString().notEmpty().withMessage("Password is required")
]

router.post("/register", registerValidation, register)
router.post("/login", loginValidation, login)
router.post("/logout", verifyJWT, logout)
router.get("/me", verifyJWT, getCurrentUser)

export default router
