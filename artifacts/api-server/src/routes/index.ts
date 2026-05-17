import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import bookingsRouter from "./bookings";
import subAdminsRouter from "./subAdmins";
import usersRouter from "./users";
import otpRouter from "./otp";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(bookingsRouter);
router.use(subAdminsRouter);
router.use(usersRouter);
router.use(otpRouter);

export default router;
