import express, { Request, Response, Express } from "express";
/*representing single purchase.*/

interface Purchase {
    storeLocation: string;
    amount: number;
    basePoints: number;
    statusMultiplier: number;
    preferredMultiplier: number;
    totalMultiplier: number;
    earned: number;
    date: string;
}

/*representing a customer*/
interface Customer {
    id: number;
    name: string;
    status: "GOLD" | "SILVER" | "BRONZE";
    points: number;
    lastPurchaseDate: string;
    email?: string;
    preferredStore?: string;
    joinDate: string;
    notifications: boolean;
    lastStatusChange?: string;
    purchases: Purchase[];
}

const customers: Customer[] = [
    {
        id: 1,
        name: "John Smith",
        status: "SILVER",
        points: 450,
        lastPurchaseDate: "2024-02-15",
        joinDate: "2023-06-15",
        notifications: true,
        preferredStore: "Downtown",
        purchases: [],
    },
    {
        id: 2,
        name: "Jane Doe",
        status: "GOLD",
        points: 850,
        lastPurchaseDate: "2024-03-01",
        email: "jane.doe@email.com",
        joinDate: "2023-01-20",
        notifications: false,
        purchases: [],
    },
];

const app: Express = express();
app.use(express.json());

/* Constants */
const STATUS_MULTIPLIERS = {
    BRONZE: 1.0,
    SILVER: 1.1,
    GOLD: 1.5,
};
const PREFERRED_STORE_MULTIPLIER = 1.25;
const MAX_MULTIPLIER = 3.0;

function normalizeStore(store?: string) {
    return store?.trim().toLowerCase();
}

app.get("/api/customers/:id", (req: Request, res: Response): void => {
    const customerId: number = parseInt(req.params.id);
    const customer: Customer | undefined = customers.find(
        (c) => c.id === customerId
    );
    if (customer) {
        res.json(customer);
    } else {
        res.status(404).send("Customer not found");
    }
});

app.post("/api/customers/:id/purchase", (req: Request, res: Response): void => {
    const customerId: number = parseInt(req.params.id);
    const customer: Customer | undefined = customers.find(
        (c) => c.id === customerId
    );
    if (!customer) {
        res.status(404).send("Customer not found");
        return;
    }

    const purchaseAmount: number = req.body.amount;
    const storeLocation: string = req.body.storeLocation;

    if (typeof purchaseAmount !== "number" || purchaseAmount <= 0) {
        res.status(400).send("Invalid amount");
        return;
    }
    if (typeof storeLocation !== "string") {
        res.status(400).send("Store location required");
        return;
    }

    /*Base points*/
    const basePoints = Math.floor(purchaseAmount / 10);

    /*Status multiplier*/
    const statusMultiplier = STATUS_MULTIPLIERS[customer.status];

    /*Preferred store bonus*/
    const isPreferred =
        normalizeStore(storeLocation) === normalizeStore(customer.preferredStore);
    const preferredMultiplier = isPreferred ? PREFERRED_STORE_MULTIPLIER : 1.0;
    /*Total multiplier (capped at 3.0)*/
    let totalMultiplier = statusMultiplier * preferredMultiplier;
    if (totalMultiplier > MAX_MULTIPLIER) {
        totalMultiplier = MAX_MULTIPLIER;
    }

    /*Final earned points*/
    const earned = Math.floor(basePoints * totalMultiplier);

    /*Update customer*/
    customer.points += earned;
    customer.lastPurchaseDate = new Date().toISOString();

    /*Update status*/
    if (customer.points >= 750) {
        customer.status = "GOLD";
        customer.lastStatusChange = new Date().toISOString();
    } else if (customer.points >= 500) {
        customer.status = "SILVER";
        customer.lastStatusChange = new Date().toISOString();
    } else {
        customer.status = "BRONZE";
        customer.lastStatusChange = new Date().toISOString();
    }

    /*Save purchase record*/
    customer.purchases.push({
        storeLocation,
        amount: purchaseAmount,
        basePoints,
        statusMultiplier,
        preferredMultiplier,
        totalMultiplier,
        earned,
        date: customer.lastPurchaseDate,
    });

    res.json(customer);
});

/* Update customer preferences, such as notifications, preferred store, and email. */
app.patch(
    "/api/customers/:id/preferences",
    (req: Request, res: Response): void => {
        const customerId: number = parseInt(req.params.id);
        const customer: Customer | undefined = customers.find(
            (c) => c.id === customerId
        );
        if (!customer) {
            res.status(404).send("Customer not found");
            return;
        }

        if (typeof req.body.notifications === "boolean") {
            customer.notifications = req.body.notifications;
        }
        if (typeof req.body.preferredStore === "string") {
            customer.preferredStore = req.body.preferredStore;
        }
        if (typeof req.body.email === "string") {
            customer.email = req.body.email;
        }

        res.json(customer);
    }
);

app.post("/api/customers/:id/adjust", (req: Request, res: Response): void => {
    const customerId: number = parseInt(req.customers.id);
    const customer: Customer | undefined = customers.find((c) => c.id === customerId);

    if (!customer) {
        res.status(404).send("Customer not found");
        return;
    }

    const adjustment: number = req.body.adjustment; 
    if (typeof adjustment== "number") {
        res.status(400).send("Adjustment must be a number either positive or negative.");
        return;
    }

    /*adjustment can be below zero*/
    customer.points = Math.max(0, customer.points + adjustment);

    /* Update status*/
    if (customer.points >= 750) {
        customer.status = "GOLD";
    } else if (customer.points >= 600) {
        customer.status = "SILVER";
    } else {
        customer.status = "BRONZE";
    }
});

export default app;
