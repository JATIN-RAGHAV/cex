import  express  from "express";
import authRoutes from "./routes/auth";
import orderRoutes from "./routes";
import { updateInMemoryBalanceOnStartup } from "./utils/asyncAwait";

const PORT = 3000;
const app = express();

app.use(authRoutes);
app.use(orderRoutes);

app.listen(PORT , () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

await updateInMemoryBalanceOnStartup();

export default app;
