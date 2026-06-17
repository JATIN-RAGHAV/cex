# Balances
- Main Balance
- Spot Balance
- Perp Balancedf

# Memory
- Orderbook
- Balances
- Positions
- Fills

# Programms
- Backends
- Spot Engine
- Perp Engine

# Redis Streams
- Orders
- Fills
- Positions
- Balance Updates

# Controls

## Backend
- Simply authenticates and sends the orders to redis queue

## Engine
- Maintains balances

# Types or requests sent to Engine from Backend
- Make order (sends back a response)
- Update balance ( onramp )
- Create new user
- Cancel order ( doesn't send back a response )

# Function format
#### Input
- It has to be well defined and concise.
#### Output
- It also has to be well defined and concise.
- And should always have the following format.

```javascript
{
	error:true,
	response:string
} | {
	error:false,
	response:actual_return_type
}
```

# Perp Order workflow
Request is sent to the backend
```typescript
const makeSpotMarketOrder = z.object({
    orderType: z.literal(orderType.MARKET),
    quantity: z.number(),
    slippage: z.number().min(0).max(1),
    stock: z.string(),
    spotSide: z.enum(spotSide),
})

const makeSpotLimitOrder = z.object({
    orderType: z.literal(orderType.LIMIT),
    quantity: z.number(),
    stock: z.string(),
    spotSide: z.enum(spotSide),
    price: z.number(),
})
```

- The backend only attaches an OrderId to this and sends this off to Redis stream.
- The matching engine picks it up from there and matches it against the orderbook.
- This creates fills.
- These fills are sent to the back Redis stream.
- This is then picked up by the Liquidation Engine.
- Liquidation Engine has the existing user positions and now it calculates the new ones.
- Then these are send to a 3rd redis stream.
- The backend has been waiting for this stream to return.
- And now the backend has the fills and the updated position.
- This is sent to the frontend.
# Positions

```typescript
export interface position{
    quantity:number,
    side:perpSide,
    price:number,
    stock:string
}
```
## These are stored in User object
1. With the user object, ( both in memory and in DB )
```typescript
export interface positions {
    [perpSide.LONG]:position[],
    [perpSide.SHORT]:position[]
}
```

# Perps new order conditions

### Under 3 circumstances new orders are created
1. User wants to take a position
2. User wants to close their position
3. User is Liquidating

- The main point we are after is to find someone else at market price with the same quantity who is willing to take the position.
- For this we open a new Order at __same quantity__ at __Market price__ for the __opposite side__.
- This is send to the __Order Engine__ which finds fills for this opposite order.

1.  A new updated position is made on the Liquidation Engine side.
2. Only the filled amount is closed and the rest of the order quantity is cancelled since market order doesn't sit on the orderbook.
3. The filled quantity is closed, and for the quantity that is cancelled we gotta find someone with the opposite position and close their position force fully. by giving them their PnL.

# Data flow
## Matching Engine
### In Requests
1. New user request
2. onramp
3. New order

### Out Data
- Fills

# Fills making
- Same for both  the engines

### Variables to have under consideration
1. Fills
2. Remaining Quantity

### Process
1. For ASK and BID find the best price from the orderbook respectively.
2. For ASK best price is the Highest BID price and for BID it is the the lowest ASK price.
3. Then go through all the orders sitting at that price.
4. Now make fills and in each fills a few things happen.
- Update the fills variable.
- update Remainng Quantity
- update balance for the Maker.

### After the fills
1. If there are remaining quantity.
2. In case of LIMIT order add them to the orderbook.
3. In case of Market order cancel them.
4. And update user balance for both the maker and taker.

# Balance Update after Fill

##### Variables
1. Balance
2. LogBalance
3. DealPrice
4. EntryPrice
5. Quantity
######  INR BALANCE
1. Increased when __LONG__ or __ASK__.
2. Decreased when __SHORT__ or __BID__.
######  STOCK BALANCE
1. Increased when __BID__.
2. Decreased when __ASK__.
#### INR
###### LONG or ASK
1. Balance += dealPrice * Quantity
###### SHORT or BID
1. LogBalance -= entryPrice * Quantity
#### STOCK
###### ASK
1. LogBalance -= Quantity
###### BID
1. Balance += Quantity

# After a fill things to update
- This is Simply a matches between two different orders which are put up by users.

1. We update both the orders. We add the fill to the Maker's order and also to the Taker's order.
2. Then we update the Maker's balance and also the Taker's balance.

- We could update the Taker's balance after each fill or we could keep an average or total price sent or received after all the fills and update everything together at the end.

# Env
- Some variables are share and some are package specific.
- We define the shared variables in the project's root directory.
- Bun by default only loads the env variables from the directory where we are running a command from.
- And the package specific ones in the respective packages.
- So we use dotenv in the startup script of each package and load the variables from the global file and then the ones from the local file.
- This we each package on startup is guaranteed to have access to the variables.
- These variables are not used directly by the package. Instead there is a file `config.ts` which imports these variables and exports them and throws in case they are not there or gives them a default value.

# TODO
1. [ ] Change prices from numbers to strings or something more effecient.

# Startup
#### Backend
1. Load env variables from package level and the monorepo root level.

#### Spot Engine
1. Load user balances from DB
2. Load Markets from DB
3. Create Orderbook
4. Load env variables from global level

# Perp Order Input and output

``` Typescript
const createSpotMarketOrder = z.object({
    orderType: z.literal(orderType.MARKET),
    quantity: z.number(),
    slippage: z.number().min(0).max(100),
    marketId: z.number(),
    spotSide: z.enum(spotSide),
})

const createSpotLimitOrder = z.object({
    orderType: z.literal(orderType.LIMIT),
    quantity: z.number(),
    marketId: z.number(),
    spotSide: z.enum(spotSide),
    price: z.number(),
})
```

### Output
```typescript
{
	error:boolean,
	position:{
		quantity:number,
		price:number,
		market:number,
		side:enum(LONG,SHORT)
	}
}
```


# Perp Types
- There  are two possible variables which can chang..
1. `Order Side` -> `LONG` **OR** `SHORT`
2. `Order Type` -> `LIMIT` **OR** `MARKET`

|        | LONG      | SHORT     |
| ------ | --------- | --------- |
| LIMIT  | ↓ is good | ↑ is good |
| MARKET | ↓ is good | ↑ is good |

### LONG
- In case of a **LONG** a price that is equal or than the given price is good.
- Since a lower entry price will yield better profits.
- And there is not problem with the margin and stuff since we will make sure before the matching that the given margin and leverage are fine for the user.
- That is the leverage is not too high and that the margin is within the available balance of the user.
- And this would be done before the actual fills are formed, so we can just make the fills without any worries.

### SHORT
- In this too we are given a *Margin* and a *Price*, but the crazy part is that the a price that is either equal to the given price or a price that is higher then the given price is preferred here.
- This is because if we enter a **SHORT** at a higher entry price then the profit is also gonna be high.
- This though creates a problem, since the **MARGIN** is already fixed but the actual deal price is gonna be higher then what is entered, this causes the **LEVERAGE** to be higher.
- This is fine, but the **LEVERAGE** also has an upper limit to it.
- So what we do here is while we are making the fills in the orderbook, we will find the leverage for each fill made, and will keep making the fills till either the quantity is reached or the required leverage is just too high for the given market.
- Each market has it's own Limit for the leverage.
- And the leverage calculation is also gonna be cumulative, since we can't really divide the margin on per fill basis.

# Perp Order workflow
## Backend -> Perp Engine -> Liquidation Engine -> Backend

# Long and Short price Caps

- Leverage is calculated as
```javascript
const leverage = (price * quantity) / margin;
```
- Higher the price higher the leverage.
## Long
- In case of **Long** the lower the price the better.
- Therefore there is an upper limit to how high the Price can go.
- And before sending the order to orderbook function, in the validation part, this leverage is being checked.
- So we can just glide through the orderbook and keep making fills,
- We stop making fills in only three cases :
1. Either we have completed the quantity.
2. No order left in orderbook.
3. Best available price is higher then the entryPrice.

## Short
- In case of **SHORT** the higher the price the better.
- Therefore there is not upper limit to how high the price can go at the time of fill making.
- Thus the leverage for some order could be very high.
- Therefore after each fill along with the 3 conditions which are being checked in **LONG**
- So we gotta start at a price that is greater or equal to the give price, but is lower or equal to the price at which for the given quantity the resulting leverage would be lower or equal to the max allowed Leverage for that market.