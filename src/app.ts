import express, { Request, Response, Express } from "express";

/**
 * Interface representing a single purchase.
 */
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

/**
 * Interface representing a customer.
 */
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

/** --- Constants --- */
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

/**
 * Retrieve a customer by ID.
 */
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

/**
 * Record a purchase for a customer and update status based on points.
 */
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

    // 1. Base points
    const basePoints = Math.floor(purchaseAmount / 10);

    // 2. Status multiplier
    const statusMultiplier = STATUS_MULTIPLIERS[customer.status];

    // 3. Preferred store bonus
    const isPreferred =
        normalizeStore(storeLocation) === normalizeStore(customer.preferredStore);
    const preferredMultiplier = isPreferred ? PREFERRED_STORE_MULTIPLIER : 1.0;

    // 4. Total multiplier (capped at 3.0)
    let totalMultiplier = statusMultiplier * preferredMultiplier;
    if (totalMultiplier > MAX_MULTIPLIER) {
        totalMultiplier = MAX_MULTIPLIER;
    }

    // 5. Final earned points
    const earned = Math.floor(basePoints * totalMultiplier);

    // 6. Update customer
    customer.points += earned;
    customer.lastPurchaseDate = new Date().toISOString();

    // 7. Update status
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

    // 8. Save purchase record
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

/**
 * Update customer preferences, such as notifications, preferred store, and email.
 */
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

export default app;
