import jwt, {type Secret } from 'jsonwebtoken';
import {jwt_secret} from '../utils/config';
import type { UserTokenPayload } from './schema';

const MY_SECRET: Secret = jwt_secret || "default";

export const getToken = (payload:UserTokenPayload) => {
    const token =  jwt.sign(payload, MY_SECRET);
    return token;
}

export const verifyToken = (token:string):UserTokenPayload|undefined => {
    const isOk = jwt.verify(token,MY_SECRET);
    if(isOk != undefined){
        return isOk as UserTokenPayload;
    }
    return undefined;
}
