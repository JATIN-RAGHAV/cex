import  express  from "express";
import authRoutes from "./routes/auth";
import orderRoutes from "./routes";
import { initServer } from "./utils/init";

const app = express();

app.use(authRoutes);
app.use(orderRoutes);

initServer(app);

export default app;
