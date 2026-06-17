import  express  from "express";
import authRoutes from "./routes/auth";
import spotRoutes from "./routes";
import { initServer } from "./utils/init";
import { perpRoutes } from "./routes/perps";

const app = express();

app.use(authRoutes);
app.use(spotRoutes);
app.use(perpRoutes);

initServer(app);

export default app;
