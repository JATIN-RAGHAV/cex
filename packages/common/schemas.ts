export interface User{
    username: String;
    hashedPassword: String;
    userId: String;
}

export enum orderSide{
    BUY = "BUY",
    SELL = "SELL"
}

export enum orderType{
    MARKET = "MARKET",
    LIMIT = "LIMIT"
}


export interface Order{
    userId: String;
    orderId: String;
    quantity: Number;
    price: Number;
    stock: string;
    orderSide: orderSide;
    orderType: orderType;
}
